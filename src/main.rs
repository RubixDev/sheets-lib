use std::{
    collections::HashMap,
    path::{Path, PathBuf},
};

use anyhow::Result;

use crate::schema::Score;

pub mod muse;
pub mod schema;

struct AppData {
    scores: HashMap<PathBuf, Score>,
}

#[tokio::main]
async fn main() -> Result<()> {
    println!(
        "{:#?}",
        muse::get_metadata(Path::new("Sheet Music Archive/piano/City of Stars.mscz")).await
    );
    muse::convert_files(&[
        Path::new("Sheet Music Archive/piano/City of Stars.mscz"),
        Path::new("Sheet Music Archive/piano/All Is Found.mscz"),
    ])
    .await?;
    Ok(())
}
