pub mod tsp_instance;
pub mod ks_instance;

pub enum Problems {
    TSP,
    Benchmark,
    KS,
}

pub trait Instance {}