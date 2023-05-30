// File written by Gustav (s204490)
use super::pheromones_bits::PheromonesBits;
use crate::{
    algorithms::aco::Pheromones,
    communication::{BitGenData, BitState},
    computations::{BitComputation, BitsSetup},
    enumerators::{BitsSetupEnum, FitnessFunction, MMASTypes},
    helper_functions::string_to_fitness_enum,
    searchspace::{bits_solution::BitsSolution, Solution},
};
use serde::{Deserialize, Serialize};
use std::time::Instant;
use ts_rs::TS;

/// Used to initialize an MMAS bitstring Computation.
#[derive(Clone, Debug, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct MMASBitsSetup {
    /// The rate of pheromone evaporation
    pub evaporation: f64,
    /// The amount of bits in the bitstring
    pub bitstr_size: usize,
    /// Determines the type of MMAS to use. E.g. MMAS or MMAS*
    pub mmas_type_str: String,
    /// Which fitness function to use, e.g. OneMax or LeadingOnes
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
#[derive(Debug)]
pub struct ComputationMMASBits {
    /// The current generation number
    current_generation: usize,
    /// The optimal fitness value
    optimal_fitness: f64,
    /// The pheromone table
    pheromones: PheromonesBits,
    /// The type of MMAS used
    mmas_type: MMASTypes,
    /// The currently best solution
    solution: BitsSolution,
    /// The fitness function used
    fitness_func: FitnessFunction,
    /// The size of the bitstring
    bitstr_size: usize,
    /// The run's index, used for when multiple runs are executed in parallel
    index: usize,
    /// Used to keep track of when the computation object was created so CPU time can be calculated
    start_time: Instant,
}

impl ComputationMMASBits {
    /// Given a `MMASBitsSetup` object a `ComputationMMASBits` object is returned with the desired parameters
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
        let mut solution: BitsSolution = BitsSolution::new_probs(
            vec![0.5; setup.bitstr_size],
            fitness_func.clone(),
            crate::enumerators::MutateFunction::None,
        );
        solution.calculate_fitness();

        // Update pheromone table w.r.t the first solution
        pheromones.update(solution.get_solution().clone());

        Self {
            current_generation: 0,
            optimal_fitness: setup.bitstr_size as f64,
            pheromones,
            mmas_type,
            solution,
            fitness_func,
            bitstr_size: setup.bitstr_size,
            index: 0,
            start_time: Instant::now(),
        }
    }

    pub fn set_start_time(&mut self, start_time: Instant) {
        self.start_time = start_time;
    }

    pub fn set_index(&mut self, index: usize) {
        self.index = index;
    }
}

impl BitComputation for ComputationMMASBits {
    /// Runs the algorithm and stores results in the given `BitState` variable
    fn run(&mut self, state: &BitState) {
        // Save the bitstring size in the state variable
        let mut bitstr_size_front_lock = state.bitstr_size.lock().unwrap();
        *bitstr_size_front_lock = self.solution.get_solution().len();
        drop(bitstr_size_front_lock);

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

            // Compare fitness and save best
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

            // Write data in state variable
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
            multi_lock.time_spent = self.start_time.elapsed().as_millis() as usize;
            drop(multi_lock);

            let fitness = self.solution.get_fitness();
            let solution = self.solution.get_solution().to_bytes();
            let generation = self.current_generation;

            let data: BitGenData = BitGenData {
                solution,
                measurement: fitness,
                generation,
                done,
                time_spent: self.start_time.elapsed().as_millis() as usize,
            };

            // Acquire the lock in order to write to the state variable
            let next_lock = state.next.lock().unwrap();
            let mut gen_data_lock = state.gen_data.lock().unwrap();
            drop(next_lock);
            gen_data_lock.push_back(data);
            drop(gen_data_lock);
        }
    }
}

#[cfg(test)]
mod tests {
    use std::{
        collections::VecDeque,
        sync::{Arc, Mutex},
    };

    use crate::communication::BitMultiData;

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

        let mmas: ComputationMMASBits = ComputationMMASBits::new(setup);
        assert_eq!(mmas.current_generation, 0);
        assert_eq!(mmas.optimal_fitness, 4.);
        assert_eq!(mmas.mmas_type, MMASTypes::Star);
        assert_eq!(mmas.fitness_func, FitnessFunction::OneMax);
        assert_eq!(mmas.bitstr_size, 4);
    }

    #[test]
    fn test_run() {
        let setup = MMASBitsSetup {
            amount_of_runs: 1,
            bitstr_size: 24,
            evaporation: 0.5,
            fitness_func_str: "OneMax".to_string(),
            mmas_type_str: "Star".to_string(),
        };
        // Initialize the `BitMultiData` variable
        let perm_multi = BitMultiData {
            measurements: vec![0.; 1],
            begun_runs: vec![false; 1],
            finished_runs: vec![false; 1],
            done: false,
            time_spent: 0,
        };
        let bit_state = BitState {
            gen_data: Arc::new(Mutex::new(VecDeque::new())),
            next: Arc::new(Mutex::new(0)),
            stop: Arc::new(Mutex::new(false)),
            multi: Arc::new(Mutex::new(perm_multi)),
            bitstr_size: Arc::new(Mutex::new(0)),
        };
        let mut mmas = ComputationMMASBits::new(setup);
        mmas.run(&bit_state);
        let gen_data_lock = bit_state.gen_data.lock().unwrap();
        assert_eq!(gen_data_lock.back().unwrap().solution, vec![255, 255, 255]);
    }
}
