use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
};

use crate::{
    frontend_data::{BitGenData, BitMultiData, PermGenData},
    problems::tsp::tsp_instance::Node,
};

pub trait PermComputation {
    fn run(
        &mut self,
        gen_data: &Arc<Mutex<VecDeque<PermGenData>>>,
        genes_data: &Arc<Mutex<Vec<Node>>>,
        next: &Arc<Mutex<u8>>,
        stop: &Arc<Mutex<bool>>,
    );
}

pub trait BitComputation {
    fn run(
        &mut self,
        gen_data: &Arc<Mutex<Vec<BitGenData>>>,
        bitstr_size_front: &Arc<Mutex<usize>>,
        next: &Arc<Mutex<u8>>,
        stop: &Arc<Mutex<bool>>,
        multi: &Arc<Mutex<BitMultiData>>,
    );
}
