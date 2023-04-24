use std::sync::{Arc, Mutex};

use bit_vec::BitVec;

use crate::{
    ea::computation_ea_bits::EABitData,
    enumerators::{FitnessFunction, MMASTypes},
    helper_functions::HelperFunctions,
    problems::tsp::bitstring::tsp_solution_bits::TSPSolutionBits,
    traits::{Computation, TSPSolution},
};

use super::pheromones::Pheromones;

/// Represents an object that computes ACO with bitstrings
#[derive(Debug, PartialEq, Clone)]
pub struct ComputationACOBits {
    current_generation: usize,
    optimal_fitness: usize,
    optimal_solution: BitVec,
    pheromones: Pheromones,
    mmas_type: MMASTypes,
    solution: TSPSolutionBits,
    fitness_func: FitnessFunction,
    bitstr_size: usize,
}

impl ComputationACOBits {
    pub fn new(
        evaporation: f64,
        bitstr_size: usize,
        mmas_type_str: String,
        fitness_func_str: String,
    ) -> Self {
        let mmas_type: MMASTypes;
        match mmas_type_str.as_str() {
            "NonStar" => {
                mmas_type = MMASTypes::NonStar;
            }
            "Star" => {
                mmas_type = MMASTypes::Star;
            }
            _ => {
                mmas_type = MMASTypes::Star;
            }
        }

        let fitness_func: FitnessFunction =
            HelperFunctions::string_to_fitness_enum(fitness_func_str);

        // Set all pheromones to 1/2
        let mut pheromones: Pheromones = Pheromones::new(bitstr_size, evaporation);

        // Construct first solution
        let mut probs: Vec<f64> = Vec::with_capacity(bitstr_size);
        for i in 0..bitstr_size {
            probs.push(
                (pheromones.lookup(i, true))
                    / (pheromones.lookup(i, false) + pheromones.lookup(i, true)),
            )
        }
        let mut solution: TSPSolutionBits = TSPSolutionBits::new_probs(
            probs,
            fitness_func.clone(),
            crate::enumerators::MutateFunction::None,
        );
        solution.calculate_fitness();

        // Update pheromone w.r.t the solution
        pheromones.update(solution.get_solution().clone());

        Self {
            current_generation: 0,
            optimal_fitness: bitstr_size,
            optimal_solution: BitVec::from_elem(bitstr_size, true),
            pheromones,
            mmas_type,
            solution,
            fitness_func,
            bitstr_size,
        }
    }
}

impl Computation<EABitData> for ComputationACOBits {
    fn run(&mut self, data: &Arc<Mutex<EABitData>>, next: &Arc<Mutex<u8>>) {
        let start_time = std::time::Instant::now();
        let mut best_fitness: usize = self.solution.get_fitness();
        let mut stop = false;
        while best_fitness != self.optimal_fitness {
            if stop {
                break;
            }
            // Construct new solution
            let mut probs: Vec<f64> = Vec::with_capacity(self.bitstr_size);
            for i in 0..self.bitstr_size {
                probs.push(
                    (self.pheromones.lookup(i, true))
                        / (self.pheromones.lookup(i, false) + self.pheromones.lookup(i, true)),
                )
            }
            let mut new_sol: TSPSolutionBits = TSPSolutionBits::new_probs(
                probs,
                self.fitness_func.clone(),
                crate::enumerators::MutateFunction::None,
            );
            new_sol.calculate_fitness();

            // compare fitness and save best
            match self.mmas_type {
                MMASTypes::NonStar => {
                    if new_sol.get_fitness() >= self.solution.get_fitness() {
                        self.solution = new_sol;
                    }
                }
                MMASTypes::Star => {
                    if new_sol.get_fitness() > self.solution.get_fitness() {
                        self.solution = new_sol;
                    }
                }
            }
            best_fitness = self.solution.get_fitness();

            // Update pheromones w.r.t. best solution
            self.pheromones.update(self.solution.get_solution().clone());

            // Write data
            let next_lock = next.lock().unwrap();
            let mut data_lock = data.lock().unwrap();
            drop(next_lock);
            data_lock.bitstr_size = self.optimal_solution.len();
            if best_fitness != self.optimal_fitness {
                data_lock.done = false;
            } else {
                data_lock.done = true;
            }
            data_lock.optimal_fit = self.optimal_fitness;
            let index: usize = data_lock.solutions.len();
            data_lock
                .solutions
                .insert(index, self.solution.get_solution().to_bytes());
            data_lock
                .fitnesses
                .insert(index, self.solution.get_fitness());
            data_lock.optimal_sol = self.optimal_solution.to_bytes();
            data_lock.time_spent = start_time.elapsed().as_millis() as usize;
            stop = data_lock.stop;
            drop(data_lock);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new() {
        let aco: ComputationACOBits =
            ComputationACOBits::new(0.5, 4, "Star".to_string(), "OneMax".to_string());
        assert_eq!(aco.current_generation, 0);
        assert_eq!(aco.optimal_fitness, 4);
        assert!(aco.optimal_solution.eq_vec(&[true, true, true, true]));
        assert_eq!(aco.mmas_type, MMASTypes::Star);
        assert_eq!(aco.fitness_func, FitnessFunction::OneMax);
        assert_eq!(aco.bitstr_size, 4);
    }
}
