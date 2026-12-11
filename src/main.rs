use std::{collections::HashMap, sync::LazyLock};

use actix_files::{Files, NamedFile};
use actix_web::{
    App, HttpResponse, HttpServer,
    dev::{ServiceRequest, ServiceResponse},
    web::{self, Data},
};
use anyhow::Result;
use tokio::{fs, sync::Mutex};

use crate::schema::{Score, ScoreId, Tag, TagId};

pub mod git;
pub mod muse;
mod routes;
pub mod schema;

pub const DATA_DIR: &str = "data";
pub const DATA_FILE: &str = "data/db.json";
pub static REPO: LazyLock<String> = LazyLock::new(|| {
    std::env::var("REPO").unwrap_or_else(|_| panic!("a REPO must be set in the environment"))
});
pub const PDFS_DIR: &str = "data/pdfs";

#[derive(Debug, serde::Serialize, serde::Deserialize, Default)]
pub struct AppData {
    pub scores: HashMap<ScoreId, Score>,
    pub archive: HashMap<ScoreId, Score>,
    pub tags: HashMap<TagId, Tag>,
}

pub struct AppState(pub Mutex<AppData>);

pub async fn save_to_disk(data: &AppData, ok: impl FnOnce() -> HttpResponse) -> HttpResponse {
    async fn save(data: &AppData) -> Result<()> {
        _ = fs::create_dir_all(DATA_DIR).await;
        fs::write(DATA_FILE, serde_json::to_string(data)?).await?;
        Ok(())
    }
    match save(data).await {
        Ok(()) => ok(),
        Err(_) => HttpResponse::InternalServerError().body("Failed to save new data to disk"),
    }
}

#[actix_web::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt::init();

    _ = &*REPO; // assure REPO to be set

    let data = fs::read_to_string(DATA_FILE)
        .await
        .map_err(anyhow::Error::from)
        // TODO: fail if serde fails
        .and_then(|s| serde_json::from_str::<AppData>(&s).map_err(anyhow::Error::from))
        .unwrap_or_default();
    let state = Data::new(AppState(Mutex::new(data)));

    HttpServer::new(move || {
        App::new()
            .service(web::scope("/api").configure(routes::routes))
            .service(
                Files::new("/", "./public")
                    .prefer_utf8(true)
                    .index_file("index.html")
                    .default_handler(index),
            )
            .app_data(state.clone())
    })
    .bind(("0.0.0.0", 58575))?
    .run()
    .await?;
    Ok(())
}

async fn index(req: ServiceRequest) -> actix_web::Result<ServiceResponse> {
    let (req, _) = req.into_parts();
    let file = NamedFile::open("./public/index.html")?;
    let res = file.into_response(&req);
    Ok(ServiceResponse::new(req, res))
}
