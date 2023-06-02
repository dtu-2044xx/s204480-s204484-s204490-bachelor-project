// File written by everyone
//! Contains enumerators used throughout the library
use crate::algorithms::{
    aco::mmas::{computation_mmas_bits::MMASBitsSetup, computation_mmas_perm::MMASPermSetup},
    ea::{computation_ea_bits::EABitsSetup, computation_ea_perm::EAPermSetup},
    sa::{computation_sa_bits::SABitsSetup, computation_sa_perm::SAPermSetup},
};
use serde::{Deserialize, Serialize};

/// Contains the different fitness functions' names
#[derive(Debug, PartialEq, Clone)]
pub enum FitnessFunction {
    /// Counts the amount of 1-bits in the bitstring. Used only in the bitstring searchspace
    OneMax,
    /// Counts the amount of 1-bits before the first 0-bit in the bitstring. Used only in the bitstring searchspace
    LeadingOnes,
    /// Sums up the chosen items' values, according to the solution. The fitness is 0 if the weight capacity is exceeded. Used only in the bitstring searchspace
    KS,
}

/// Contains the different mutation functions' names
#[derive(Debug, PartialEq, Clone, Serialize, Deserialize)]
pub enum MutateFunction {
    /// Every bit has an equal probability of flipping. Used only in the bitstring searchspace
    EqualDistFlip,
    /// An improved version of `EqualDistFlip` based on Algorithm 5 on page 5 in Analysis of Evolutionary Algorithms: From Computational Complexity Analysis to Algorithm Engineering by Jansen and Zarges from 2011. Used only in the bitstring searchspace
    EqualDistFlipImproved,
    // Random Local Search flips 1 random bit. Used only in the bitstring searchspace
    RLS,
    /// Randomly chooses two indices and exhcanges their values. Used only in the permuation searchspace
    Exchange,
    /// Randomly chooses an index whose value is moved to another random index, where all the elements are shifted accordingly. Used only in the permuation searchspace
    Jump,
    /// Adds or removes crossing between graph edges. Used only in the permuation searchspace
    TwoOpt,
    /// Utilizes `TwoOpt` in order to remove a crossing between graph edges. Can be used to reach a local minimum in the searchspace. Used only in the permuation searchspace
    DeterministicLocalSearch,
    /// Used to signify that no mutation function should be used
    None,
}

/// Contains the different cross-over functions' names
#[derive(Debug, PartialEq, Clone, Serialize, Deserialize)]
pub enum CrossOverFunction {
    /// Chooses a sequence of random length of one parent, and inserts the missing numbers from the second parent. Used only in the permuation searchspace
    Order,
    /// A random index is computed, then up to that index parent 1's solution is copied to the offspring. After the index the copying is from the second parent. Used only in the bitstring searchspace
    OnePoint,
    /// Used to signify that no crossover function should be used
    None,
}

/// Contains the different types of MMAS (ACO)
#[derive(Debug, PartialEq, Clone)]
pub enum MMASTypes {
    /// When comparing a new solution to the currently best, the new one has to have an equal or better fitness value
    NonStar,
    /// When comparing a new solution to the currently best, the new one has to have a strictly better fitness value
    Star,
}

/// Enumerator of all the different setup objects
///
/// Each value is another enum containing the setup objects of a specific searchspace
#[derive(Debug, Serialize, Deserialize)]
pub enum SetupObjs {
    PermSetup(PermSetupEnum),
    BitsSetup(BitsSetupEnum),
}

/// Enumerator of all the permutation setup structs
#[derive(Debug, Serialize, Deserialize)]
pub enum PermSetupEnum {
    EAPermSetup(EAPermSetup),
    MMASPermSetup(MMASPermSetup),
    SAPermSetup(SAPermSetup),
}

/// Enumerator of all the bitstring setup structs
#[derive(Debug, Serialize, Deserialize)]
pub enum BitsSetupEnum {
    EABitsSetup(EABitsSetup),
    MMASBitsSetup(MMASBitsSetup),
    SABitsSetup(SABitsSetup),
}

/// Enumerator of all the cooling schedule SA supports
#[derive(Debug, PartialEq)]
pub enum CoolingSchedule {
    Linear,
    Exponential,
}
