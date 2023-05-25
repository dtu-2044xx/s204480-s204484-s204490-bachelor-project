use serde::{Deserialize, Serialize};

use crate::algorithms::{ea::{computation_ea_perm::EAPermSetup, computation_ea_bits::EABitsSetup}, aco::mmas::{computation_mmas_perm::MMASPermSetup, computation_mmas_bits::MMASBitsSetup}, sa::{computation_sa_perm::SAPermSetup, computation_sa_bits::SABitsSetup}};

/// Represents the different fitness functions.
#[derive(Debug, PartialEq, Clone)]
pub enum FitnessFunction {
    OneMax,
    LeadingOnes,
    TSP,
    KS,
}

/// Represents the different mutation functions.
#[derive(Debug, PartialEq, Clone, Serialize, Deserialize)]
pub enum MutateFunction {
    EqualDistFlip,
    EqualDistFlipImproved,
    Exchange,
    Jump,
    TwoOpt,
    DeterministicLocalSearch,
    None,
    RLS,
}

/// Represents the different cross-over functions.
#[derive(Debug, PartialEq, Clone, Serialize, Deserialize)]
pub enum CrossOverFunction {
    Order,
    OnePoint,
    None,
}

/// Types of MMAS (ACO)
#[derive(Debug, PartialEq, Clone)]
pub enum MMASTypes {
    NonStar,
    Star,
}

/// Enumerator of all the different setup objects
#[derive(Debug, Serialize, Deserialize)]
pub enum SetupObjs {
    EAPerm(EAPermSetup),
    MMASPerm(MMASPermSetup),
    SAPerm(SAPermSetup),
    EABits(EABitsSetup),
    MMASBits(MMASBitsSetup),
    SABits(SABitsSetup),
}