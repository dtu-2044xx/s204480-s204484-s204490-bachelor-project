pub mod mmas;

pub trait Pheromones<T> {
    fn update(&mut self, solution: T);

    fn lookup(&self, p1: usize, p2: usize) -> f64;
}
