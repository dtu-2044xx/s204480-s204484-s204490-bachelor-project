pub mod bits_solution;
pub mod perm_solution;

pub trait Solution<T> {
    fn get_solution(&self) -> &T;
    fn get_mut_solution(&mut self) -> &mut T;
    fn get_fitness(&self) -> usize;
    fn calculate_fitness(&mut self);
    fn mutate(&mut self);
}
