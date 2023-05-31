// File written by Gustav (s204490)
//! Contains the supported algorithms and traits for our computation and setup structs
use crate::{
    communication::{BitState, PermState},
    enumerators::{BitsSetupEnum, PermSetupEnum},
};

pub mod aco;
pub mod ea;
pub mod end_conditions;
pub mod sa;

/// Trait for permutation computation struct
pub trait PermComputation {
    /// When this method is called the computation starts. The results are all saved in the given `state` variable
    fn run(&mut self, state: &PermState);
}

/// Trait for bitstring computation strct
pub trait BitComputation {
    /// When this method is called the computation starts. The results are all saved in the given `state` variable
    fn run(&mut self, state: &BitState);
}

/// Trait for permutation setup struct
pub trait PermSetup {
    /// Returns the amount of runs the user desires
    fn get_setup_obj(self) -> PermSetupEnum;

    /// Returns the setup object as an enumerator value
    fn get_amount_of_runs(self) -> usize;
}

/// Trait for bitstring setup struct
pub trait BitsSetup {
    /// Returns the amount of runs the user desires
    fn get_amount_of_runs(self) -> usize;

    /// Returns the setup object as an enumerator value
    fn get_setup_obj(self) -> BitsSetupEnum;
}
