use std::sync::{Arc, Mutex};

use bit_vec::BitVec;
use rand::Rng;
use ts_rs::TS;

use crate::{
    computations::{BitComputation, BitsSetup, BitsSetupEnum},
    enumerators::{FitnessFunction, MutateFunction},
    frontend_data::{BitGenData, BitMultiData},
    helper_functions::HelperFunctions,
    problems::{tsp::bits::tsp_solution_bits::TSPSolutionBits, TSPSolution},
};

#[derive(Debug, PartialEq, Clone)]
pub enum CoolingSchedule {
    Linear,
    Exponential,
}

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SABitsSetup {
    /// Integer for start temperature.
    pub start_temperature: usize,
    /// String corresponding to preset cooling schedules.
    pub cooling_schedule: String,
    /// The amount of bits in the bitstring
    pub bitstr_size: usize,
    /// Which fitness method to use, e.g. OneMax or LeadingOnes
    pub fitness_func: String,
    /// Which mutation method to use
    pub mutation_func: String,
    /// Probability of being mutated
    pub mutation_probability: f64,
    /// How many runs should be started in parallel
    pub amount_of_runs: usize,
}

impl BitsSetup for SABitsSetup {
    fn get_amount_of_runs(self) -> usize {
        self.amount_of_runs
    }

    fn get_setup_obj(self) -> BitsSetupEnum {
        BitsSetupEnum::SABitsSetup(self)
    }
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
    index: usize,
}

impl BitComputation for ComputationSABits {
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
        let euler: f64 = std::f64::consts::E;
        let mut temperature: f64 = self.start_temperature as f64;
        let mut solution: TSPSolutionBits = TSPSolutionBits::new(
            self.optimal_solution.len(),
            self.fitness_function.clone(),
            self.mutate_function.clone(),
        );
        let end_temperature: f64 = 10_f64.powi(-20);
        let mut current_generation: usize = 0;
        while solution.get_fitness() < self.optimal_fitness && temperature > end_temperature {
            // Check if the current run needs to be terminated now
            let stop_lock = stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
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
                // If not keeping the new solution, give the old solution the next_pos of the new one
                } else if self.mutate_function == MutateFunction::EqualDistFlipImproved {
                    solution.set_next_pos(new_solution.get_next_pos());
                }
            }
            current_generation += 1;
            temperature = self.cool(temperature);
            // Write data
            let mut multi_lock = multi.lock().unwrap();
            let mut done = true;
            if solution.get_fitness() < self.optimal_fitness && temperature > end_temperature {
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

            multi_lock.generations[self.index] = current_generation;
            multi_lock.done = done;
            multi_lock.time_spent = start_time.elapsed().as_millis() as usize;
            drop(multi_lock);

            let fitness = solution.get_fitness();
            let solution_front = solution.get_solution().to_bytes();

            let data: BitGenData = BitGenData {
                solution: solution_front,
                fitness,
                done,
                time_spent: start_time.elapsed().as_millis() as usize,
            };

            let next_lock = next.lock().unwrap();
            let mut gen_data_lock = gen_data.lock().unwrap();

            if !sent_bitstr_size {
                let mut bitstr_size_front_lock = bitstr_size_front.lock().unwrap();
                *bitstr_size_front_lock = solution.get_solution().len();
                drop(bitstr_size_front_lock);
                sent_bitstr_size = true;
            }

            drop(next_lock);

            gen_data_lock.push(data);

            drop(gen_data_lock);
        }
    }
}

impl ComputationSABits {
    /// Creates a new SAComputation object based on parameters that will be sent from the frontend.
    pub fn new(mut setup: SABitsSetup) -> Self {
        if setup.start_temperature == 0 {
            setup.start_temperature = setup.bitstr_size.pow(2);
        }
        Self {
            start_temperature: setup.start_temperature,
            cooling_schedule: HelperFunctions::string_to_cooling_enum(setup.cooling_schedule),
            mutate_function: HelperFunctions::string_to_mutate_enum(setup.mutation_func),
            mut_prob: if setup.mutation_probability == 0. {
                1. / setup.bitstr_size as f64
            } else {
                setup.mutation_probability
            },
            fitness_function: HelperFunctions::string_to_fitness_enum(setup.fitness_func),
            optimal_fitness: setup.bitstr_size,
            optimal_solution: BitVec::from_elem(setup.bitstr_size, true),
            alpha: 1. - (1. / setup.bitstr_size as f64),
            index: 0,
        }
    }

    pub fn cool(&self, temperature: f64) -> f64 {
        match self.cooling_schedule {
            CoolingSchedule::Linear => return temperature - 1.,
            CoolingSchedule::Exponential => return temperature * self.alpha,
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
        let setup = SABitsSetup {
            amount_of_runs: 1,
            bitstr_size: 8,
            cooling_schedule: "linear".to_string(),
            fitness_func: "OneMax".to_string(),
            mutation_func: "EqualDistFlip".to_string(),
            mutation_probability: 0.5,
            start_temperature: 500,
        };

        let sa = ComputationSABits::new(setup);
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
            index: 0,
        };
        let temperature_1: f64 = sa.cool(sa.start_temperature as f64);
        assert_eq!(temperature_1, 1999.);
    }
}
