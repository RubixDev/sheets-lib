use std::collections::HashMap;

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
    cfg.service(get_all)
        .service(create)
        .service(update_all)
        .service(get)
        .service(update)
        .service(delete);
}

#[get("")]
async fn get_all(data: Data<AppState>) -> HttpResponse {
    HttpResponse::Ok().json(&data.0.lock().await.tags)
}

#[post("")]
async fn create(data: Data<AppState>, Json(tag): Json<Tag>) -> HttpResponse {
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

#[put("")]
async fn update_all(data: Data<AppState>, Json(tags): Json<HashMap<TagId, Tag>>) -> HttpResponse {
    let mut data = data.0.lock().await;
    if let Some(id) = tags.keys().find(|id| !data.tags.contains_key(id)) {
        return HttpResponse::NotFound().body(format!("tag with id {id} not found"));
    }
    for (id, tag) in tags {
        data.tags.insert(id, tag);
    }
    crate::save_to_disk(&data, || HttpResponse::NoContent().finish()).await
}

#[get("/{id}")]
async fn get(data: Data<AppState>, id: Path<TagId>) -> HttpResponse {
    match &data.0.lock().await.tags.get(&id) {
        Some(tag) => HttpResponse::Ok().json(tag),
        None => HttpResponse::NotFound().finish(),
    }
}

#[put("/{id}")]
async fn update(data: Data<AppState>, id: Path<TagId>, Json(tag): Json<Tag>) -> HttpResponse {
    let mut data = data.0.lock().await;
    if !data.tags.contains_key(&id) {
        return HttpResponse::NotFound().finish();
    };
    data.tags.insert(*id, tag);
    // TODO: category changes need to be revalidated everywhere
    crate::save_to_disk(&data, || HttpResponse::NoContent().finish()).await
}

#[delete("/{id}")]
async fn delete(data: Data<AppState>, id: Path<TagId>) -> HttpResponse {
    let mut data = data.0.lock().await;
    data.tags.remove(&id);
    for score in data.scores.values_mut() {
        score.tags.retain(|tag| tag != &*id);
    }
    for score in data.archive.values_mut() {
        score.tags.retain(|tag| tag != &*id);
    }
    crate::save_to_disk(&data, || HttpResponse::NoContent().finish()).await
}
