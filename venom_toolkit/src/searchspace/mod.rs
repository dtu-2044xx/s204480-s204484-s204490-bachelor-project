pub mod bits_solution;
pub mod perm_solution;

pub trait Solution<T> {
    fn get_solution(&self) -> &T;
    fn get_mut_solution(&mut self) -> &mut T;
    fn get_fitness(&self) -> f64;
    fn calculate_fitness(&mut self);
    fn mutate(&mut self);
}

pub mod graph {
    use serde::{Deserialize, Serialize};
    use ts_rs::TS;

    #[derive(Clone, Debug, Serialize, Copy, TS, Deserialize, PartialEq)]
    #[serde(rename_all = "camelCase")]
    #[ts(export)]
    pub struct Node {
        pub index: usize,
        pub x: f32,
        pub y: f32,
    }
}
