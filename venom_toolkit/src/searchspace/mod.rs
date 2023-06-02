// File written by Gustav (s204490)
//! Contains the library's supported searchspaces
pub mod bits_solution;
pub mod perm_solution;

/// Trait for solution structs
///
/// The `Data` generic type is to make it possible to make solution made of different data structures. E.g. permutation is a vector of floats
pub trait Solution<Data> {
    /// Returns a reference to the solution
    fn get_solution(&self) -> &Data;
    /// Returns a mutable reference to the solution
    fn get_mut_solution(&mut self) -> &mut Data;
    /// Returns the solution's fitness value
    fn get_fitness(&self) -> f64;
    /// Calculates the solution's fitness value
    fn calculate_fitness(&mut self);
    /// Mutates the solution with the mutation function given to struct's constructor
    ///
    /// It updates the fitness value
    fn mutate(&mut self);
}

pub mod graph {
    use serde::{Deserialize, Serialize};
    use ts_rs::TS;

    /// Represents a node in a graph
    #[derive(Clone, Debug, Serialize, TS, Deserialize, PartialEq)]
    #[serde(rename_all = "camelCase")]
    #[ts(export)]
    pub struct Node {
        /// A unique identifier, e.g. a city number in TSP
        pub index: usize,
        /// The node's x coordinate
        pub x: f64,
        /// The node's y coordinate
        pub y: f64,
    }
}
