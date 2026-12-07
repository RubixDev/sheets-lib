use std::sync::LazyLock;

use actix_web::{
    HttpResponse, post,
    web::{self, Data, ServiceConfig},
};
use tokio::sync::watch;
use tracing::{info, instrument};

use crate::AppState;

mod file;
mod removed_score;
mod score;
mod tag;

pub fn routes(cfg: &mut ServiceConfig) {
    cfg.service(sync)
        .route("/sync", web::get().to(join_sync))
        .service(web::scope("/score").configure(score::routes))
        .service(web::scope("/removed-score").configure(removed_score::routes))
        .service(web::scope("/tag").configure(tag::routes))
        .service(web::scope("/file").configure(file::routes));
}

static SYNC_ACTIVE: LazyLock<watch::Sender<bool>> = LazyLock::new(|| watch::channel(false).0);

async fn join_sync() -> HttpResponse {
    let mut rx = SYNC_ACTIVE.subscribe();
    while *rx.borrow_and_update() {
        if rx.changed().await.is_err() {
            break;
        }
    }
    HttpResponse::NoContent().finish()
}

#[post("/sync")]
#[instrument(name = "repo sync", skip_all)]
async fn sync(data: Data<AppState>) -> HttpResponse {
    // another sync is still active
    if *SYNC_ACTIVE.borrow() {
        // join that sync and quit
        return join_sync().await;
    }

    info!("starting repo sync");
    SYNC_ACTIVE.send_replace(true);
    if let Err(err) = crate::git::sync(&data.0).await {
        SYNC_ACTIVE.send_replace(false);
        return HttpResponse::InternalServerError().body(err.to_string());
    }
    SYNC_ACTIVE.send_replace(false);
    info!("sync complete");
    crate::save_to_disk(&*data.0.lock().await, || HttpResponse::NoContent().finish()).await
}
