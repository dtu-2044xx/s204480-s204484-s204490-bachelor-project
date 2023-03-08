use std::sync::{Arc, Mutex};

pub trait Computation<T> {
    fn run(&mut self, output: &Arc<Mutex<T>>);
}
