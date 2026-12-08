use actix_web::{
    HttpResponse, delete, get,
    web::{Data, Path, ServiceConfig},
};

use crate::{AppState, schema::ScoreId};

pub fn routes(cfg: &mut ServiceConfig) {
    cfg.service(get_all).service(get).service(delete);
}

#[get("")]
async fn get_all(data: Data<AppState>) -> HttpResponse {
    HttpResponse::Ok().json(&data.0.lock().await.archive)
}

#[get("/{id}")]
async fn get(data: Data<AppState>, id: Path<ScoreId>) -> HttpResponse {
    match &data.0.lock().await.archive.get(&id) {
        Some(score) => HttpResponse::Ok().json(score),
        None => HttpResponse::NotFound().finish(),
    }
}

#[delete("/{id}")]
async fn delete(data: Data<AppState>, id: Path<ScoreId>) -> HttpResponse {
    let mut data = data.0.lock().await;
    data.archive.remove(&id);
    // TODO: delete associated files
    crate::save_to_disk(&data, || HttpResponse::NoContent().finish()).await
}
