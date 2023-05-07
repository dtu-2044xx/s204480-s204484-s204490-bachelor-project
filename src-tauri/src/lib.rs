pub mod algorithms;
pub mod computations;
pub mod enumerators;
pub mod frontend_data;
pub mod helper_functions;
pub mod problems;
use algorithms::aco::mmas::pheromones_perm::PheromonesPerm;
use enumerators::CrossOverFunction;
use problems::tsp::{perm::tsp_solution_perm::TSPSolutionPerm, tsp_instance::TSPInstance};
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
        tsp_instance: TSPInstance,
        alpha: f64,
        beta: f64,
        phero: PheromonesPerm,
    },
    EAPermReq {
        amount: usize,
        parents: Vec<TSPSolutionPerm>,
        crossover_method: CrossOverFunction,
    },
    TSPPermSols {
        sols: Vec<TSPSolutionPerm>,
    },
    WorkerConnected,
    CheckStatus,
}
