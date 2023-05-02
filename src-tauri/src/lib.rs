pub mod algorithms;
pub mod computations;
pub mod enumerators;
pub mod frontend_data;
pub mod helper_functions;
pub mod problems;
use algorithms::aco::mmas::pheromones_perm::PheromonesPerm;
use problems::tsp::perm::tsp_solution_perm::TSPSolutionPerm;
use serde::{Deserialize, Serialize};

/// Overall state of the audio player
#[derive(Serialize, Deserialize, Debug)]
pub struct MessageState {
    pub state: AlgoStates,
}

#[derive(Serialize, Deserialize, Debug)]
pub enum AlgoStates {
    MMASSolReq {
        amount: usize,
        path: String,
        alpha: f64,
        beta: f64,
        phero: PheromonesPerm,
    },
    TSPPermSols {
        sols: Vec<TSPSolutionPerm>,
    },
    WorkerConnected,
}
