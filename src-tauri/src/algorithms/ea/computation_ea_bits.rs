use std::sync::{Arc, Mutex};

use bit_vec::BitVec;
use ts_rs::TS;

use crate::{
    computations::{BitComputation, BitsSetup, BitsSetupEnum},
    enumerators::{FitnessFunction, MutateFunction},
    frontend_data::{BitGenData, BitMultiData},
    helper_functions::HelperFunctions,
    problems::{
        tsp::bits::{population_tsp_bits::PopulationTSPBits, tsp_solution_bits::TSPSolutionBits},
        Population, TSPSolution,
    },
};

/// Used to initialize an EA bitstring Computation.
#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct EABitsSetup {
    /// Amount of individuals in each generation.
    pub mu: usize,
    /// Amount of offspring produced in each generation.
    pub lambda: usize,
    /// The amount of bits in the bitstring
    pub bitstr_size: usize,
    /// Which fitness method to use, e.g. OneMax or LeadingOnes
    pub fitness_func: String,
    /// Which mutation method to use
    pub mutation_func: String,
    /// If plus EA should be used. Alternative is comma EA
    pub is_plus_ea: bool,
    /// How many runs should be started in parallel
    pub amount_of_runs: usize,
}

impl BitsSetup for EABitsSetup {
    fn get_amount_of_runs(self) -> usize {
        self.amount_of_runs
    }

    fn get_setup_obj(self) -> BitsSetupEnum {
        BitsSetupEnum::EABitsSetup(self)
    }
}

/// Represents an object that computes EA with bitstrings
#[derive(Debug, PartialEq, Clone)]
pub struct ComputationEABits {
    current_generation: usize,
    mu: usize,
    lambda: usize,
    mutate_func: MutateFunction,
    mut_prob: f64,
    population: PopulationTSPBits,
    fitness_func: FitnessFunction,
    is_plus_ea: bool,
    optimal_fitness: usize,
    optimal_solution: BitVec,
    index: usize,
}

/// ComputationEABits derives from the Computation interface
impl BitComputation for ComputationEABits {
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
        self.population.calculate_fitness();
        let mut best_fitness = self.population.get_fittest().get_fitness();
        while best_fitness != self.optimal_fitness {
            // Check if the current run needs to be terminated now
            let stop_lock = stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }
            let mut offsprings: Vec<TSPSolutionBits> = vec![];
            for _ in 0..self.lambda {
                let mut offspring: TSPSolutionBits = self.population.select(1)[0].clone();
                offspring.mutate();
                offspring.calculate_fitness();
                offsprings.push(offspring);
            }
            // If not keeping the child, give the parent the next_pos of the child
            // Optimize to not check mutate function every time and to work with other than (1 + 1) EA?
            if self.mutate_func == MutateFunction::EqualDistFlipImproved {
                self.population.get_mut_population()[0].set_next_pos(offsprings[0].get_next_pos());
            }
            // is mu + lambda EA
            if self.is_plus_ea {
                self.population.get_mut_population().append(&mut offsprings);
            // is mu, lambda EA
            } else {
                self.population.set_population(offsprings);
            }
            self.population.sort_by_fitness();
            let mut next_generation: Vec<TSPSolutionBits> = vec![];
            for i in 0..self.mu {
                next_generation.insert(i, self.population.get_population()[i].clone());
            }
            self.population.set_population(next_generation);
            self.population.calculate_fitness();
            self.current_generation += 1;
            best_fitness = self.population.get_fittest().get_fitness();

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

            let solution = self.population.get_fittest().get_solution().to_bytes();
            let fitness = self.population.get_fittest().get_fitness();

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
                *bitstr_size_front_lock = self.population.get_fittest().get_solution().len();
                drop(bitstr_size_front_lock);
                sent_bitstr_size = true;
            }

            drop(next_lock);

            gen_data_lock.push(data);

            drop(gen_data_lock);
        }
    }
}

impl ComputationEABits {
    /// Creates a new ComputationEABits object based on parameters that will be sent from the frontend.
    pub fn new(setup: EABitsSetup) -> Self {
        let fitness_func: FitnessFunction =
            HelperFunctions::string_to_fitness_enum(setup.fitness_func);
        let mutate_func: MutateFunction =
            HelperFunctions::string_to_mutate_enum(setup.mutation_func);
        Self {
            current_generation: 0,
            mu: setup.mu,
            lambda: setup.lambda,
            mutate_func: mutate_func.clone(),
            fitness_func: fitness_func.clone(),
            mut_prob: 1. / setup.bitstr_size as f64,
            is_plus_ea: setup.is_plus_ea,
            population: PopulationTSPBits::new(
                setup.mu,
                setup.bitstr_size,
                fitness_func,
                mutate_func,
            ),
            optimal_fitness: setup.bitstr_size,
            optimal_solution: BitVec::from_elem(setup.bitstr_size, true),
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
        let setup = EABitsSetup {
            mu: 1,
            lambda: 1,
            bitstr_size: 8,
            fitness_func: "OneMax".to_string(),
            mutation_func: "EqualDistFlip".to_string(),
            is_plus_ea: true,
            amount_of_runs: 1,
        };

        let ea = ComputationEABits::new(setup);
        assert_eq!(ea.current_generation, 0);
        assert_eq!(ea.mu, 1);
        assert_eq!(ea.lambda, 1);
        assert_eq!(ea.mutate_func, MutateFunction::EqualDistFlip);
        assert_eq!(ea.mut_prob, 0.125);
        assert_eq!(ea.is_plus_ea, true);
        assert_eq!(ea.population.get_population().len(), 1);
        assert_eq!(ea.fitness_func, FitnessFunction::OneMax);
        assert_eq!(ea.optimal_fitness, 8);
    }
}
