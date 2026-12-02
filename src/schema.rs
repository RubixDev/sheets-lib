use std::{fmt::Display, path::Path};

use serde_with::serde_as;
use uuid::Uuid;

#[derive(serde::Serialize, serde::Deserialize, Debug)]
pub struct Score {
    pub title: Box<str>,
    pub source: Option<Box<str>>,
    pub tags: Vec<TagId>,
    pub details: Option<MuseScore>,
}

#[serde_as]
#[derive(serde::Serialize, serde::Deserialize, Debug)]
pub struct MuseScore {
    pub file: Box<Path>,
    #[serde_as(as = "serde_with::hex::Hex")]
    #[serde(default)]
    pub hash: [u8; 32],
    pub title: Box<str>,
    pub subtitle: Box<str>,
    pub tempo: u16,
    pub pages: u16,
    pub measures: u16,
    pub time_signature: Box<str>,
    pub lyrics: Option<Box<str>>,
    pub instruments: Box<[Box<str>]>,
    pub composers: Box<[Box<str>]>,
    pub lyricists: Box<[Box<str>]>,
}

#[derive(serde::Serialize, serde::Deserialize, Debug, Hash, PartialEq, Eq, Clone, Copy)]
pub struct TagId(Uuid);

impl TagId {
    #[allow(clippy::new_without_default)]
    pub fn new() -> Self {
        Self(Uuid::new_v4())
    }
}

impl Display for TagId {
    #[inline]
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        Display::fmt(&self.0, f)
    }
}

#[derive(serde::Serialize, serde::Deserialize, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum TagCategory {
    LearnStatus,
    Book,
}

#[derive(serde::Serialize, serde::Deserialize, Debug)]
pub struct Tag {
    pub category: TagCategory,
    pub name: String,
    pub color: [u8; 3],
}
