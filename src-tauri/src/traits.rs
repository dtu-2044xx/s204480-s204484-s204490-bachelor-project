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

use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
};

use crate::{
    frontend_data::{BitGenData, BitMultiData, PermGenData},
    tsp_parser::Node,
};

pub trait Computation<T> {
    fn run(&mut self, data: &Arc<Mutex<T>>, next: &Arc<Mutex<u8>>);
}

pub trait PermComputation {
    fn run(
        &mut self,
        gen_data: &Arc<Mutex<VecDeque<PermGenData>>>,
        genes_data: &Arc<Mutex<Vec<Node>>>,
        next: &Arc<Mutex<u8>>,
        stop: &Arc<Mutex<bool>>,
    );
}

pub trait GenComputation {
    fn run(
        &mut self,
        gen_data: &Arc<Mutex<Vec<BitGenData>>>,
        bitstr_size_front: &Arc<Mutex<usize>>,
        next: &Arc<Mutex<u8>>,
        stop: &Arc<Mutex<bool>>,
        multi: &Arc<Mutex<BitMultiData>>,
    );
}
