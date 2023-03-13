use bit_vec::BitVec;
use rand::Rng;
use std::sync::{Arc, Mutex};

use super::{
    computation_ea_bits::EABitData,
    enumerators::{FitnessFunction, MutateFunction},
    traits::*,
    tsp_solution_bits::TSPSolutionBits,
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
}

impl Computation<EABitData> for ComputationSABits {
    fn run(&mut self, arc: &Arc<Mutex<EABitData>>) {
        let euler: f64 = std::f64::consts::E;
        let mut temperature: usize = self.start_temperature;
        let mut solution: TSPSolutionBits = TSPSolutionBits::new(
            self.optimal_solution.len(),
            self.fitness_function.clone(),
            self.mutate_function.clone(),
        );
        //while temperature > 0 {
        while solution.get_fitness() < self.optimal_fitness && temperature > 0 {
            println!("in while. fitness: {}", solution.get_fitness());
            let mut new_solution: TSPSolutionBits = solution.clone();
            new_solution.mutate();
            new_solution.calculate_fitness();
            if new_solution.get_fitness() >= solution.get_fitness() {
                solution = new_solution;
            } else {
                println!(
                    "new_sol: {}, sol: {}",
                    new_solution.get_fitness(),
                    solution.get_fitness()
                );
                let diff: f64 = (solution.get_fitness() - new_solution.get_fitness()) as f64;
                println!(
                    "diff: {}, temperature: {}, eul: {}",
                    diff,
                    temperature,
                    euler.powf(-diff / temperature as f64)
                );
                let p: f64 = euler.powf(-diff / temperature as f64);
                let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
                println!("p: {}, r: {}", p, r);
                if r <= p {
                    solution = new_solution;
                    println!("Choosing worse solution.");
                }
            }
            temperature = self.cool(temperature);
            {
                let mut guard = arc.lock().unwrap();
                guard.bitstr_size = self.optimal_solution.len();
                //temperature > 0 {
                if solution.get_fitness() < self.optimal_fitness {
                    guard.done = false
                } else {
                    guard.done = true;
                }
                guard.optimal_fit = self.optimal_fitness;
                let index: usize = guard.solutions.len();
                guard
                    .solutions
                    .insert(index, solution.get_solution().to_bytes());
                guard.fitnesses.insert(index, solution.get_fitness());
                guard.optimal_sol = self.optimal_solution.to_bytes();
            }
        }
        println!("after while. Fitness: {}", solution.get_fitness());
    }
}

impl ComputationSABits {
    /// Creates a new SAComputation object based on parameters that will be sent from the frontend.
    pub fn new(
        start_temperature: usize,
        cooling_schedule_str: String,
        bitstr_size: usize,
        fitness_function_str: String,
        mutation_str: String,
        mut_prob: f64,
    ) -> Self {
        let cooling_schedule: CoolingSchedule;
        let mutate_function: MutateFunction;
        let fitness_function: FitnessFunction;
        let optimal_fitness: usize;
        let optimal_solution: BitVec;
        match cooling_schedule_str.as_str() {
            "linear" => {
                cooling_schedule = CoolingSchedule::Linear;
            }
            "exponential" => {
                cooling_schedule = CoolingSchedule::Exponential;
            }
            _ => {
                cooling_schedule = CoolingSchedule::Linear;
            }
        }
        match mutation_str.as_str() {
            "EqualDistFlip" => {
                mutate_function = MutateFunction::EqualDistFlip;
            }
            _ => {
                mutate_function = MutateFunction::EqualDistFlip;
            }
        }
        match fitness_function_str.as_str() {
            "OneMax" => {
                fitness_function = FitnessFunction::OneMax;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
            "LeadingOnes" => {
                fitness_function = FitnessFunction::LeadingOnes;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
            _ => {
                fitness_function = FitnessFunction::OneMax;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
        }

        Self {
            start_temperature,
            cooling_schedule,
            mutate_function,
            mut_prob,
            fitness_function,
            optimal_fitness,
            optimal_solution,
        }
    }

    pub fn cool(&self, temperature: usize) -> usize {
        match self.cooling_schedule {
            CoolingSchedule::Linear => return temperature - 1,
            CoolingSchedule::Exponential => return 0,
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
        };
        let temperature_1: usize = sa.cool(sa.start_temperature);
        assert_eq!(temperature_1, 1999);
    }
}
