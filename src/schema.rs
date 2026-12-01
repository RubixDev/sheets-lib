use std::path::PathBuf;

use uuid::Uuid;

#[derive(serde::Serialize, Debug)]
pub struct Score {
    pub title: String,
    pub source: Option<String>,
    pub tags: Vec<TagId>,
    pub details: Option<MuseScore>,
}

#[derive(serde::Serialize, Debug)]
pub struct MuseScore {
    pub file: PathBuf,
    pub title: String,
    pub subtitle: String,
    pub tempo: u16,
    pub pages: u16,
    pub measures: u16,
    pub time_signature: String,
    pub lyrics: Option<String>,
    pub instruments: Box<[String]>,
    pub composers: Box<[String]>,
    pub lyricists: Box<[String]>,
}

#[derive(serde::Serialize, Debug)]
pub struct TagId(Uuid);

#[derive(serde::Serialize, Debug)]
pub struct Tag {
    pub name: String,
    pub icon: String,
    pub color: [u8; 3],
}
