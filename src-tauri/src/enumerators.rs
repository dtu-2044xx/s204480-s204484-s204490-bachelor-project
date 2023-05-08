use serde::{Deserialize, Serialize};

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
    TwoOptNormal,
    TwoOptCheats,
    None,
}

/// Represents the different cross-over functions.
#[derive(Debug, PartialEq, Clone, Serialize, Deserialize)]
pub enum CrossOverFunction {
    Order,
    None,
}

/// Types of EA
#[derive(Debug, PartialEq, Clone)]
pub enum EATypes {
    Plus,
}

/// Types of MMAS (ACO)
#[derive(Debug, PartialEq, Clone)]
pub enum MMASTypes {
    NonStar,
    Star,
}
