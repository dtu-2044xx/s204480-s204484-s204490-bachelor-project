pub mod algorithms;
pub mod computations;
pub mod enumerators;
pub mod frontend_data;
pub mod helper_functions;
pub mod problems;
pub mod searchspace;

use algorithms::aco::mmas::pheromones_perm::PheromonesPerm;
use enumerators::CrossOverFunction;
use problems::ProblemInstances;
use searchspace::perm_solution::PermSolution;
use serde::{Deserialize, Serialize};

/// Overall state of the audio player
#[derive(Serialize, Deserialize, Debug)]
pub struct MessageState {
    pub state: AlgoStates,
}

#[derive(Serialize, Deserialize, Debug)]
pub enum AlgoStates {
    MMASPermReq {
        amount: usize,
        problem_instance: ProblemInstances,
        alpha: f64,
        beta: f64,
        phero: PheromonesPerm,
    },
    EAPermReq {
        amount: usize,
        parents: Vec<PermSolution>,
        crossover_method: CrossOverFunction,
    },
    TSPPermSols {
        sols: Vec<PermSolution>,
    },
    WorkerConnected,
    CheckStatus,
}
