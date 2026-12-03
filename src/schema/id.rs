use std::fmt::Display;

use uuid::Uuid;

macro_rules! id {
    ($name:ident) => {
        #[derive(serde::Serialize, serde::Deserialize, Debug, Hash, PartialEq, Eq, Clone, Copy)]
        pub struct $name(Uuid);

        impl $name {
            #[allow(clippy::new_without_default)]
            pub fn new() -> Self {
                Self(Uuid::new_v4())
            }
        }

        impl Display for $name {
            #[inline]
            fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
                Display::fmt(&self.0, f)
            }
        }
    };
}

id!(ScoreId);
id!(TagId);
