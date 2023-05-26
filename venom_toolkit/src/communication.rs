use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
};

use serde::Serialize;
use ts_rs::TS;

use crate::searchspace::graph::Node;

/// Object that contains information about a single generation from a permutation algorithm
#[derive(Clone, serde::Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PermGenData {
    /// Indicates if the associated run is complete
    pub done: bool,
    /// The current generation's number
    pub generation: usize,
    /// The current generation's best fitness value
    pub fitness: f64,
    /// The current generation's best fitness value's solution
    pub solution: Vec<f64>,
    /// Fitness of the optimal solution
    pub optimal_fitness: f64,
    /// Absolute difference between the best found solution and the optimal one
    pub absolute_difference: f64,
    /// How much smaller the fitness of the optimal solution is compared to the current best solution
    pub percentage_difference: f64,
    /// How much CPU time the run has used
    pub time_spent: usize,
}

/// Object that contains information about a batch of a permutation algorithm
#[derive(Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PermMultiData {
    /// Contains the best fitness values from a batch
    pub measurements: Vec<f64>,
    /// Contains the best solution from a batch
    pub solutions: Vec<Vec<f64>>,
    /// Keeps track of which runs has begun in a batch
    pub begun_runs: Vec<bool>,
    /// Keeps track of which runs has finished in a batch
    pub finished_runs: Vec<bool>,
    /// Indicates if the associated run is complete
    pub done: bool,
    /// How much CPU time the run has used
    pub time_spent: usize,
}

/// A state struct for sharing data about a permutation run
pub struct PermState {
    /// A vector containing `PermGenData` objects. It is used like a FIFO queue.
    pub gen_data: Arc<Mutex<VecDeque<PermGenData>>>,
    /// A next-in-line mutex. Whoever holds it is guarenteed to gain access to the `PermGenData` vector once its mutex is unlocked.
    pub next: Arc<Mutex<u8>>,
    /// A boolean indicating if the current run should terminate ASAP, i.e. if the user went back to setup.
    pub stop: Arc<Mutex<bool>>,
    /// An object with data about the current batch, if multiple runs are desired
    pub multi: Arc<Mutex<PermMultiData>>,
    /// A vector containing the chosen TSP problem's node/genes/cities. This never changes during a run.
    pub tsp_instance: Arc<Mutex<Vec<Node>>>,
    /// Central cluster IP address
    pub ip: Arc<Mutex<String>>,
}

/// Object that contains information about a single generation from a bitstring/benchmark algorithm
#[derive(Clone, serde::Serialize, TS, Debug)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct BitGenData {
    /// The current generation's solution
    pub solution: Vec<u8>,
    /// The current generation's best fitness value
    pub fitness: f64,
    /// The current generation's number
    pub generation: usize,
    /// Indicates if the associated run is complete
    pub done: bool,
    /// How much CPU time the run has used
    pub time_spent: usize,
}

/// Object that contains information about a batch from a bitstring/benchmark algorithm
#[derive(Clone, serde::Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct BitMultiData {
    /// Contains the different generation numbers from a batch
    pub measurements: Vec<f64>,
    /// Keeps track of which runs has begun in a batch
    pub begun_runs: Vec<bool>,
    /// Keeps track of which runs has finished in a batch
    pub finished_runs: Vec<bool>,
    /// Indicates if the associated run is complete
    pub done: bool,
    /// How much CPU time the run has used
    pub time_spent: usize,
}

/// A state struct for sharing data about a benchmark run
pub struct BitState {
    /// A vector containing `BitGenData` objects. It is used like a FIFO queue.
    pub gen_data: Arc<Mutex<VecDeque<BitGenData>>>,
    /// A next-in-line mutex. Whoever holds it is guarenteed to gain access to the `PermGenData` vector once its mutex is unlocked.
    pub next: Arc<Mutex<u8>>,
    /// A boolean indicating if the current run should terminate ASAP, i.e. if the user went back to setup.
    pub stop: Arc<Mutex<bool>>,
    /// An object with data about the current batch, if multiple runs are desired
    pub multi: Arc<Mutex<BitMultiData>>,
    /// The size of the bitstring used in a benchmark run
    pub bitstr_size: Arc<Mutex<usize>>,
}

pub mod cluster {
    use crate::algorithms::aco::mmas::pheromones_perm::PheromonesPerm;
    use crate::enumerators::{CrossOverFunction, SetupObjs};
    use crate::problems::ProblemInstances;
    use crate::searchspace::graph::Node;
    use crate::searchspace::perm_solution::PermSolution;
    use serde::{Deserialize, Serialize};

    #[derive(Serialize, Deserialize, Debug, Clone)]
    #[serde(rename_all = "camelCase")]
    pub struct DataPoint {
        pub x_axis: String,
        pub measurement: f64,
    }

    #[derive(Serialize, Deserialize, Debug, Clone)]
    #[serde(rename_all = "camelCase")]
    pub struct StateData {
        pub done: bool,
        pub fitnesses: Vec<f64>,
        pub generations: Vec<usize>,
        pub solution: Vec<f64>,
    }

    #[derive(Serialize, Deserialize, Debug, Clone)]
    #[serde(rename_all = "camelCase")]
    pub struct TSPFileData {
        pub problem_type: String,
        pub best_fitness: f64,
        pub generation: usize,
        pub optimal_fitness: f64,
        pub absolute_difference: f64,
        pub percentage_difference: f64,
        pub fitness_data: Vec<DataPoint>,
        pub genes: Vec<Node>,
        pub time_spent: usize,
        pub state_data: StateData,
        pub start_drawing: bool,
        pub solution_history: Vec<Vec<f64>>,
    }

    #[derive(Serialize, Deserialize, Debug, Clone)]
    #[serde(rename_all = "camelCase")]
    pub struct KSFileData {
        pub problem_type: String,
        pub best_fitness: f64,
        pub current_generation: usize,
        pub solutions: Vec<String>,
        pub fitnesses: Vec<DataPoint>,
        pub time_spent: usize,
    }

    #[derive(Serialize, Deserialize, Debug, Clone)]
    #[serde(rename_all = "camelCase")]
    pub struct BenchFileData {
        pub problem_type: String,
        pub bitstr_size: usize,
        pub solutions: Vec<Vec<usize>>,
        pub optimal_sol: Vec<usize>,
        pub fitnesses: Vec<DataPoint>,
        pub time_spent: usize,
        pub best_fitness: f64,
    }

    #[derive(Serialize, Deserialize, Debug)]
    pub enum MessageContent {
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
        PermSols {
            sols: Vec<PermSolution>,
        },
        WorkerConnected,
        CheckStatus,
        SetupObj(SetupObjs),
        NotifyWorkers,
        AskedForWork,
        TSPFileData(TSPFileData),
        AskedForTSP,
        TSPFiles(Vec<TSPFileData>),
        BenchFileData(BenchFileData),
        BenchFiles(Vec<BenchFileData>),
        AskedForBench,
        KSFileData(KSFileData),
        KSFiles(Vec<KSFileData>),
        AskedForKS,
    }
}
