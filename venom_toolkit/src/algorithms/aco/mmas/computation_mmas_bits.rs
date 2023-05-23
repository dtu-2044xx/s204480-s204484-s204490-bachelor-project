use std::sync::{Arc, Mutex};

use bit_vec::BitVec;
use tauri::Window;
use ts_rs::TS;

use crate::{
    algorithms::aco::Pheromones,
    communication::{BitGenData, BitState},
    computations::{BitComputation, BitsSetup, BitsSetupEnum},
    enumerators::{FitnessFunction, MMASTypes},
    helper_functions::string_to_fitness_enum,
    searchspace::{bits_solution::BitsSolution, Solution},
};

use super::pheromones_bits::PheromonesBits;

/// Used to initialize an MMAS bitstring Computation.
#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct MMASBitsSetup {
    /// The rate of pheromone evaporation
    pub evaporation: f64,
    /// The amount of bits in the bitstring
    pub bitstr_size: usize,
    /// Determines the type of MMAS to use. E.g. MMAS or MMAS*
    pub mmas_type_str: String,
    /// Which fitness method to use, e.g. OneMax or LeadingOnes
    pub fitness_func_str: String,
    /// How many runs should be started in parallel
    pub amount_of_runs: usize,
}

impl BitsSetup for MMASBitsSetup {
    fn get_amount_of_runs(self) -> usize {
        self.amount_of_runs
    }

    fn get_setup_obj(self) -> BitsSetupEnum {
        BitsSetupEnum::MMASBitsSetup(self)
    }
}

/// Represents an object that computes MMAS with bitstrings
#[derive(Debug, PartialEq, Clone)]
pub struct ComputationMMASBits {
    current_generation: usize,
    optimal_fitness: f64,
    optimal_solution: BitVec,
    pheromones: PheromonesBits,
    mmas_type: MMASTypes,
    solution: BitsSolution,
    fitness_func: FitnessFunction,
    bitstr_size: usize,
    index: usize,
}

impl ComputationMMASBits {
    pub fn new(setup: MMASBitsSetup) -> Self {
        let mmas_type: MMASTypes = match setup.mmas_type_str.as_str() {
            "NonStar" => MMASTypes::NonStar,
            "Star" => MMASTypes::Star,
            _ => panic!("Unkown MMAS type"),
        };

        let fitness_func: FitnessFunction = string_to_fitness_enum(setup.fitness_func_str);

        // Set all pheromones to 1/2
        let mut pheromones: PheromonesBits =
            PheromonesBits::new(setup.bitstr_size, setup.evaporation);

        // Construct first solution
        let mut probs: Vec<f64> = Vec::with_capacity(setup.bitstr_size);
        for i in 0..setup.bitstr_size {
            probs.push(
                (pheromones.lookup(i, true as usize))
                    / (pheromones.lookup(i, false as usize) + pheromones.lookup(i, true as usize)),
            )
        }
        let mut solution: BitsSolution = BitsSolution::new_probs(
            probs,
            fitness_func.clone(),
            crate::enumerators::MutateFunction::None,
        );
        solution.calculate_fitness();

        // Update pheromone w.r.t the solution
        pheromones.update(solution.get_solution().clone());

        Self {
            current_generation: 0,
            optimal_fitness: setup.bitstr_size as f64,
            optimal_solution: BitVec::from_elem(setup.bitstr_size, true),
            pheromones,
            mmas_type,
            solution,
            fitness_func,
            bitstr_size: setup.bitstr_size,
            index: 0,
        }
    }
    pub fn set_index(&mut self, index: usize) {
        self.index = index;
    }
}

impl BitComputation for ComputationMMASBits {
    fn run(&mut self, state: &BitState, window: &Arc<Mutex<Window>>) {
        let start_time = std::time::Instant::now();
        let mut sent_bitstr_size = false;
        let mut best_fitness: f64 = self.solution.get_fitness();
        while best_fitness != self.optimal_fitness {
            // Check if the current run needs to be terminated now
            let stop_lock = state.stop.lock().unwrap();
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
            let mut new_sol: BitsSolution = BitsSolution::new_probs(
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
            let mut multi_lock = state.multi.lock().unwrap();
            let mut done = true;
            if best_fitness != self.optimal_fitness {
                done = false
            } else {
                multi_lock.finished_runs[self.index] = true;
                for i in 0..multi_lock.finished_runs.len() {
                    if !multi_lock.finished_runs[i] {
                        done = false;
                        break;
                    }
                }
            }

            multi_lock.measurements[self.index] = self.current_generation as f64;
            multi_lock.done = done;
            multi_lock.time_spent = start_time.elapsed().as_millis() as usize;
            drop(multi_lock);

            let fitness = self.solution.get_fitness();
            let solution = self.solution.get_solution().to_bytes();
            let generation = self.current_generation;

            let data: BitGenData = BitGenData {
                solution,
                fitness,
                generation,
                done,
                time_spent: start_time.elapsed().as_millis() as usize,
            };

            let next_lock = state.next.lock().unwrap();
            let mut gen_data_lock = state.gen_data.lock().unwrap();

            if !sent_bitstr_size {
                let mut bitstr_size_front_lock = state.bitstr_size.lock().unwrap();
                *bitstr_size_front_lock = self.solution.get_solution().len();
                drop(bitstr_size_front_lock);
                sent_bitstr_size = true;
            }

            drop(next_lock);

            gen_data_lock.push(data);

            drop(gen_data_lock);
            // Tell frontend that the backend is done (used when computation page is turned off)
            if done {
                window
                    .lock()
                    .unwrap()
                    .emit("computationDone", "Backend is done")
                    .unwrap();
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new() {
        let setup = MMASBitsSetup {
            amount_of_runs: 1,
            bitstr_size: 4,
            evaporation: 0.5,
            fitness_func_str: "OneMax".to_string(),
            mmas_type_str: "Star".to_string(),
        };

        let aco: ComputationMMASBits = ComputationMMASBits::new(setup);
        assert_eq!(aco.current_generation, 0);
        assert_eq!(aco.optimal_fitness, 4.);
        assert!(aco.optimal_solution.eq_vec(&[true, true, true, true]));
        assert_eq!(aco.mmas_type, MMASTypes::Star);
        assert_eq!(aco.fitness_func, FitnessFunction::OneMax);
        assert_eq!(aco.bitstr_size, 4);
    }
}
