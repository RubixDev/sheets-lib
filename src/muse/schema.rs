use std::path::Path;

use serde_with::{DisplayFromStr, serde_as};

#[derive(serde::Serialize)]
pub struct MuseJob {
    #[serde(rename = "in")]
    pub input: Box<Path>,
    #[serde(rename = "out")]
    pub output: Vec<MuseOutput>,
}

#[derive(serde::Serialize)]
#[serde(untagged)]
pub enum MuseOutput {
    Full(Box<Path>),
    Parts(Box<Path>, Box<str>),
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
    pub title: Box<str>,
    pub subtitle: Box<str>,
    pub tempo: u16,
    pub pages: u16,
    pub measures: u16,
    pub timesig: Box<str>,
    #[serde_as(as = "DisplayFromStr")]
    pub has_lyrics: bool,
    pub lyrics: Box<str>,
    pub parts: Box<[MuseMetaPart]>,
    pub text_frames_data: MuseTextFrames,
}

#[derive(serde::Deserialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct MuseMetaPart {
    pub instrument_id: Box<str>,
    pub name: Box<str>,
}

#[derive(serde::Deserialize, Debug)]
pub struct MuseTextFrames {
    pub composers: Box<[Box<str>]>,
    pub poets: Box<[Box<str>]>,
}
