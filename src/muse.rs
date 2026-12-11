use std::{path::Path, process::Stdio, sync::LazyLock};

use anyhow::{Context, Result, bail};
use tokio::{io::AsyncWriteExt, process::Command};

use crate::muse::schema::{MuseJob, MuseMeta, MuseMetaJson, MuseOutput};

mod schema;

static MSCORE: LazyLock<Box<[Box<str>]>> = LazyLock::new(|| {
    std::env::var("MSCORE")
        .map(|s| s.split(' ').map(|e| e.into()).collect())
        .unwrap_or_else(|_| ["mscore".into()].into())
});

fn mscore() -> Command {
    let mut cmd = Command::new(&*MSCORE[0]);
    cmd.args(MSCORE[1..].iter().map(|arg| &**arg));
    cmd
}

pub async fn get_metadata(file: &Path) -> Result<MuseMeta> {
    let child = mscore()
        .arg("--score-meta")
        .arg(file)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()?;
    let res = child.wait_with_output().await?;
    if !res.status.success() {
        bail!(
            "mscore process returned status {}",
            res.status.code().unwrap_or(-1)
        );
    }
    let meta = serde_json::from_slice::<MuseMetaJson>(&res.stdout)?;
    Ok(meta.metadata)
}

pub async fn convert(file: &Path) -> Result<()> {
    let out_dir = Path::new(crate::DATA_DIR);
    let pdf_dir = Path::new(crate::PDFS_DIR);
    let parent = file.parent().context("file has no parent")?;
    _ = tokio::fs::create_dir_all(out_dir.join(parent)).await;
    _ = tokio::fs::create_dir_all(pdf_dir.join(parent)).await;

    let out_file = out_dir.join(file);
    let pdf_out = pdf_dir.join(file);
    let job = MuseJob {
        input: file.into(),
        output: vec![
            MuseOutput::Full(out_file.with_extension("aac").into()),
            MuseOutput::Full(out_file.with_extension("mid").into()),
            MuseOutput::Full(out_file.with_extension("png").into()),
            MuseOutput::Full(out_file.with_extension("svg").into()),
            MuseOutput::Full(out_file.with_extension("mpos").into()),
            MuseOutput::Full(out_file.with_extension("spos").into()),
            MuseOutput::Full(pdf_out.with_extension("pdf").into()),
            MuseOutput::Parts(
                pdf_out
                    .with_file_name(format!(
                        "{}-",
                        file.with_extension("")
                            .file_name()
                            .context("invalid score file path provided")?
                            .display()
                    ))
                    .into(),
                ".pdf".into(),
            ),
            // TODO: try to get per-part audio (seems broken currently)
        ],
    };

    // technically a single invocation accepts multiple files,
    // but that seems to be broken currently and only the first
    // file ever gets processed, so instead we call once per file
    let mut child = mscore()
        .args(["-j", "/dev/stdin", "--image-resolution", "50"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()?;
    child
        .stdin
        .take()
        .expect("stdin is set to piped")
        .write_all(&serde_json::to_vec(&[&job])?)
        .await?;
    let status = child.wait().await?;
    if !status.success() {
        bail!(
            "mscore process returned status {}",
            status.code().unwrap_or(-1)
        );
    }

    Ok(())
}
