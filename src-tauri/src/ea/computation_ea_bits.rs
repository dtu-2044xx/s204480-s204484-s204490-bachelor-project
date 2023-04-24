use std::sync::{Arc, Mutex};

use bit_vec::BitVec;
use ts_rs::TS;

use crate::enumerators::{EATypes, FitnessFunction, MutateFunction};
use crate::helper_functions::HelperFunctions;
use crate::problems::tsp::bitstring::population_tsp_bits::PopulationTSPBits;
use crate::problems::tsp::bitstring::tsp_solution_bits::TSPSolutionBits;
use crate::traits::Computation;
use crate::traits::{Population, TSPSolution};

/// Data payload sent from backend to frontend
#[derive(Debug, Clone, serde::Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct EABitData {
    pub stop: bool,
    pub bitstr_size: usize,
    pub solutions: Vec<Vec<u8>>,
    pub optimal_sol: Vec<u8>,
    pub optimal_fit: usize,
    pub fitnesses: Vec<usize>,
    pub done: bool,
    pub generations: Vec<usize>,
    pub begun_runs: Vec<bool>,
    pub finished_runs: Vec<bool>,
    pub time_spent: usize,
}

/// Represents an object that computes EA with bitstrings
#[derive(Debug, PartialEq, Clone)]
pub struct ComputationEABits {
    current_generation: usize,
    mu: usize,
    lambda: usize,
    mutate_func: MutateFunction,
    mut_prob: f64,
    ea_type: EATypes,
    population: PopulationTSPBits,
    fitness_func: FitnessFunction,
    optimal_fitness: usize,
    optimal_solution: BitVec,
    index: usize,
}

/// ComputationEABits derives from the Computation interface
impl Computation<EABitData> for ComputationEABits {
    fn run(&mut self, data: &Arc<Mutex<EABitData>>, next: &Arc<Mutex<u8>>) {
        let start_time = std::time::Instant::now();
        self.population.calculate_fitness();
        let mut best_fitness = self.population.get_fittest().get_fitness();
        let mut stop = false;
        while best_fitness != self.optimal_fitness {
            if stop {
                break;
            }
            let mut offsprings = self.population.select(self.lambda);
            for offspring in &mut offsprings {
                offspring.mutate();
                offspring.calculate_fitness()
            }
            self.population.get_mut_population().append(&mut offsprings);
            self.population.sort_by_fitness();
            let mut next_generation: Vec<TSPSolutionBits> = vec![];
            for i in 0..self.mu {
                next_generation.insert(i, self.population.get_population()[i].clone());
            }
            self.population.set_population(next_generation);
            self.population.calculate_fitness();
            self.current_generation += 1;
            best_fitness = self.population.get_fittest().get_fitness();

            let next_lock = next.lock().unwrap();
            let mut data_lock = data.lock().unwrap();
            drop(next_lock);
            data_lock.bitstr_size = self.optimal_solution.len();
            if best_fitness != self.optimal_fitness {
                data_lock.done = false
            } else {
                data_lock.finished_runs[self.index] = true;
                let mut everyone_done = true;
                for i in 0..data_lock.finished_runs.len() {
                    if data_lock.finished_runs[i] == false {
                        everyone_done = false;
                        break;
                    }
                }
                if everyone_done {
                    data_lock.done = true;
                }
            }
            data_lock.optimal_fit = self.optimal_fitness;
            let mut solutions: Vec<Vec<u8>> = vec![];
            let mut fitnesses: Vec<usize> = vec![];
            for sol in self.population.get_population().into_iter() {
                solutions.insert(solutions.len(), sol.get_solution().to_bytes());
                fitnesses.insert(fitnesses.len(), sol.get_fitness());
            }
            data_lock.solutions.append(&mut solutions);
            data_lock.fitnesses.append(&mut fitnesses);
            data_lock.optimal_sol = self.optimal_solution.to_bytes();
            data_lock.generations[self.index] = self.current_generation;
            data_lock.time_spent = start_time.elapsed().as_millis() as usize;
            stop = data_lock.stop;
            drop(data_lock);
        }
    }
}

impl ComputationEABits {
    /// Creates a new ComputationEABits object based on parameters that will be sent from the frontend.
    pub fn new(
        mu: usize,
        lambda: usize,
        mutation_str: String,
        mut_prob: f64,
        ea_type_str: String,
        bitstr_size: usize,
        fitness_func_str: String,
    ) -> Self {
        let ea_type: EATypes;
        match ea_type_str.as_str() {
            "Plus" => {
                ea_type = EATypes::Plus;
            }
            _ => {
                ea_type = EATypes::Plus;
            }
        }
        let fitness_func: FitnessFunction =
            HelperFunctions::string_to_fitness_enum(fitness_func_str);
        let mutate_func: MutateFunction = HelperFunctions::string_to_mutate_enum(mutation_str);
        Self {
            current_generation: 0,
            mu,
            lambda,
            mutate_func: mutate_func.clone(),
            fitness_func: fitness_func.clone(),
            mut_prob,
            ea_type,
            population: PopulationTSPBits::new(mu, bitstr_size, fitness_func, mutate_func),
            optimal_fitness: bitstr_size,
            optimal_solution: BitVec::from_elem(bitstr_size, true),
            index: 0,
        }
    }
    pub fn set_index(&mut self, index: usize) {
        self.index = index;
    }
}

#[cfg(test)]
mod test {
    use super::*;

    #[test]
    fn test_new() {
        let ea = ComputationEABits::new(
            1,
            1,
            "EqualDistFlip".to_string(),
            0.5,
            "Plus".to_string(),
            8,
            "OneMax".to_string(),
        );
        assert_eq!(ea.current_generation, 0);
        assert_eq!(ea.mu, 1);
        assert_eq!(ea.lambda, 1);
        assert_eq!(ea.mutate_func, MutateFunction::EqualDistFlip);
        assert_eq!(ea.mut_prob, 0.5);
        assert_eq!(ea.ea_type, EATypes::Plus);
        assert_eq!(ea.population.get_population().len(), 1);
        assert_eq!(ea.fitness_func, FitnessFunction::OneMax);
        assert_eq!(ea.optimal_fitness, 8);
    }
}
