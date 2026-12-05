use actix_files::Files;
use actix_web::{
    HttpResponse, post,
    web::{self, Data, ServiceConfig},
};
use tracing::{info, instrument};

use crate::AppState;

mod removed_score;
mod score;
mod tag;

pub fn routes(cfg: &mut ServiceConfig) {
    cfg.service(sync)
        .service(web::scope("/score").configure(score::routes))
        .service(web::scope("/removed-score").configure(removed_score::routes))
        .service(web::scope("/tag").configure(tag::routes))
        .service(Files::new("/file", "./data/scores").prefer_utf8(true));
}

#[post("/sync")]
#[instrument(name = "repo sync", skip_all)]
async fn sync(data: Data<AppState>) -> HttpResponse {
    info!("starting repo sync");
    if let Err(err) = crate::git::sync(&data.0).await {
        return HttpResponse::InternalServerError().body(err.to_string());
    }
    info!("sync complete");
    crate::save_to_disk(&*data.0.lock().await, || HttpResponse::NoContent().finish()).await
}
