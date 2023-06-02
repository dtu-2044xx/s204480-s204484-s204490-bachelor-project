// File written by Gustav (s204490)
//! Contains the problem instances supported by the library.
use self::{ks_instance::KSInstance, tsp_instance::TSPInstance};
use serde::{Deserialize, Serialize};

pub mod ks_instance;
pub mod tsp_instance;

/// A trait that all problems must implement. A problem instance is a data structure that contains data about the problem. E.g. the cities in a TSP problem or the items in a knapsack problem.
pub trait Instance<P> {
    /// Takes a filepath for the problem and returns the problem instance object
    fn parse(filename: &str) -> P;
}

/// An enumerator of the different problems the program supports.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum ProblemInstances {
    /// The Travelling Salesman Problem
    TSP(TSPInstance),
    /// The Knapsack problem
    KS(KSInstance),
    /// Represents a benchmark problem, used to differentiate the benchmark specific code from other bitstring problems
    Benchmark,
}
