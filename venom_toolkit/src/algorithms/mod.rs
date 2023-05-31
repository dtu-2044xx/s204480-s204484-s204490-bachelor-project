// File written by Gustav (s204490)
//! Contains the supported algorithms and traits for our computation and setup structs
pub mod aco;
pub mod ea;
pub mod end_conditions;
pub mod sa;

/// Trait for a computation strct
pub trait Computation<State> {
    /// When this method is called the computation starts. The results are all saved in the given `state` variable
    fn run(&mut self, state: &State);
}

/// Trait for a setup struct
pub trait Setup<SetupEnum> {
    /// Returns the amount of runs the user desires
    fn get_amount_of_runs(self) -> usize;

    /// Returns the setup object as an enumerator value
    fn get_setup_obj(self) -> SetupEnum;
}
