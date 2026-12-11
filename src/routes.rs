use std::sync::LazyLock;

use actix_web::{
    HttpResponse, post,
    web::{self, Data, Path, ServiceConfig},
};
use tokio::sync::watch;
use tracing::{info, instrument};

use crate::{AppState, schema::ScoreId};

mod archive;
mod file;
mod score;
mod tag;

pub fn routes(cfg: &mut ServiceConfig) {
    cfg.service(sync)
        .route("/sync", web::get().to(join_sync))
        .service(invalidate_all)
        .service(invalidate)
        .service(web::scope("/score").configure(score::routes))
        .service(web::scope("/archive").configure(archive::routes))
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

#[post("/invalidate")]
async fn invalidate_all(data: Data<AppState>) -> HttpResponse {
    info!("invalidating all file hashes");
    for score in data.0.lock().await.scores.values_mut() {
        if let Some(details) = &mut score.details {
            details.hash[0] = details.hash[0].wrapping_add(1);
        }
    }
    HttpResponse::NoContent().finish()
}

#[post("/invalidate/{id}")]
async fn invalidate(data: Data<AppState>, id: Path<ScoreId>) -> HttpResponse {
    info!("invalidating file hash of score {id}");
    if let Some(score) = data.0.lock().await.scores.get_mut(&id)
        && let Some(details) = &mut score.details
    {
        details.hash[0] = details.hash[0].wrapping_add(1);
    }
    HttpResponse::NoContent().finish()
}
