pub mod bits_population;
pub mod computation_ea_bits;
pub mod computation_ea_perm;
pub mod perm_population;

pub trait Population<T> {
    fn get_population(&self) -> &Vec<T>;
    fn get_mut_population(&mut self) -> &mut Vec<T>;
    fn set_population(&mut self, new_pop: Vec<T>);
    fn get_fittest(&self) -> T;
    fn calculate_fitness(&mut self);
    fn select(&self, amount: usize) -> Vec<T>;
    fn sort_by_fitness(&mut self);
}
