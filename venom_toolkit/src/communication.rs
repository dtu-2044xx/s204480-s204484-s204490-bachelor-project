// File written by Gustav (s204490)
//! Contains the data structures used to communicate between the frontend and backend, as well as the cluster
use crate::searchspace::graph::Node;
use serde::Serialize;
use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
};
use ts_rs::TS;

/// Object that contains information about a single generation from a permutation algorithm
#[derive(Clone, serde::Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PermGenData {
    /// Indicates if the associated run is complete
    pub done: bool,
    /// The current generation's number
    pub generation: usize,
    /// The current generation's best measurment value, e.g. the best fitness value
    pub measurement: f64,
    /// The current generation's best solution, based on measurement value
    pub solution: Vec<f64>,
    /// The optimal measurement value, e.g. the optimal fitness of a TSP problem
    pub optimal_measurement: f64,
    /// Absolute difference between the best found solution and the optimal one's measurement value
    pub absolute_difference: f64,
    /// How much smaller the fitness of the optimal solution is compared to the current best solution
    pub percentage_difference: f64,
    /// How much CPU time the run has used
    pub time_spent: usize,
}

/// Object that contains information about a batch of permutation runs
#[derive(Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PermMultiData {
    /// Contains the best value from each run
    pub measurements: Vec<f64>,
    /// Contains the solution from each run
    pub solutions: Vec<Vec<f64>>,
    /// Keeps track of which runs has begun in the batch
    pub begun_runs: Vec<bool>,
    /// Keeps track of which runs has finished in the batch
    pub finished_runs: Vec<bool>,
    /// Indicates that all of the batch's runs are done
    pub done: bool,
    /// How much CPU time the run has used
    pub time_spent: usize,
}

/// A state struct for sharing data about a permutation run. The application only has one of these
pub struct PermState {
    /// A vector containing `PermGenData` objects. It is used like a FIFO queue.
    pub gen_data: Arc<Mutex<VecDeque<PermGenData>>>,
    /// A next-in-line mutex. Whoever holds it is guarenteed to gain access to the `PermGenData` vector once its mutex is unlocked.
    pub next: Arc<Mutex<u8>>,
    /// A boolean indicating if the current run should terminate ASAP, i.e. if the user went back to setup.
    pub stop: Arc<Mutex<bool>>,
    /// An object with data about the current batch, if multiple runs are desired
    pub multi: Arc<Mutex<PermMultiData>>,
    /// A vector containing the problem's graph nodes, if applicable
    pub nodes: Arc<Mutex<Vec<Node>>>,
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
    /// The current generation's best measurment value, e.g. the best fitness value
    pub measurement: f64,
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
    /// Contains the best value from each run
    pub measurements: Vec<f64>,
    /// Keeps track of which runs has begun in the batch
    pub begun_runs: Vec<bool>,
    /// Keeps track of which runs has finished in the batch
    pub finished_runs: Vec<bool>,
    /// Indicates that all of the batch's runs are done
    pub done: bool,
    /// How much CPU time the run has used
    pub time_spent: usize,
}

/// A state struct for sharing data about a benchmark run. The application only has one of these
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
    //! Data structures used by the cluster network
    use crate::algorithms::aco::mmas::pheromones_perm::PheromonesPerm;
    use crate::enumerators::{CrossOverFunction, SetupObjs};
    use crate::problems::ProblemInstances;
    use crate::searchspace::graph::Node;
    use crate::searchspace::perm_solution::PermSolution;
    use serde::{Deserialize, Serialize};
    use ts_rs::TS;

    /// Interface for a (x,y) point on the measurements plot
    #[derive(Serialize, Deserialize, Debug, Clone, TS)]
    #[serde(rename_all = "camelCase")]
    #[ts(export)]
    pub struct DataPoint {
        /// The x coordinate
        pub x_axis: String,
        /// The y coordinate
        pub measurement: f64,
    }

    /// Data structure of the data file used for saving a TSP run
    #[derive(Serialize, Deserialize, Debug, Clone, TS)]
    #[serde(rename_all = "camelCase")]
    #[ts(export)]
    pub struct TSPFileData {
        /// Describes what problem this file has data for. It is used by the frontend in order to navigate to the correct page. It is always "tsp" for this file
        pub problem_type: String,
        /// The best fitness value found
        pub best_fitness: f64,
        /// The amount of generations made
        pub generations: usize,
        /// The optimal fitness value of the TSP problem chosen. This might be -1 if it is unknown
        pub optimal_fitness: f64,
        /// The absolute difference between the best fitness value and the optimal value
        pub absolute_difference: f64,
        /// The percentage difference between the best fitness value and the optimal value
        pub percentage_difference: f64,
        /// Data for the measurements plot
        pub data_points: Vec<DataPoint>,
        /// Data for the solution graph
        pub nodes: Vec<Node>,
        /// The total amount of time the backend spent on the run
        pub time_spent: usize,
        /// Indicates that the frontend should start drawing the solution
        pub start_drawing: bool,
        /// A vector containing the best solution of each generation
        pub solution_history: Vec<Vec<f64>>,
    }
    /// Data structure of the data file used for saving a knapsack run
    #[derive(Serialize, Deserialize, Debug, Clone, TS)]
    #[serde(rename_all = "camelCase")]
    #[ts(export)]
    pub struct KSFileData {
        /// Describes what problem this file has data for. It is used by the frontend in order to navigate to the correct page. It is always "tsp" for this file
        pub problem_type: String,
        /// The best fitness value found
        pub best_fitness: f64,
        /// The amount of generations made
        pub generations: usize,
        /// A vector containing the best solution of each generation.
        pub solutions: Vec<String>,
        /// Data for the measurements plot
        pub data_points: Vec<DataPoint>,
        /// The total amount of time the backend spent on the run
        pub time_spent: usize,
    }

    /// Data structure of the data file used for saving a benchmark run
    #[derive(Serialize, Deserialize, Debug, Clone, TS)]
    #[serde(rename_all = "camelCase")]
    #[ts(export)]
    pub struct BenchFileData {
        /// Describes what problem this file has data for. It is used by the frontend in order to navigate to the correct page. It is always "tsp" for this file
        pub problem_type: String,
        /// The size of the run's bitstring
        pub bitstr_size: usize,
        /// A vector containing the best solution per generation
        pub solutions: Vec<Vec<usize>>,
        /// Data for the measurements plot
        pub data_points: Vec<DataPoint>,
        /// The total amount of time the backend spent on the run
        pub time_spent: usize,
        /// The best fitness value found
        pub best_fitness: f64,
    }

    #[derive(Serialize, Deserialize, Debug)]
    pub enum MessageContent {
        /// Request for making MMAS permutation solutions
        MMASPermReq {
            /// Amount of solutions to make
            amount: usize,
            /// The problem instance, e.g. a tsp problem
            problem_instance: ProblemInstances,
            /// The user defined alpha value
            alpha: f64,
            /// The user defined beta value
            beta: f64,
            /// The run's pheromone table
            phero: PheromonesPerm,
        },
        /// Request for making EA permutation solutions
        EAPermReq {
            /// Amount of solutions to make
            amount: usize,
            /// The solution's parents, which are solutions themselves
            parents: Vec<PermSolution>,
            /// The crossover function that should be used
            crossover_function: CrossOverFunction,
        },
        /// Response containing a vector of permutation solutions
        PermSols { sols: Vec<PermSolution> },
        /// Used by worker nodes to tell Central that they are a worker
        WorkerConnected,
        /// Used by clients to check if Central has one or more workers connected
        CheckStatus,
        /// A request containing a setup object used to start a run on the cluster, e.g. an EA permutation setup would start an EA permutation run
        SetupObj(SetupObjs),
        /// Used by the Central node to tell its workers that there is work to do
        NotifyWorkers,
        /// Used by the workers to ask the Central for some work
        AskedForWork,
        /// Used by the workers to send a finished run's TSP data file to the Central node
        TSPFileData(TSPFileData),
        /// Used by the clients to ask for TSP data files
        AskedForTSP,
        /// Used by Central to give the client a list of TSP data files
        TSPFiles(Vec<TSPFileData>),
        /// Used by the workers to send a finished run's benchmark data file to the Central node
        BenchFileData(BenchFileData),
        /// Used by Central to give the client a list of benchmark data files
        BenchFiles(Vec<BenchFileData>),
        /// Used by the clients to ask for benchmark data files
        AskedForBench,
        /// Used by the workers to send a finished run's knapsack data file to the Central node
        KSFileData(KSFileData),
        /// Used by Central to give the client a list of knapsack data files
        KSFiles(Vec<KSFileData>),
        /// Used by the clients to ask for knapsack data files
        AskedForKS,
    }
}
