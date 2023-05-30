// File written by Gustav (s204490)
use super::{bits_population::BitsPopulation, Population};
use crate::{
    algorithms::end_conditions::EndConditions,
    communication::{BitGenData, BitState},
    computations::{BitComputation, BitsSetup},
    enumerators::{BitsSetupEnum, CrossOverFunction, FitnessFunction, MutateFunction},
    helper_functions::{string_to_crossover_enum, string_to_fitness_enum, string_to_mutate_enum},
    problems::{ks_instance::KSInstance, Instance, ProblemInstances},
    searchspace::{bits_solution::BitsSolution, Solution},
};
use bit_vec::BitVec;
use rand::{thread_rng, Rng};
use serde::{Deserialize, Serialize};
use std::time::Instant;
use ts_rs::TS;

/// Represents an object that computes EA with bitstrings
#[derive(Clone, Debug, Serialize, Deserialize, TS)]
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
    /// Probability of each bit being mutated
    pub mutation_probability: f64,
    /// Which crossover function to use
    pub crossover_func: String,
    /// If plus EA should be used. Alternative is comma EA
    pub is_plus_ea: bool,
    /// How many runs should be started in parallel
    pub amount_of_runs: usize,
    /// The type of problem to be solved, if its not a benchmark run
    pub problem_type: String,
    /// Path to the problem file, if its not a benchmark run
    pub path: String,
    /// Used as an end condition: When this generation is reached, the algorithm stops
    pub gen_count: usize,
    /// Used as an end condition: When this amount of time has elapsed, the algorithm stops
    pub time_limit: usize,
    /// Used as an end condition: When this fitness value is reached, the algorithm stops
    pub fitness_limit: f64,
    /// Used as an end condition: amount of consecutive generations without a fitness improvement that is allowed.
    pub change_limit: usize,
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
#[derive(Debug)]
pub struct ComputationEABits {
    /// The current generation number
    current_generation: usize,
    /// The mu value (population size) used for the run
    mu: usize,
    /// The lambda value (amount of offspring) used for the run
    lambda: usize,
    /// The population used for the run
    population: BitsPopulation,
    /// The crossover function used for the run
    crossover_func: CrossOverFunction,
    /// Indicates if (mu + lambda) or (mu, lambda) should be used
    is_plus_ea: bool,
    /// The optimal fitness of the run
    optimal_fitness: f64,
    /// The run's index, used for when multiple runs are executed in parallel
    index: usize,
    /// The problem the algoritm needs to solve
    problem_instance: ProblemInstances,
    /// The run's end conditions
    end_conditions: Option<EndConditions>,
    /// Used to keep track of when the computation object was created so CPU time can be calculated
    start_time: Instant,
}

impl BitComputation for ComputationEABits {
    /// Runs the algorithm and stores results in the given `BitState` variable
    fn run(&mut self, state: &BitState) {
        // Optionally save some immutable data to the state variable
        match self.problem_instance {
            ProblemInstances::Benchmark => {
                // Save the bitstring size in the state variable
                let mut bitstr_size_front_lock = state.bitstr_size.lock().unwrap();
                *bitstr_size_front_lock = self.population.get_fittest().get_solution().len();
                drop(bitstr_size_front_lock);
            }
            ProblemInstances::KS(_) => {}
            ProblemInstances::TSP(_) => {
                panic!("TSP is not supported in the bitstring searchspace")
            }
        }
        let mut best_fitness: f64 = self.population.get_fittest().get_fitness();
        let mut last_measurement_change = self.current_generation;

        // A benchmark run ends when the optimal fitness value has been reached. Other problems might use specific end conditions
        let mut end_condition_not_reached = if self.end_conditions.is_some() {
            !self.end_conditions.clone().unwrap().end_condition_reached(
                self.current_generation,
                best_fitness,
                last_measurement_change,
            )
        } else {
            best_fitness != self.optimal_fitness
        };

        while end_condition_not_reached {
            // Check if the current run needs to be terminated now
            let stop_lock = state.stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }

            // Create offsprings, which are all subjected to crossover and mutation
            let mut offsprings: Vec<BitsSolution> = vec![];
            for _ in 0..self.lambda {
                let parents = self.population.select(2);
                let mut offspring = ComputationEABits::crossover(&self.crossover_func, parents);
                offspring.mutate();
                offsprings.push(offspring);
            }

            // is mu + lambda EA
            if self.is_plus_ea {
                self.population.get_mut_population().append(&mut offsprings);
            // is mu, lambda EA
            } else {
                self.population.set_population(offsprings);
            }
            self.population.sort_by_fitness();

            // The next generation contains the mu fittest solutions
            let mut next_generation_population: Vec<BitsSolution> = vec![];
            for i in 0..self.mu {
                next_generation_population.push(self.population.get_population()[i].clone());
            }
            self.population.set_population(next_generation_population);
            self.population
                .set_fittest(self.population.get_population()[0].clone());
            self.current_generation += 1;
            if best_fitness < self.population.get_fittest().get_fitness() {
                last_measurement_change = self.current_generation;
            }
            best_fitness = self.population.get_fittest().get_fitness();

            // Write data in state variable
            let mut multi_lock = state.multi.lock().unwrap();
            let mut done = true;

            end_condition_not_reached = if self.end_conditions.is_some() {
                !self.end_conditions.clone().unwrap().end_condition_reached(
                    self.current_generation,
                    best_fitness,
                    last_measurement_change,
                )
            } else {
                best_fitness != self.optimal_fitness
            };

            if end_condition_not_reached {
                done = false
            } else {
                // If done with this permutation run, check if it's the only remaining one
                multi_lock.finished_runs[self.index] = true;
                for i in 0..multi_lock.finished_runs.len() {
                    if !multi_lock.finished_runs[i] {
                        done = false;
                        break;
                    }
                }
            }

            let fitness = self.population.get_fittest().get_fitness();
            match self.problem_instance {
                ProblemInstances::Benchmark => {
                    multi_lock.measurements[self.index] = self.current_generation as f64;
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

            let data: BitGenData = BitGenData {
                solution: self.population.get_fittest().get_solution().to_bytes(),
                measurement: fitness,
                generation: self.current_generation,
                done,
                time_spent: self.start_time.elapsed().as_millis() as usize,
            };

            let next_lock = state.next.lock().unwrap();
            let mut gen_data_lock = state.gen_data.lock().unwrap();

            drop(next_lock);

            gen_data_lock.push_back(data);

            drop(gen_data_lock);
        }
    }
}

impl ComputationEABits {
    /// Given a `EABitsSetup` object a `ComputationEABits` object is returned with the desired parameters
    pub fn new(setup: EABitsSetup) -> Self {
        let mutate_func: MutateFunction = string_to_mutate_enum(setup.mutation_func);
        let population: BitsPopulation;
        let problem_instance: ProblemInstances;
        let mut mutation_probability: f64 = setup.mutation_probability;
        let mut end_conditions = None;

        match setup.problem_type.as_str() {
            "benchmark" => {
                problem_instance = ProblemInstances::Benchmark;
                if mutation_probability == 0. {
                    mutation_probability = 1. / setup.bitstr_size as f64;
                }
                population = BitsPopulation::new(
                    setup.mu,
                    setup.bitstr_size,
                    string_to_fitness_enum(setup.fitness_func),
                    mutate_func,
                    mutation_probability,
                    problem_instance.clone(),
                );
            }
            "ks" => {
                let ks_instance = KSInstance::parse(&setup.path);
                if mutation_probability == 0. {
                    mutation_probability = 1. / ks_instance.get_item_amount() as f64;
                }
                problem_instance = ProblemInstances::KS(ks_instance.clone());
                population = BitsPopulation::new(
                    setup.mu,
                    ks_instance.get_item_amount(),
                    FitnessFunction::KS,
                    mutate_func,
                    mutation_probability,
                    problem_instance.clone(),
                );
                let mut bit_vec: BitVec = BitVec::from_elem(4, false);
                if setup.gen_count != 0 {
                    bit_vec.set(0, true);
                }
                if setup.time_limit != 0 {
                    bit_vec.set(1, true);
                }
                if setup.fitness_limit != 0. {
                    bit_vec.set(2, true);
                }
                if setup.change_limit != 0 {
                    bit_vec.set(3, true);
                }
                end_conditions = Some(EndConditions::new(
                    bit_vec,
                    setup.gen_count,
                    setup.time_limit,
                    setup.fitness_limit,
                    setup.change_limit,
                    false,
                ));
            }
            _ => panic!("Unknown problem for the bitstring searchspace"),
        }

        Self {
            current_generation: 0,
            mu: setup.mu,
            lambda: setup.lambda,
            population,
            is_plus_ea: setup.is_plus_ea,
            optimal_fitness: setup.bitstr_size as f64,
            index: 0,
            problem_instance,
            end_conditions,
            crossover_func: string_to_crossover_enum(setup.crossover_func),
            start_time: Instant::now(),
        }
    }

    pub fn set_start_time(&mut self, start_time: Instant) {
        self.start_time = start_time;
    }

    pub fn set_index(&mut self, index: usize) {
        self.index = index;
    }

    /// Performs the crossover operation and returns the newly made solution
    ///
    /// If `CrossOverFunction::None` is chosen then the first solution in the `parents` vector is returned
    /// # Arguments
    /// * `crossover_func` - the crossover function to use
    /// * `parents` - the parents to the new solution
    pub fn crossover(
        crossover_func: &CrossOverFunction,
        parents: Vec<BitsSolution>,
    ) -> BitsSolution {
        let mut offspring: BitsSolution = parents[0].clone();
        match crossover_func {
            CrossOverFunction::OnePoint => {
                let point = thread_rng().gen_range(0..offspring.get_solution().len());

                // Copy from parent 1 up and including the point index
                for i in 0..=point {
                    offspring
                        .get_mut_solution()
                        .set(i, parents[0].get_solution()[i]);
                }
                // Copy from parent 2 from the point and until no more bits are available
                for i in point + 1..offspring.get_solution().len() {
                    offspring
                        .get_mut_solution()
                        .set(i, parents[1].get_solution()[i]);
                }
                offspring
            }
            CrossOverFunction::Order => {
                panic!("The ordered crossover method is not supported in the bitstring searchspace")
            }
            CrossOverFunction::None => parents[0].clone(),
        }
    }
}

#[cfg(test)]
mod test {
    use std::{
        collections::VecDeque,
        sync::{Arc, Mutex},
    };

    use crate::communication::BitMultiData;

    use super::*;

    #[test]
    fn test_new() {
        let setup = EABitsSetup {
            mu: 1,
            lambda: 1,
            bitstr_size: 8,
            fitness_func: "OneMax".to_string(),
            mutation_func: "EqualDistFlip".to_string(),
            mutation_probability: 0.125,
            path: "".to_string(),
            problem_type: "benchmark".to_string(),
            change_limit: 0,
            fitness_limit: 0.,
            gen_count: 0,
            time_limit: 0,
            is_plus_ea: true,
            amount_of_runs: 1,
            crossover_func: "none".to_string(),
        };

        let ea = ComputationEABits::new(setup);
        assert_eq!(ea.current_generation, 0);
        assert_eq!(ea.mu, 1);
        assert_eq!(ea.lambda, 1);
        assert!(ea.is_plus_ea);
        assert_eq!(ea.population.get_population().len(), 1);
        assert_eq!(ea.optimal_fitness, 8.);
    }

    #[test]
    fn test_run() {
        let setup = EABitsSetup {
            change_limit: 0,
            is_plus_ea: true,
            fitness_limit: 0.,
            gen_count: 10,
            lambda: 1,
            mu: 1,
            time_limit: 0,
            amount_of_runs: 1,
            problem_type: "benchmark".to_string(),
            bitstr_size: 24,
            crossover_func: "none".to_string(),
            fitness_func: "OneMax".to_string(),
            mutation_func: "EqualDistFlipImproved".to_string(),
            mutation_probability: 0.,
            path: "".to_string(),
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
        let mut ea = ComputationEABits::new(setup);
        ea.run(&bit_state);
        let gen_data_lock = bit_state.gen_data.lock().unwrap();
        assert_eq!(gen_data_lock.back().unwrap().solution, vec![255, 255, 255]);
    }
}
