use std::path::Path;

use serde_with::serde_as;

mod id;

pub use id::*;

#[derive(serde::Serialize, serde::Deserialize, Debug)]
pub struct Score {
    pub title: Box<str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source: Option<Box<str>>,
    pub tags: Vec<TagId>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub details: Option<MuseScore>,
}

#[serde_as]
#[derive(serde::Serialize, serde::Deserialize, Debug)]
pub struct MuseScore {
    pub file: Box<Path>,
    #[serde_as(as = "serde_with::hex::Hex")]
    pub hash: [u8; 32],
    pub subtitle: Box<str>,
    pub tempo: u16,
    pub pages: u16,
    pub measures: u16,
    pub time_signature: Box<str>,
    pub lyrics: Option<Box<str>>,
    pub instruments: Box<[Instrument]>,
    pub composers: Box<[Box<str>]>,
    pub lyricists: Box<[Box<str>]>,
}

#[derive(serde::Serialize, serde::Deserialize, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum TagCategory {
    LearnStatus,
    Book,
    Media,
}

#[derive(serde::Serialize, serde::Deserialize, Debug)]
pub struct Tag {
    pub category: TagCategory,
    pub name: String,
    pub color: [u8; 3],
    #[serde(default)]
    pub sort: u16,
}

#[derive(serde::Serialize, serde::Deserialize, Debug)]
pub struct Instrument {
    pub id: Box<str>,
    pub name: Box<str>,
}
