// File written by Gustav (s204490)
//! Contains the supported algorithms and traits for our computation and setup structs
use std::time::Instant;

pub mod aco;
pub mod ea;
pub mod end_conditions;
pub mod sa;

/// Trait for a computation strct
pub trait Computation<State> {
    /// When this method is called the computation starts. The results are all saved in the given `state` variable
    fn run(&mut self, state: &State);

    /// Save the timestamp for when the run started
    fn set_start_time(&mut self, start_time: Instant);

    /// Sets the run's index, used to keep track of which runs have started or not in a multi-run
    fn set_index(&mut self, index: usize);
}

/// Trait for a setup struct
pub trait Setup<SetupEnum> {
    /// Returns the amount of runs the user desires
    fn get_amount_of_runs(self) -> usize;

    /// Returns the setup object as an enumerator value
    fn get_setup_obj(self) -> SetupEnum;
}
