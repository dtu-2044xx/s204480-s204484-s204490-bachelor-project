use crate::tsp_parser::Node;
use std::sync::{Arc, Mutex};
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
    /// The current generation's best fitness value
    pub fitness: usize,
    /// The current generation's best fitness value's solution
    pub solution: Vec<usize>,
}

/// A state struct for sharing data about a permutation run
/// 1. A vector containing `PermGenData` objects. It is used like a FIFO queue.
/// 2. A vector containing the chosen problem's node/genes/cities. This never changes during a run.
/// 3. A next-in-line mutex. Whoever holds it is guarenteed to gain access to the `PermGenData` vector once its mutex is unlocked.
/// 4. A boolean indicating if the current run should terminate ASAP, i.e. if the user went back to setup.
pub struct PermState(
    pub Arc<Mutex<Vec<PermGenData>>>,
    pub Arc<Mutex<Vec<Node>>>,
    pub Arc<Mutex<u8>>,
    pub Arc<Mutex<bool>>,
);
