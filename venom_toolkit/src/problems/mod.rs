use serde::{Deserialize, Serialize};

use self::{ks_instance::KSInstance, tsp_instance::TSPInstance};

pub mod ks_instance;
pub mod tsp_instance;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum ProblemInstances {
    TSP(TSPInstance),
    Benchmark,
    KS(KSInstance),
}

pub trait Instance<P> {
    fn parse(filename: &str) -> P;
}
