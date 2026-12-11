use std::{
    collections::{HashMap, HashSet},
    path::Path,
    process::Stdio,
    sync::LazyLock,
};

use anyhow::{Context, Result, bail};
use futures::TryStreamExt;
use sha2::{Digest as _, Sha256};
use tokio::{fs::File, io::AsyncReadExt, process::Command, sync::Mutex};
use tracing::{debug, error, info};

use crate::{
    AppData,
    schema::{Instrument, MuseScore, Score, ScoreId},
};

const REPO_DIR: &str = "scores";

static GIT: LazyLock<Box<[Box<str>]>> = LazyLock::new(|| {
    std::env::var("GIT")
        .map(|s| s.split(' ').map(|e| e.into()).collect())
        .unwrap_or_else(|_| ["git".into()].into())
});

fn git() -> Command {
    let mut cmd = Command::new(&*GIT[0]);
    cmd.args(GIT[1..].iter().map(|arg| &**arg));
    cmd
}

// TODO: auto-sync daily
pub async fn sync(data: &Mutex<AppData>) -> Result<()> {
    let repo_dir = Path::new(REPO_DIR);

    if repo_dir.exists() {
        pull_updates().await?;
    } else {
        clone_repo().await?;
    }

    clear_pdfs_repo().await?;

    let mut lock = data.lock().await;
    let new_files = find_score_files().await?;
    let mut old_files = lock
        .scores
        .iter()
        .filter_map(|(&id, score)| score.details.as_ref().map(|d| (d.file.clone(), id)))
        .collect::<HashMap<_, _>>();
    let old_archived_files = lock
        .archive
        .iter()
        .filter_map(|(&id, score)| score.details.as_ref().map(|d| (id, d.file.clone())))
        .collect::<Vec<_>>();

    // restore archived scores that have appeared again
    for (id, file) in old_archived_files
        .iter()
        .filter(|(_, file)| new_files.contains(file))
    {
        let score = lock.archive.remove(id).expect("score was in archive");
        lock.scores.insert(*id, score);
        old_files.insert(file.clone(), *id);
    }

    // mark missing scores as deleted
    for (_, id) in old_files
        .iter()
        .filter(|(file, _)| !new_files.contains(*file))
    {
        let score = lock.scores.remove(id).expect("score was in scores");
        lock.archive.insert(*id, score);
    }

    // search for updated scores
    let mut updated_scores = vec![];
    for (id, score) in &mut lock.scores {
        if let Some(details) = &mut score.details {
            let new_hash = hash_file(&details.file).await?;
            if new_hash != details.hash {
                updated_scores.push((*id, details.file.clone()));
                details.hash = new_hash;
            }
        }
    }

    drop(lock);

    // process updated and new scores concurrently
    let mut scores_to_process = updated_scores
        .iter()
        .map(|(_, file)| file.clone())
        .collect::<Vec<_>>();
    scores_to_process.extend(
        new_files
            .iter()
            .filter(|file| !old_files.contains_key(*file))
            .cloned(),
    );
    let has_updates = !scores_to_process.is_empty();
    let handle = tokio::spawn({
        async move {
            let mut errors = vec![];
            for file in scores_to_process {
                debug!(file = %file.display(), "converting");
                if let Err(err) = crate::muse::convert(&file).await {
                    errors.push((file, err));
                }
            }
            errors
        }
    });

    // save new scores
    for file in new_files
        .iter()
        .filter(|file| !old_files.contains_key(*file))
    {
        let meta = crate::muse::get_metadata(file)
            .await
            .with_context(|| format!("getting metadata for {}", file.display()))?;
        info!(title = meta.title, "adding new score");
        data.lock().await.scores.insert(
            ScoreId::new(),
            Score {
                title: meta.title,
                source: None,
                tags: vec![],
                details: Some(MuseScore {
                    file: file.clone(),
                    hash: hash_file(file).await?,
                    subtitle: meta.subtitle,
                    tempo: meta.tempo,
                    pages: meta.pages,
                    measures: meta.measures,
                    time_signature: meta.timesig,
                    lyrics: meta.has_lyrics.then_some(meta.lyrics),
                    instruments: meta
                        .parts
                        .into_iter()
                        .map(|part| Instrument {
                            id: part.instrument_id,
                            name: part.name,
                        })
                        .collect(),
                    composers: meta.text_frames_data.composers,
                    lyricists: meta.text_frames_data.poets,
                }),
            },
        );
    }

    // update metadata for updated scores
    for (id, file) in updated_scores {
        let meta = crate::muse::get_metadata(&file)
            .await
            .with_context(|| format!("getting metadata for {}", file.display()))?;
        info!(title = meta.title, %id, "updating score");
        let mut lock = data.lock().await;
        let Some(score) = lock.scores.get_mut(&id) else {
            error!(%id, "couldn't find updated score");
            continue;
        };
        let Some(details) = &mut score.details else {
            error!(%id, "updated score has no details to update");
            continue;
        };
        details.subtitle = meta.subtitle;
        details.tempo = meta.tempo;
        details.pages = meta.pages;
        details.measures = meta.measures;
        details.time_signature = meta.timesig;
        details.lyrics = meta.has_lyrics.then_some(meta.lyrics);
        details.instruments = meta
            .parts
            .into_iter()
            .map(|part| Instrument {
                id: part.instrument_id,
                name: part.name,
            })
            .collect();
        details.composers = meta.text_frames_data.composers;
        details.lyricists = meta.text_frames_data.poets;
    }

    let errors = handle.await.unwrap();
    if !errors.is_empty() {
        bail!(
            "failed to convert some files:{}",
            errors
                .iter()
                .map(|(file, err)| format!("\n  - `{}`: {err}", file.display()))
                .collect::<String>()
        );
    }

    // TODO: make configurable
    if has_updates {
        push_pdfs().await?;
    }

    Ok(())
}

async fn hash_file(file: &Path) -> Result<[u8; 32]> {
    let mut hasher = Sha256::new();
    let mut file = File::open(file).await?;
    let mut buf = [0; 4096];
    loop {
        let n = file.read(&mut buf).await?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hasher.finalize().into())
}

async fn run(cmd: &mut Command) -> Result<()> {
    let mut child = cmd.stdin(Stdio::piped()).stdout(Stdio::piped()).spawn()?;
    let status = child.wait().await?;
    if !status.success() {
        bail!(
            "git process returned status {}",
            status.code().unwrap_or(-1)
        );
    }
    Ok(())
}

async fn pull_updates() -> Result<()> {
    run(git()
        .current_dir(REPO_DIR)
        .args(["reset", "--hard", "HEAD"]))
    .await?;
    run(git().current_dir(REPO_DIR).args(["clean", "-df"])).await?;
    run(git().current_dir(REPO_DIR).arg("pull")).await?;

    Ok(())
}

async fn clone_repo() -> Result<()> {
    run(git().args(["clone", "--recurse-submodules", &crate::REPO, REPO_DIR])).await?;

    Ok(())
}

async fn find_score_files() -> Result<HashSet<Box<Path>>> {
    glob_async::glob(&format!("{}/**/*.mscz", REPO_DIR))?
        .try_filter(|path| futures::future::ready(path.is_file()))
        .map_ok(|path| path.into())
        .map_err(anyhow::Error::from)
        .try_collect()
        .await
}

async fn clear_pdfs_repo() -> Result<()> {
    let repo_dir = Path::new(crate::PDFS_DIR);

    if !repo_dir.exists() {
        run(git().args([
            "clone",
            "--recurse-submodules",
            &crate::REPO,
            crate::PDFS_DIR,
        ]))
        .await?;
        run(git()
            .current_dir(repo_dir)
            .args(["switch", "--orphan", "pdfs"]))
        .await?;
    }
    run(git().current_dir(repo_dir).args(["clean", "-df"])).await?;

    Ok(())
}

async fn push_pdfs() -> Result<()> {
    run(git().current_dir(crate::PDFS_DIR).args(["add", REPO_DIR])).await?;
    // reset to before first commit
    run(git()
        .current_dir(crate::PDFS_DIR)
        .args(["update-ref", "-d", "HEAD"]))
    .await?;
    run(git()
        .current_dir(crate::PDFS_DIR)
        .args(["commit", "-m", "generate pdfs"]))
    .await?;
    run(git().current_dir(crate::PDFS_DIR).args(["push", "--force"])).await?;

    // TODO: generate readme

    Ok(())
}
