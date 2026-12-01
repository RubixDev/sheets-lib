use std::path::PathBuf;

use serde_with::{DisplayFromStr, serde_as};

#[derive(serde::Serialize)]
pub struct MuseJob {
    #[serde(rename = "in")]
    pub input: PathBuf,
    #[serde(rename = "out")]
    pub output: Vec<MuseOutput>,
}

#[derive(serde::Serialize)]
#[serde(untagged)]
pub enum MuseOutput {
    Full(PathBuf),
    Parts(PathBuf, String),
}

//////////////////////////////////////////

#[derive(serde::Deserialize)]
pub struct MuseMetaJson {
    pub metadata: MuseMeta,
}

#[serde_as]
#[derive(serde::Deserialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct MuseMeta {
    pub title: String,
    pub subtitle: String,
    pub tempo: u16,
    pub pages: u16,
    pub measures: u16,
    pub timesig: String,
    #[serde_as(as = "DisplayFromStr")]
    pub has_lyrics: bool,
    pub lyrics: String,
    pub parts: Box<[MuseMetaPart]>,
    pub text_frames_data: MuseTextFrames,
}

#[derive(serde::Deserialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct MuseMetaPart {
    pub instrument_id: String,
    pub name: String,
}

#[derive(serde::Deserialize, Debug)]
pub struct MuseTextFrames {
    pub composers: Box<[String]>,
    pub poets: Box<[String]>,
}
