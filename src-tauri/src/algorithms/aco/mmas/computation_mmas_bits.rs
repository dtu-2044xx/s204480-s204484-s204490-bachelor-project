use std::sync::{Arc, Mutex};

use bit_vec::BitVec;
use ts_rs::TS;

use crate::{
    algorithms::aco::Pheromones,
    computations::BitComputation,
    enumerators::{FitnessFunction, MMASTypes},
    frontend_data::{BitGenData, BitMultiData},
    helper_functions::HelperFunctions,
    problems::{tsp::bits::tsp_solution_bits::TSPSolutionBits, TSPSolution},
};

use super::pheromones_bits::PheromonesBits;

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct MMASBitsSetup {
    pub evaporation: f64,
    pub bitstr_size: usize,
    pub mmas_type_str: String,
    pub fitness_func_str: String,
    pub amount_of_runs: usize,
}

/// Represents an object that computes MMAS with bitstrings
#[derive(Debug, PartialEq, Clone)]
pub struct ComputationMMASBits {
    current_generation: usize,
    optimal_fitness: usize,
    optimal_solution: BitVec,
    pheromones: PheromonesBits,
    mmas_type: MMASTypes,
    solution: TSPSolutionBits,
    fitness_func: FitnessFunction,
    bitstr_size: usize,
    index: usize,
}

impl ComputationMMASBits {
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
        let mut pheromones: PheromonesBits = PheromonesBits::new(bitstr_size, evaporation);

        // Construct first solution
        let mut probs: Vec<f64> = Vec::with_capacity(bitstr_size);
        for i in 0..bitstr_size {
            probs.push(
                (pheromones.lookup(i, true as usize))
                    / (pheromones.lookup(i, false as usize) + pheromones.lookup(i, true as usize)),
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
            index: 0,
        }
    }
    pub fn set_index(&mut self, index: usize) {
        self.index = index;
    }
}

impl BitComputation for ComputationMMASBits {
    fn run(
        &mut self,
        gen_data: &Arc<Mutex<Vec<BitGenData>>>,
        bitstr_size_front: &Arc<Mutex<usize>>,
        next: &Arc<Mutex<u8>>,
        stop: &Arc<Mutex<bool>>,
        multi: &Arc<Mutex<BitMultiData>>,
    ) {
        let start_time = std::time::Instant::now();
        let mut sent_bitstr_size = false;
        let mut best_fitness: usize = self.solution.get_fitness();
        while best_fitness != self.optimal_fitness {
            // Check if the current run needs to be terminated now
            let stop_lock = stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }
            // Construct new solution
            let mut probs: Vec<f64> = Vec::with_capacity(self.bitstr_size);
            for i in 0..self.bitstr_size {
                probs.push(
                    (self.pheromones.lookup(i, true as usize))
                        / (self.pheromones.lookup(i, false as usize)
                            + self.pheromones.lookup(i, true as usize)),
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
            self.current_generation += 1;
            best_fitness = self.solution.get_fitness();

            // Update pheromones w.r.t. best solution
            self.pheromones.update(self.solution.get_solution().clone());

            // Write data
            let mut multi_lock = multi.lock().unwrap();
            let mut done = true;
            if best_fitness != self.optimal_fitness {
                done = false
            } else {
                multi_lock.finished_runs[self.index] = true;
                let mut everyone_done = true;
                for i in 0..multi_lock.finished_runs.len() {
                    if multi_lock.finished_runs[i] == false {
                        everyone_done = false;
                        break;
                    }
                }
                if everyone_done {
                    done = true;
                }
            }

            multi_lock.generations[self.index] = self.current_generation;
            multi_lock.done = done;
            multi_lock.time_spent = start_time.elapsed().as_millis() as usize;
            drop(multi_lock);

            let fitness = self.solution.get_fitness();
            let solution = self.solution.get_solution().to_bytes();

            let data: BitGenData = BitGenData {
                solution,
                fitness,
                done,
                time_spent: start_time.elapsed().as_millis() as usize,
            };

            let next_lock = next.lock().unwrap();
            let mut gen_data_lock = gen_data.lock().unwrap();

            if !sent_bitstr_size {
                let mut bitstr_size_front_lock = bitstr_size_front.lock().unwrap();
                *bitstr_size_front_lock = self.solution.get_solution().len();
                drop(bitstr_size_front_lock);
                sent_bitstr_size = true;
            }

            drop(next_lock);

            gen_data_lock.push(data);

            drop(gen_data_lock);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new() {
        let aco: ComputationMMASBits =
            ComputationMMASBits::new(0.5, 4, "Star".to_string(), "OneMax".to_string());
        assert_eq!(aco.current_generation, 0);
        assert_eq!(aco.optimal_fitness, 4);
        assert!(aco.optimal_solution.eq_vec(&[true, true, true, true]));
        assert_eq!(aco.mmas_type, MMASTypes::Star);
        assert_eq!(aco.fitness_func, FitnessFunction::OneMax);
        assert_eq!(aco.bitstr_size, 4);
    }
}
