use std::{borrow::Borrow, collections::BTreeSet, fmt::Debug, ops::Index};

#[derive(Default, Clone)]
pub struct BTreeKeyedMap<V>(BTreeSet<Key<V>>);

impl<V> BTreeKeyedMap<V> {
    #[inline]
    pub const fn new() -> Self {
        Self(BTreeSet::new())
    }

    #[inline]
    pub fn clear(&mut self) {
        self.0.clear();
    }

    pub fn iter(&self) -> impl Iterator<Item = &V> {
        self.0.iter().map(|v| &v.0)
    }

    pub fn keys(&self) -> impl Iterator<Item = &V::Key>
    where
        V: Keyed,
    {
        self.0.iter().map(|v| v.0.key())
    }

    #[inline]
    pub fn len(&self) -> usize {
        self.0.len()
    }

    #[inline]
    pub fn is_empty(&self) -> bool {
        self.0.is_empty()
    }
}

impl<V> BTreeKeyedMap<V>
where
    V: Keyed,
    V::Key: Ord,
{
    // TODO: try to allow Q as key where V::Key: Borrow<Q> in all lookups
    pub fn get(&self, key: &V::Key) -> Option<&V> {
        self.0.get(std::slice::from_ref(key)).as_ref().map(|v| &v.0)
    }

    pub fn contains_key(&self, key: &V::Key) -> bool {
        self.0.contains(std::slice::from_ref(key))
    }

    pub fn insert(&mut self, value: V) -> Option<V> {
        let res = self.0.take(std::slice::from_ref(value.key()));
        self.0.insert(Key(value));
        res.map(|v| v.0)
    }

    pub fn remove(&mut self, key: &V::Key) -> Option<V> {
        self.0.take(std::slice::from_ref(key)).map(|v| v.0)
    }
}

impl<V> Debug for BTreeKeyedMap<V>
where
    V: Debug + Keyed,
    V::Key: Debug,
{
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_map()
            .entries(self.0.iter().map(|v| (v.0.key(), &v.0)))
            .finish()
    }
}

impl<V> PartialEq for BTreeKeyedMap<V>
where
    V: Keyed,
{
    fn eq(&self, other: &Self) -> bool {
        self.0 == other.0
    }
}

impl<V> Eq for BTreeKeyedMap<V> where V: Keyed {}

impl<V, const N: usize> From<[V; N]> for BTreeKeyedMap<V>
where
    V: Keyed,
    V::Key: Ord,
{
    #[inline]
    fn from(arr: [V; N]) -> Self {
        Self::from_iter(arr)
    }
}

impl<V> FromIterator<V> for BTreeKeyedMap<V>
where
    V: Keyed,
    V::Key: Ord,
{
    fn from_iter<I: IntoIterator<Item = V>>(iter: I) -> Self {
        let mut map = Self::new();
        for v in iter {
            map.insert(v);
        }
        map
    }
}

impl<V> Index<&V::Key> for BTreeKeyedMap<V>
where
    V: Keyed,
    V::Key: Ord,
{
    type Output = V;

    #[inline]
    fn index(&self, key: &V::Key) -> &Self::Output {
        self.get(key).expect("no entry found for key")
    }
}

// impl<'a, V> IntoIterator for &'a BTreeKeyedMap<V> {
//     type Item = &'a V;

//     type IntoIter = impl Iterator<Item = &'a V>;

//     fn into_iter(self) -> Self::IntoIter {
//         self.iter()
//     }
// }

///////////////////////////////////////

pub trait Keyed {
    type Key: Ord;

    fn key(&self) -> &Self::Key;
}

#[derive(Clone)]
struct Key<V>(V);

impl<T> PartialEq for Key<T>
where
    T: Keyed,
    T::Key: PartialEq,
{
    fn eq(&self, other: &Self) -> bool {
        self.0.key() == other.0.key()
    }
}

impl<T> Eq for Key<T>
where
    T: Keyed,
    T::Key: Eq,
{
}

impl<T> PartialOrd for Key<T>
where
    T: Keyed,
    T::Key: PartialOrd,
{
    fn partial_cmp(&self, other: &Self) -> Option<std::cmp::Ordering> {
        Some(self.cmp(other))
    }
}

impl<T> Ord for Key<T>
where
    T: Keyed,
    T::Key: Ord,
{
    fn cmp(&self, other: &Self) -> std::cmp::Ordering {
        self.0.key().cmp(other.0.key())
    }
}

// borrow as one element slice to avoid conflicting blanket impl with stdlib
impl<V> Borrow<[V::Key]> for Key<V>
where
    V: Keyed,
{
    fn borrow(&self) -> &[V::Key] {
        std::slice::from_ref(self.0.key())
    }
}
