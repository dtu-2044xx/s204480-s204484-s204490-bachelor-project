use bit_vec::BitVec;
use rand::Rng;
use std::sync::{Arc, Mutex};

use super::tsp_solution::{FitnessFunctions, TSPSolution};

// #[derive(Debug, Clone, serde::Serialize)]
// #[serde(rename_all = "camelCase")]
// pub struct EABitData {
//     pub bitstr_size: usize,
//     pub solutions: Vec<Vec<u8>>,
//     pub optimal_sol: Vec<u8>,
//     pub optimal_fit: usize,
//     pub fitnesses: Vec<usize>,
//     pub done: bool,
// }
use crate::ea_bit::ea_computation::EABitData;
#[derive(Debug, PartialEq, Clone)]
pub enum MutateFunctions {
    EqualDistFlip,
}
#[derive(Debug, PartialEq, Clone)]
pub enum CoolingSchedules {
    Linear,
    Exponential,
}

#[derive(Debug, PartialEq, Clone)]
pub struct SAComputation {
    start_temperature: usize,
    cooling_schedule: CoolingSchedules,
    mutation: MutateFunctions,
    mut_prob: f64,
    fitness_function: FitnessFunctions,
    optimal_fitness: usize,
    optimal_solution: BitVec,
}

impl SAComputation {
    /// Creates a new SAComputation object based on parameters that will be sent from the frontend.
    pub fn new(
        start_temperature: usize,
        cooling_schedule_str: String,
        mutation_str: String,
        mut_prob: f64,
        bitstr_size: usize,
        fitness_function_str: String,
    ) -> Self {
        let cooling_schedule: CoolingSchedules;
        let mutation: MutateFunctions;
        let fitness_function: FitnessFunctions;
        let optimal_fitness: usize;
        let optimal_solution: BitVec;
        match cooling_schedule_str.as_str() {
            "linear" => {
                cooling_schedule = CoolingSchedules::Linear;
            }
            "exponential" => {
                cooling_schedule = CoolingSchedules::Exponential;
            }
            _ => {
                cooling_schedule = CoolingSchedules::Linear;
            }
        }
        match mutation_str.as_str() {
            "EqualDistFlip" => {
                mutation = MutateFunctions::EqualDistFlip;
            }
            _ => {
                mutation = MutateFunctions::EqualDistFlip;
            }
        }
        match fitness_function_str.as_str() {
            "OneMax" => {
                fitness_function = FitnessFunctions::OneMax;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
            "LeadingOnes" => {
                fitness_function = FitnessFunctions::LeadingOnes;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
            _ => {
                fitness_function = FitnessFunctions::OneMax;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
        }

        Self {
            start_temperature,
            cooling_schedule,
            mutation,
            mut_prob,
            fitness_function,
            optimal_fitness,
            optimal_solution,
        }
    }

    fn mutate(&self, solution: &mut TSPSolution) {
        match self.mutation {
            MutateFunctions::EqualDistFlip => {
                for i in 0..solution.get_solution().len() {
                    let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
                    if r <= self.mut_prob as f64
                    /*&& !solution.get_solution().get(i).unwrap()*/
                    {
                        let val = !solution.get_solution()[i].clone();
                        solution.get_mut_solution().set(i, val);
                    }
                }
            }
        }
    }
    pub fn cool(&self, temperature: usize) -> usize {
        match self.cooling_schedule {
            CoolingSchedules::Linear => return temperature - 1,
            CoolingSchedules::Exponential => return 0,
        }
    }

    pub fn run(&mut self, arc: &Arc<Mutex<EABitData>>) {
        let euler: f64 = std::f64::consts::E;
        let mut temperature: usize = self.start_temperature;
        let mut solution: TSPSolution =
            TSPSolution::new(self.optimal_solution.len(), self.fitness_function.clone());
        //while temperature > 0 {
        while solution.get_fitness() < self.optimal_fitness {
            println!("in while. fitness: {}", solution.get_fitness());
            let mut new_solution: TSPSolution = solution.clone();
            self.mutate(&mut new_solution);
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

#[cfg(test)]
mod test {
    use super::*;

    #[test]
    fn test_new() {
        let sa = SAComputation::new(
            500,
            "linear".to_string(),
            "EqualDistFlip".to_string(),
            0.5,
            8,
            "OneMax".to_string(),
        );
        assert_eq!(sa.start_temperature, 500);
        assert_eq!(sa.cooling_schedule, CoolingSchedules::Linear);
        assert_eq!(sa.mutation, MutateFunctions::EqualDistFlip);
        assert_eq!(sa.mut_prob, 0.5);
        assert_eq!(sa.fitness_function, FitnessFunctions::OneMax);
        assert_eq!(sa.optimal_fitness, 8);
        assert_eq!(sa.optimal_solution, BitVec::from_elem(8, true));
    }

    #[test]
    fn test_cool() {
        let temperature_start: usize = 2000;
        let sa: SAComputation = SAComputation {
            start_temperature: temperature_start,
            cooling_schedule: CoolingSchedules::Linear,
            mutation: MutateFunctions::EqualDistFlip,
            mut_prob: 0.0,
            fitness_function: FitnessFunctions::LeadingOnes,
            optimal_fitness: 8,
            optimal_solution: BitVec::from_elem(8, true),
        };
        let temperature_1: usize = sa.cool(sa.start_temperature);
        assert_eq!(temperature_1, 1999);
    }
}
