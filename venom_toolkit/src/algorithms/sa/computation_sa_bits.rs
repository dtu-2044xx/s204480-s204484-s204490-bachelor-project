// File written by Peter (s204484)
use crate::{
    communication::{BitGenData, BitState},
    computations::{BitComputation, BitsSetup},
    enumerators::{BitsSetupEnum, CoolingSchedule, FitnessFunction, MutateFunction},
    helper_functions::{string_to_cooling_enum, string_to_fitness_enum, string_to_mutate_enum},
    problems::{ks_instance::KSInstance, ProblemInstances},
    searchspace::{bits_solution::BitsSolution, Solution},
};
use bit_vec::BitVec;
use rand::Rng;
use serde::{Deserialize, Serialize};
use std::f64::consts::E;
use std::time::Instant;
use ts_rs::TS;

/// Used to initialize an SA bitstring Computation.
#[derive(Clone, Debug, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SABitsSetup {
    /// Float for start temperature.
    pub start_temperature: f64,
    /// String corresponding to preset cooling schedules.
    pub cooling_schedule: String,
    /// The amount of bits in the bitstring
    pub bitstr_size: usize,
    /// Which fitness method to use, e.g. OneMax or LeadingOnes
    pub fitness_func: String,
    /// Which mutation method to use
    pub mutation_func: String,
    /// Probability of each bit being mutated
    pub mutation_probability: f64,
    /// How many runs should be started in parallel
    pub amount_of_runs: usize,
    /// The type of problem to be solved, if its not a benchmark run
    pub problem_type: String,
    /// Path to the problem file, if its not a benchmark run
    pub path: String,
}

impl BitsSetup for SABitsSetup {
    fn get_amount_of_runs(self) -> usize {
        self.amount_of_runs
    }

    fn get_setup_obj(self) -> BitsSetupEnum {
        BitsSetupEnum::SABitsSetup(self)
    }
}

/// Represents an object that computes SA with bitstrings
#[derive(Debug)]
pub struct ComputationSABits {
    /// The temperature's initial value
    start_temperature: f64,
    /// The cooling schedule that should be used
    cooling_schedule: CoolingSchedule,
    /// The fitness function that should be used
    fitness_function: FitnessFunction,
    /// The mutation function that should be used
    mutate_function: MutateFunction,
    /// The mutation probability that should be used
    mutation_probability: f64,
    /// The optimal fitness value
    optimal_fitness: f64,
    /// The optimal solution
    optimal_solution: BitVec,
    /// A value between 0 and 1 used by the exponential cooling schedule. It is stored here in order to avoid recomputation
    alpha: f64,
    /// The run's index, used for when multiple runs are executed in parallel
    index: usize,
    /// The problem the algoritm needs to solve
    problem_instance: ProblemInstances,
    /// Used to keep track of when the computation object was created so CPU time can be calculated
    start_time: Instant,
}

impl BitComputation for ComputationSABits {
    /// Runs the algorithm and stores results in the given `BitState` variable
    fn run(&mut self, state: &BitState) {
        let mut temperature: f64 = self.start_temperature;
        let mut solution: BitsSolution;
        let end_temperature: f64 = 10_f64.powi(-20);
        let mut current_generation: usize = 0;
        let mut end_condition_not_reached: bool;
        // Create first solution
        match self.problem_instance.clone() {
            ProblemInstances::Benchmark => {
                solution = BitsSolution::new(
                    self.optimal_solution.len(),
                    self.fitness_function.clone(),
                    self.mutate_function.clone(),
                    self.mutation_probability,
                    self.problem_instance.clone(),
                );
                end_condition_not_reached = solution.get_fitness() < self.optimal_fitness;
            }
            ProblemInstances::KS(ks_instance) => {
                solution = BitsSolution::new(
                    ks_instance.get_item_amount(),
                    FitnessFunction::KS,
                    self.mutate_function.clone(),
                    self.mutation_probability,
                    self.problem_instance.clone(),
                );
                end_condition_not_reached = temperature > end_temperature;
            }
            ProblemInstances::TSP(_) => panic!("TSP is not supported in the bitstring searchspace"),
        }

        // Optionally save some immutable data to the state variable
        match self.problem_instance {
            ProblemInstances::Benchmark => {
                // Save the bitstring size in the state variable
                let mut bitstr_size_front_lock = state.bitstr_size.lock().unwrap();
                *bitstr_size_front_lock = solution.get_solution().len();
                drop(bitstr_size_front_lock);
            }
            ProblemInstances::KS(_) => {}
            ProblemInstances::TSP(_) => {
                panic!("TSP is not supported in the bitstring searchspace")
            }
        }

        while end_condition_not_reached {
            // Check if the current run needs to be terminated now
            let stop_lock = state.stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }

            // Create new solution
            let mut new_solution: BitsSolution = solution.clone();
            new_solution.mutate();

            // Determine if new solution should be kept for next generation
            if new_solution.get_fitness() >= solution.get_fitness() {
                solution = new_solution;
            } else {
                // If the new solution is not better, determine if it should still be used based on temperature
                let diff: f64 = solution.get_fitness() - new_solution.get_fitness();
                let p: f64 = E.powf(-diff / temperature);
                let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
                if r <= p {
                    solution = new_solution;
                }
            }
            current_generation += 1;
            temperature = self.cool(temperature);

            // Write data in state variable
            let mut multi_lock = state.multi.lock().unwrap();
            let mut done = true;

            match self.problem_instance.clone() {
                ProblemInstances::Benchmark => {
                    end_condition_not_reached = solution.get_fitness() < self.optimal_fitness;
                }
                ProblemInstances::KS(_) => {
                    end_condition_not_reached = temperature > end_temperature
                }
                ProblemInstances::TSP(_) => {
                    panic!("TSP is not supported in the bitstring searchspace")
                }
            }

            if end_condition_not_reached {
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

            let fitness: f64 = solution.get_fitness();
            match self.problem_instance {
                ProblemInstances::Benchmark => {
                    multi_lock.measurements[self.index] = current_generation as f64;
                }
                ProblemInstances::KS(_) => {
                    multi_lock.measurements[self.index] = fitness;
                }
                ProblemInstances::TSP(_) => {
                    panic!("TSP is not supported in the bitstring searchspace")
                }
            }
            multi_lock.done = done;
            multi_lock.time_spent = self.start_time.elapsed().as_millis() as usize;
            drop(multi_lock);

            let solution_as_bytes = solution.get_solution().to_bytes();

            let data: BitGenData = BitGenData {
                solution: solution_as_bytes,
                measurement: fitness,
                generation: current_generation,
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

impl ComputationSABits {
    /// Given a `SABitsSetup` object a `ComputationSABits` object is returned with the desired parameters
    pub fn new(mut setup: SABitsSetup) -> Self {
        let fitness_func: FitnessFunction;
        let problem_instance: ProblemInstances;
        let mut mutation_probability: f64 = setup.mutation_probability;
        let alpha: f64;

        match setup.problem_type.as_str() {
            "benchmark" => {
                problem_instance = ProblemInstances::Benchmark;
                fitness_func = string_to_fitness_enum(setup.fitness_func);
                if setup.mutation_probability == 0. {
                    mutation_probability = 1. / setup.bitstr_size as f64;
                }
                if setup.start_temperature == 0. {
                    setup.start_temperature = setup.bitstr_size.pow(2) as f64;
                }
                alpha = 1. - (1. / setup.bitstr_size as f64);
            }
            "ks" => {
                let ks_instance = KSInstance::parse(&setup.path);
                if mutation_probability == 0. {
                    mutation_probability = 1. / ks_instance.get_item_amount() as f64;
                }
                problem_instance = ProblemInstances::KS(ks_instance.clone());
                fitness_func = FitnessFunction::KS;
                if setup.start_temperature == 0. {
                    setup.start_temperature = ks_instance.get_item_amount().pow(2) as f64;
                }
                alpha = 1. - (1. / ks_instance.get_item_amount() as f64);
            }
            _ => panic!("Unknown problem for the bitstring searchspace"),
        }

        Self {
            start_temperature: setup.start_temperature,
            cooling_schedule: string_to_cooling_enum(setup.cooling_schedule),
            mutate_function: string_to_mutate_enum(setup.mutation_func),
            mutation_probability,
            fitness_function: fitness_func,
            optimal_fitness: setup.bitstr_size as f64,
            optimal_solution: BitVec::from_elem(setup.bitstr_size, true),
            alpha,
            index: 0,
            problem_instance,
            start_time: Instant::now(),
        }
    }

    pub fn set_start_time(&mut self, start_time: Instant) {
        self.start_time = start_time;
    }

    /// Decreases the temperature based on the chosen cooling schedule
    fn cool(&self, temperature: f64) -> f64 {
        match self.cooling_schedule {
            CoolingSchedule::Linear => {
                if temperature < 1. {
                    return 0.;
                }
                temperature - 1.
            }
            CoolingSchedule::Exponential => temperature * self.alpha,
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
            start_temperature: 500.,
            path: "".to_string(),
            problem_type: "benchmark".to_string(),
        };

        let sa = ComputationSABits::new(setup);
        assert_eq!(sa.start_temperature, 500.);
        assert_eq!(sa.cooling_schedule, CoolingSchedule::Linear);
        assert_eq!(sa.mutate_function, MutateFunction::EqualDistFlip);
        assert_eq!(sa.mutation_probability, 0.5);
        assert_eq!(sa.fitness_function, FitnessFunction::OneMax);
        assert_eq!(sa.optimal_fitness, 8.);
        assert_eq!(sa.optimal_solution, BitVec::from_elem(8, true));
    }

    #[test]
    fn test_cool() {
        let sa: ComputationSABits = ComputationSABits {
            start_temperature: 2000.,
            cooling_schedule: CoolingSchedule::Linear,
            mutate_function: MutateFunction::EqualDistFlip,
            mutation_probability: 0.0,
            fitness_function: FitnessFunction::LeadingOnes,
            optimal_fitness: 8.,
            optimal_solution: BitVec::from_elem(8, true),
            alpha: 0.,
            index: 0,
            problem_instance: ProblemInstances::Benchmark,
            start_time: Instant::now(),
        };
        let temperature_1: f64 = sa.cool(sa.start_temperature);
        assert_eq!(temperature_1, 1999.);
    }
}
