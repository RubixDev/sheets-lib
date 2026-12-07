use actix_web::{
    HttpResponse, get,
    http::header,
    patch, post,
    web::{Data, Json, Path, ServiceConfig},
};

use crate::{
    AppData, AppState,
    schema::{Score, ScoreId, TagId},
};

pub fn routes(cfg: &mut ServiceConfig) {
    cfg.service(get_all)
        .service(create)
        .service(get)
        .service(update)
        .service(get_parts);
}

#[get("")]
async fn get_all(data: Data<AppState>) -> HttpResponse {
    HttpResponse::Ok().json(&data.0.lock().await.scores)
}

#[derive(serde::Deserialize)]
pub struct CreateScoreRequest {
    pub title: Box<str>,
    // TODO: this field should be required even for null values
    pub source: Option<Box<str>>,
    pub tags: Vec<TagId>,
}

#[post("")]
async fn create(data: Data<AppState>, Json(score): Json<CreateScoreRequest>) -> HttpResponse {
    let mut data = data.0.lock().await;

    if let Err(resp) = validate_tags_exist(&score.tags, &data) {
        return resp;
    }

    let id = ScoreId::new();
    data.scores.insert(
        id,
        Score {
            title: score.title,
            source: score.source,
            tags: score.tags,
            details: None,
        },
    );
    crate::save_to_disk(&data, || {
        HttpResponse::Created()
            .insert_header((header::LOCATION, format!("/api/score/{id}")))
            .json(id)
    })
    .await
}

#[get("/{id}")]
async fn get(data: Data<AppState>, id: Path<ScoreId>) -> HttpResponse {
    match &data.0.lock().await.scores.get(&id) {
        Some(score) => HttpResponse::Ok().json(score),
        None => HttpResponse::NotFound().finish(),
    }
}

#[derive(serde::Deserialize)]
pub struct UpdateScoreRequest {
    pub title: Option<Box<str>>,
    #[serde(default, with = "::serde_with::rust::double_option")]
    pub source: Option<Option<Box<str>>>,
    pub tags: Option<Vec<TagId>>,
}

#[patch("/{id}")]
async fn update(
    data: Data<AppState>,
    id: Path<ScoreId>,
    Json(patch): Json<UpdateScoreRequest>,
) -> HttpResponse {
    let mut data = data.0.lock().await;

    if let Some(tags) = &patch.tags
        && let Err(resp) = validate_tags_exist(tags, &data)
    {
        return resp;
    }
    let Some(score) = data.scores.get_mut(&id) else {
        return HttpResponse::NotFound().body(format!("score with id {id} does not exist"));
    };

    if let Some(title) = patch.title {
        // scores with backing files shouldn't allow a title edit
        if score.details.is_some() {
            return HttpResponse::BadRequest().body("cannot edit title of file-backed scores");
        }
        score.title = title;
    }
    if let Some(source) = patch.source {
        score.source = source;
    }
    if let Some(tags) = patch.tags {
        score.tags = tags;
    }

    let resp = HttpResponse::Ok().json(score);
    crate::save_to_disk(&data, || resp).await
}

#[allow(clippy::result_large_err)]
fn validate_tags_exist(tags: &[TagId], data: &AppData) -> Result<(), HttpResponse> {
    let unknown_tags = tags
        .iter()
        .filter(|tag| !data.tags.contains_key(tag))
        .collect::<Vec<_>>();
    if !unknown_tags.is_empty() {
        return Err(HttpResponse::NotFound().body(format!(
            "some tags were not found:{}",
            unknown_tags
                .iter()
                .map(|id| format!("\n- {id}"))
                .collect::<String>()
        )));
    }
    Ok(())
}

#[get("/{id}/parts")]
async fn get_parts(data: Data<AppState>, id: Path<ScoreId>) -> HttpResponse {
    let base_path = std::path::Path::new(crate::DATA_DIR);
    match &data.0.lock().await.scores.get(&id) {
        Some(score) => HttpResponse::Ok().json(
            score
                .details
                .iter()
                .flat_map(|details| {
                    details
                        .instruments
                        .iter()
                        .map(|part| part.name.as_ref())
                        .filter(|part| {
                            base_path
                                .join(&details.file)
                                .with_file_name(format!(
                                    "{}-{part}.pdf",
                                    details
                                        .file
                                        .with_extension("")
                                        .file_name()
                                        .expect("db should contain valid file paths")
                                        .display(),
                                ))
                                .exists()
                        })
                })
                .collect::<Vec<&str>>(),
        ),
        None => HttpResponse::NotFound().finish(),
    }
}
