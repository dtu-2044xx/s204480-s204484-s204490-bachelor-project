pub mod mmas;

/// Trait for a pheromone table.
///
/// The generic type `T` is what kind of type the solutions are. E.g. a vector of float for permutation solutions
pub trait Pheromones<T> {
    /// Updates the pheromone table with the given solution
    fn update(&mut self, solution: T);

    /// Looks up a value in the table
    fn lookup(&self, p1: usize, p2: usize) -> f64;
}
