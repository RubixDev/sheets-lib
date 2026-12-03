use actix_web::{
    HttpResponse, delete, get,
    http::header,
    post, put,
    web::{Data, Json, Path, ServiceConfig},
};

use crate::{
    AppState,
    schema::{Tag, TagId},
};

pub fn routes(cfg: &mut ServiceConfig) {
    cfg.service(get_all_tags)
        .service(create_tag)
        .service(get_tag)
        .service(update_tag)
        .service(delete_tag);
}

#[get("/")]
async fn get_all_tags(data: Data<AppState>) -> HttpResponse {
    HttpResponse::Ok().json(&data.0.lock().await.tags)
}

#[post("/")]
async fn create_tag(data: Data<AppState>, Json(tag): Json<Tag>) -> HttpResponse {
    let id = TagId::new();
    let mut data = data.0.lock().await;
    data.tags.insert(id, tag);
    crate::save_to_disk(&data, || {
        HttpResponse::Created()
            .insert_header((header::LOCATION, format!("/api/tag/{id}")))
            .json(id)
    })
    .await
}

#[get("/{id}")]
async fn get_tag(data: Data<AppState>, id: Path<TagId>) -> HttpResponse {
    match &data.0.lock().await.tags.get(&id) {
        Some(tag) => HttpResponse::Ok().json(tag),
        None => HttpResponse::NotFound().finish(),
    }
}

#[put("/{id}")]
async fn update_tag(data: Data<AppState>, id: Path<TagId>, Json(tag): Json<Tag>) -> HttpResponse {
    let mut data = data.0.lock().await;
    if !data.tags.contains_key(&id) {
        return HttpResponse::NotFound().finish();
    };
    data.tags.insert(*id, tag);
    crate::save_to_disk(&data, || HttpResponse::NoContent().finish()).await
}

#[delete("/{id}")]
async fn delete_tag(data: Data<AppState>, id: Path<TagId>) -> HttpResponse {
    let mut data = data.0.lock().await;
    data.tags.remove(&id);
    for score in data.scores.values_mut() {
        score.tags.retain(|tag| tag != &*id);
    }
    for score in data.removed_scores.values_mut() {
        score.tags.retain(|tag| tag != &*id);
    }
    crate::save_to_disk(&data, || HttpResponse::NoContent().finish()).await
}
