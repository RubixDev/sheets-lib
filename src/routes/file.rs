use std::borrow::Cow;

use actix_files::NamedFile;
use actix_web::{
    get,
    http::header::{Charset, ContentDisposition, DispositionParam, DispositionType, ExtendedValue},
    web::{Data, Path, ServiceConfig},
};
use anyhow::anyhow;
use tracing::trace;

use crate::{AppData, AppState, schema::ScoreId};

pub fn routes(cfg: &mut ServiceConfig) {
    cfg.service(get_mscz)
        .service(get_part_or_page)
        .service(get_other);
}

fn get_base_path<'a>(data: &'a AppData, id: &ScoreId) -> actix_web::Result<&'a std::path::Path> {
    data.scores
        .get(id)
        .or_else(|| data.archive.get(id))
        .and_then(|score| score.details.as_ref())
        .map(|details| &*details.file)
        .ok_or_else(|| {
            actix_web::error::ErrorNotFound(anyhow!(
                "score with id {id} does not exist or has no files"
            ))
        })
}

#[get("/{id}.mscz")]
async fn get_mscz(data: Data<AppState>, id: Path<ScoreId>) -> actix_web::Result<NamedFile> {
    let data = data.0.lock().await;
    let path = get_base_path(&data, &id)?;
    trace!(file = %path.display(), "serving mscz");

    Ok(NamedFile::open(path)?)
}

fn inline_disposition(filename: Cow<'_, str>) -> ContentDisposition {
    ContentDisposition {
        // allow pdfs to be displayed without download
        disposition: DispositionType::Inline,
        // mimic default filename logic
        parameters: std::iter::once(DispositionParam::Filename(filename.to_string()))
            .chain((!filename.is_ascii()).then(|| {
                DispositionParam::FilenameExt(ExtendedValue {
                    charset: Charset::Ext(String::from("UTF-8")),
                    language_tag: None,
                    value: filename.into_owned().into_bytes(),
                })
            }))
            .collect(),
    }
}

#[get("/{id}.{part}.{file_type}")]
async fn get_part_or_page(
    data: Data<AppState>,
    path: Path<(ScoreId, Box<str>, Box<str>)>,
) -> actix_web::Result<NamedFile> {
    let (id, part, file_type) = path.into_inner();
    let data = data.0.lock().await;

    let path = get_base_path(&data, &id)?;
    let filename = format!(
        "{}-{part}.{file_type}",
        path.with_extension("")
            .file_name()
            .expect("db should contain valid file paths")
            .display()
    );
    let path = std::path::Path::new(match file_type.as_ref() {
        "pdf" => crate::PDFS_DIR,
        _ => crate::DATA_DIR,
    })
    .join(path)
    .with_file_name(&filename)
    .with_extension(&*file_type);
    trace!(file = %path.display(), "serving part");

    Ok(NamedFile::open(&path)?.set_content_disposition(inline_disposition(filename.into())))
}

#[get("/{id}.{file_type}")]
async fn get_other(
    data: Data<AppState>,
    path: Path<(ScoreId, Box<str>)>,
) -> actix_web::Result<NamedFile> {
    let (id, file_type) = path.into_inner();
    let data = data.0.lock().await;

    let path = std::path::Path::new(match file_type.as_ref() {
        "pdf" => crate::PDFS_DIR,
        _ => crate::DATA_DIR,
    })
    .join(get_base_path(&data, &id)?)
    .with_extension(&*file_type);
    trace!(file = %path.display(), "serving other");

    let filename = path
        .file_name()
        .expect("db should contain valid file paths")
        .to_string_lossy();
    Ok(NamedFile::open(&path)?.set_content_disposition(inline_disposition(filename)))
}
