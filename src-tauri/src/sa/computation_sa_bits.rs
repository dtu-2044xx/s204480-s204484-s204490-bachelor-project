use bit_vec::BitVec;
use rand::Rng;
use std::sync::{Arc, Mutex};

use crate::traits::TSPSolution;
use crate::{
    ea::computation_ea_bits::EABitData,
    enumerators::{FitnessFunction, MutateFunction},
    helper_functions::HelperFunctions,
    problems::tsp::bitstring::tsp_solution_bits::TSPSolutionBits,
    traits::Computation,
};
#[derive(Debug, PartialEq, Clone)]
pub enum CoolingSchedule {
    Linear,
    Exponential,
}

#[derive(Debug, PartialEq, Clone)]
pub struct ComputationSABits {
    start_temperature: usize,
    cooling_schedule: CoolingSchedule,
    fitness_function: FitnessFunction,
    mutate_function: MutateFunction,
    mut_prob: f64,
    optimal_fitness: usize,
    optimal_solution: BitVec,
    alpha: f64,
}

impl Computation<EABitData> for ComputationSABits {
    fn run(&mut self, data: &Arc<Mutex<EABitData>>, next: &Arc<Mutex<u8>>) {
        let start_time = std::time::Instant::now();
        let euler: f64 = std::f64::consts::E;
        let mut temperature: f64 = self.start_temperature as f64;
        let mut solution: TSPSolutionBits = TSPSolutionBits::new(
            self.optimal_solution.len(),
            self.fitness_function.clone(),
            self.mutate_function.clone(),
        );
        let end_temperature: f64 = 10_f64.powi(-20);
        let mut stop: bool = false;
        while solution.get_fitness() < self.optimal_fitness && temperature > end_temperature {
            if stop {
                break;
            }
            let mut new_solution: TSPSolutionBits = solution.clone();
            new_solution.mutate();
            new_solution.calculate_fitness();
            if new_solution.get_fitness() >= solution.get_fitness() {
                solution = new_solution;
            } else {
                let diff: f64 = (solution.get_fitness() - new_solution.get_fitness()) as f64;
                let p: f64 = euler.powf(-diff / temperature);
                let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
                if r <= p {
                    solution = new_solution;
                }
            }
            temperature = self.cool(temperature);
            let next_lock = next.lock().unwrap();
            let mut data_lock = data.lock().unwrap();
            drop(next_lock);
            data_lock.bitstr_size = self.optimal_solution.len();
            if solution.get_fitness() < self.optimal_fitness && temperature > end_temperature {
                data_lock.done = false
            } else {
                data_lock.done = true;
            }
            data_lock.optimal_fit = self.optimal_fitness;
            data_lock.solutions.push(solution.get_solution().to_bytes());
            data_lock.fitnesses.push(solution.get_fitness());
            data_lock.optimal_sol = self.optimal_solution.to_bytes();
            data_lock.time_spent = start_time.elapsed().as_millis() as usize;
            stop = data_lock.stop;
            drop(data_lock);
        }
    }
}

impl ComputationSABits {
    /// Creates a new SAComputation object based on parameters that will be sent from the frontend.
    pub fn new(
        mut start_temperature: usize,
        cooling_schedule_str: String,
        bitstr_size: usize,
        fitness_function_str: String,
        mutation_str: String,
        mut_prob: f64,
    ) -> Self {
        if start_temperature == 0 {
            start_temperature = bitstr_size.pow(2);
        }
        Self {
            start_temperature,
            cooling_schedule: HelperFunctions::string_to_cooling_enum(cooling_schedule_str),
            mutate_function: HelperFunctions::string_to_mutate_enum(mutation_str),
            mut_prob,
            fitness_function: HelperFunctions::string_to_fitness_enum(fitness_function_str),
            optimal_fitness: bitstr_size,
            optimal_solution: BitVec::from_elem(bitstr_size, true),
            alpha: 1. - (1. / bitstr_size as f64),
        }
    }

    pub fn cool(&self, temperature: f64) -> f64 {
        match self.cooling_schedule {
            CoolingSchedule::Linear => return temperature - 1.,
            CoolingSchedule::Exponential => return temperature * self.alpha,
        }
    }
}

#[cfg(test)]
mod test {
    use super::*;

    #[test]
    fn test_new() {
        let sa = ComputationSABits::new(
            500,
            "linear".to_string(),
            8,
            "OneMax".to_string(),
            "EqualDistFlip".to_string(),
            0.5,
        );
        assert_eq!(sa.start_temperature, 500);
        assert_eq!(sa.cooling_schedule, CoolingSchedule::Linear);
        assert_eq!(sa.mutate_function, MutateFunction::EqualDistFlip);
        assert_eq!(sa.mut_prob, 0.5);
        assert_eq!(sa.fitness_function, FitnessFunction::OneMax);
        assert_eq!(sa.optimal_fitness, 8);
        assert_eq!(sa.optimal_solution, BitVec::from_elem(8, true));
    }

    #[test]
    fn test_cool() {
        let temperature_start: usize = 2000;
        let sa: ComputationSABits = ComputationSABits {
            start_temperature: temperature_start,
            cooling_schedule: CoolingSchedule::Linear,
            mutate_function: MutateFunction::EqualDistFlip,
            mut_prob: 0.0,
            fitness_function: FitnessFunction::LeadingOnes,
            optimal_fitness: 8,
            optimal_solution: BitVec::from_elem(8, true),
            alpha: 0.,
        };
        let temperature_1: f64 = sa.cool(sa.start_temperature as f64);
        assert_eq!(temperature_1, 1999.);
    }
}
