// File written by Peter (s204484)
use crate::enumerators::CoolingSchedule;

pub mod computation_sa_bits;
pub mod computation_sa_perm;

/// Decreases the temperature using the cooling schedule and potentially the cooling_constants
pub fn cool(
    temperature: f64,
    cooling_schedule: &CoolingSchedule,
    cooling_constants: &[f64],
) -> f64 {
    match cooling_schedule {
        CoolingSchedule::Linear => {
            if temperature < 1. {
                return 0.;
            }
            temperature - 1.
        }
        CoolingSchedule::Exponential => temperature * cooling_constants[0],
    }
}
