pub enum FitnessFunction {
    OneMax,
    LeadingOnes,
}

#[derive(Clone, PartialEq, Debug)]
pub enum MutateFunction {
    EqualDistFlip,
    Exchange,
    Jump,
    TwoOpt,
    None,
}

pub enum CrossoverFunction {
    Order,
    None,
}
