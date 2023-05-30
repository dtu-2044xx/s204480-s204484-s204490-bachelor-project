//! Data structures used by the cluster network
use serde::{Deserialize, Serialize};
use venom_toolkit::{
    communication::{BenchFileData, KSFileData, TSPFileData},
    enumerators::SetupObjs,
};

#[derive(Serialize, Deserialize, Debug)]
pub enum MessageContent {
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
