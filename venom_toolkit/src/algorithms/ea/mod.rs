pub mod bits_population;
pub mod computation_ea_bits;
pub mod computation_ea_perm;
pub mod perm_population;

/// A trait all population struct implements
///
/// The generic type `T` is what kind of type the solutions are. E.g. a vector of float for permutation solutions
pub trait Population<T> {
    /// Returns a reference to the vector of solution objects
    fn get_population(&self) -> &Vec<T>;
    /// Returns a mutable reference to the vector of solution objects
    fn get_mut_population(&mut self) -> &mut Vec<T>;
    /// Sets the solution vector to the given `new_pop`
    fn set_population(&mut self, new_pop: Vec<T>);
    /// Returns the fittest solution object in the population
    fn get_fittest(&self) -> T;
    /// Calculates the fitness values for all solutions in the population
    fn calculate_fitness(&mut self);
    /// Returns `amount` random solutions from the population
    ///
    /// Does not return the same individual more than once. It is still possible, however, to get two identical individuals if two such individuals exist in the population.
    ///
    /// If `amount` is larger than the amount of individuals, one individual will be returned.
    fn select(&self, amount: usize) -> Vec<T>;
    /// Sorts the vector of solutions by fitness, the fittest solution is the first element
    fn sort_by_fitness(&mut self);
    /// Sets the population's fittest solution to the given `solution`
    fn set_fittest(&mut self, solution: T);
}
