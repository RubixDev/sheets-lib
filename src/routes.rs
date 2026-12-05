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
        .service(web::scope("/tag").configure(tag::routes));
}

#[post("/sync")]
#[instrument(name = "repo sync", skip_all)]
async fn sync(data: Data<AppState>) -> HttpResponse {
    info!("starting repo sync");
    let mut data = data.0.lock().await;
    if let Err(err) = crate::git::sync(&mut data).await {
        return HttpResponse::InternalServerError().body(err.to_string());
    }
    info!("sync complete");
    crate::save_to_disk(&data, || HttpResponse::NoContent().finish()).await
}
