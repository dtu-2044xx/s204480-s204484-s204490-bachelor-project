use std::time::Instant;

use bit_vec::BitVec;
use rand::{thread_rng, Rng};
use ts_rs::TS;

use crate::{
    algorithms::end_conditions::EndConditions,
    communication::{BitGenData, BitState},
    computations::{BitComputation, BitsSetup},
    enumerators::{BitsSetupEnum, CrossOverFunction, FitnessFunction, MutateFunction},
    helper_functions::{string_to_crossover_enum, string_to_fitness_enum, string_to_mutate_enum},
    problems::{ks_instance::KSInstance, ProblemInstances},
    searchspace::{bits_solution::BitsSolution, Solution},
};

use super::{bits_population::BitsPopulation, Population};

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
    /// Which crossover method to use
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
#[derive(Debug, PartialEq, Clone)]
pub struct ComputationEABits {
    current_generation: usize,
    mu: usize,
    lambda: usize,
    mutate_func: MutateFunction,
    mutation_probability: f64,
    population: BitsPopulation,
    fitness_func: FitnessFunction,
    crossover_func: CrossOverFunction,
    is_plus_ea: bool,
    optimal_fitness: f64,
    optimal_solution: BitVec,
    index: usize,
    problem_instance: ProblemInstances,
    end_conditions: Option<EndConditions>,
    /// Used to keep track of when the computation object was created so CPU time can be calculated
    pub start_time: Instant,
}

/// ComputationEABits derives from the Computation interface
impl BitComputation for ComputationEABits {
    fn run(&mut self, state: &BitState) {
        let mut sent_immutable_data = false;
        self.population.calculate_fitness();
        let mut best_fitness: f64 = self.population.get_fittest().get_fitness();
        let mut last_generation_change = self.current_generation;

        let mut end = if self.end_conditions.is_some() {
            !self.end_conditions.clone().unwrap().end_condition_reached(
                self.current_generation,
                best_fitness,
                last_generation_change,
            )
        } else {
            best_fitness != self.optimal_fitness
        };

        while end {
            // Check if the current run needs to be terminated now
            let stop_lock = state.stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }
            let mut offsprings: Vec<BitsSolution> = vec![];
            for _ in 0..self.lambda {
                let mut offspring: BitsSolution = self.population.select(1)[0].clone();
                let parents = self.population.select(2);
                ComputationEABits::crossover(&self.crossover_func, &mut offspring, parents);
                offspring.mutate();
                offspring.calculate_fitness();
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
            let mut next_generation: Vec<BitsSolution> = vec![];
            for i in 0..self.mu {
                next_generation.insert(i, self.population.get_population()[i].clone());
            }
            self.population.set_population(next_generation);
            self.population.calculate_fitness();
            self.current_generation += 1;

            if best_fitness < self.population.get_fittest().get_fitness() {
                last_generation_change = self.current_generation;
            }
            best_fitness = self.population.get_fittest().get_fitness();

            // Write data
            let mut multi_lock = state.multi.lock().unwrap();
            let mut done = true;

            end = if self.end_conditions.is_some() {
                !self.end_conditions.clone().unwrap().end_condition_reached(
                    self.current_generation,
                    best_fitness,
                    last_generation_change,
                )
            } else {
                best_fitness != self.optimal_fitness
            };

            if end {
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

            let solution = self.population.get_fittest().get_solution().to_bytes();
            let generation = self.current_generation;

            let data: BitGenData = BitGenData {
                solution,
                measurement: fitness,
                generation,
                done,
                time_spent: self.start_time.elapsed().as_millis() as usize,
            };

            let next_lock = state.next.lock().unwrap();
            let mut gen_data_lock = state.gen_data.lock().unwrap();

            if !sent_immutable_data {
                match self.problem_instance {
                    ProblemInstances::Benchmark => {
                        let mut bitstr_size_front_lock = state.bitstr_size.lock().unwrap();
                        *bitstr_size_front_lock =
                            self.population.get_fittest().get_solution().len();
                        drop(bitstr_size_front_lock);
                    }
                    ProblemInstances::KS(_) => {}
                    ProblemInstances::TSP(_) => {
                        panic!("TSP is not supported in the bitstring searchspace")
                    }
                }
                sent_immutable_data = true;
            }

            drop(next_lock);

            gen_data_lock.push_back(data);

            drop(gen_data_lock);
        }
    }
}

impl ComputationEABits {
    /// Creates a new ComputationEABits object based on parameters that will be sent from the frontend.
    pub fn new(setup: EABitsSetup) -> Self {
        let fitness_func: FitnessFunction;
        let mutate_func: MutateFunction = string_to_mutate_enum(setup.mutation_func);
        let population: BitsPopulation;
        let problem_instance: ProblemInstances;
        let mut mutation_probability: f64 = setup.mutation_probability;
        let mut end_conditions = None;

        match setup.problem_type.as_str() {
            "benchmark" => {
                problem_instance = ProblemInstances::Benchmark;
                fitness_func = string_to_fitness_enum(setup.fitness_func);
                if mutation_probability == 0. {
                    mutation_probability = 1. / setup.bitstr_size as f64;
                }
                population = BitsPopulation::new(
                    setup.mu,
                    setup.bitstr_size,
                    fitness_func.clone(),
                    mutate_func.clone(),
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
                    mutate_func.clone(),
                    mutation_probability,
                    problem_instance.clone(),
                );
                fitness_func = FitnessFunction::KS;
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
            mutate_func,
            mutation_probability,
            population,
            fitness_func,
            is_plus_ea: setup.is_plus_ea,
            optimal_fitness: setup.bitstr_size as f64,
            optimal_solution: BitVec::from_elem(setup.bitstr_size, true),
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

    /// Performs the crossover operation on the given solution
    pub fn crossover(
        crossover_func: &CrossOverFunction,
        offspring: &mut BitsSolution,
        parents: Vec<BitsSolution>,
    ) {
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
            }
            CrossOverFunction::Order => {
                panic!("The ordered crossover method is not supported in the bitstring searchspace")
            }
            CrossOverFunction::None => (),
        }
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
        assert_eq!(ea.mutate_func, MutateFunction::EqualDistFlip);
        assert_eq!(ea.mutation_probability, 0.125);
        assert!(ea.is_plus_ea);
        assert_eq!(ea.population.get_population().len(), 1);
        assert_eq!(ea.fitness_func, FitnessFunction::OneMax);
        assert_eq!(ea.optimal_fitness, 8.);
    }
}
