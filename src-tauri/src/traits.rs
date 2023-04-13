pub trait Population<T> {
    fn get_population(&self) -> &Vec<T>;
    fn get_mut_population(&mut self) -> &mut Vec<T>;
    fn set_population(&mut self, new_pop: Vec<T>);
    fn get_fittest(&self) -> T;
    fn calculate_fitness(&mut self);
    fn select(&self, amount: usize) -> Vec<T>;
    fn sort_by_fitness(&mut self);
}

pub trait TSPSolution<T> {
    fn get_solution(&self) -> &T;
    fn get_mut_solution(&mut self) -> &mut T;
    fn get_fitness(&self) -> usize;
    fn calculate_fitness(&mut self);
    fn mutate(&mut self);
}

use std::sync::{Arc, Mutex};

pub trait Computation<T> {
    fn run(&mut self, data: &Arc<Mutex<T>>, next: &Arc<Mutex<u8>>);
}
