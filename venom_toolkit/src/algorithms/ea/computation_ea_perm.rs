use std::sync::{mpsc, Arc, Mutex};

use bit_vec::BitVec;
use tauri::Window;
use ts_rs::TS;
use ws::{connect, CloseCode, Message};

use crate::{
    algorithms::end_conditions::EndConditions,
    communication::{cluster::MessageContent, PermGenData, PermState},
    computations::{PermComputation, PermSetup, PermSetupEnum},
    enumerators::{CrossOverFunction, MutateFunction},
    helper_functions::{
        calculate_differences, generate_numbers, index_of, string_to_crossover_enum,
        string_to_mutate_enum,
    },
    problems::{tsp_instance::TSPInstance, Instance, ProblemInstances},
    searchspace::{perm_solution::PermSolution, Solution},
};

use super::{perm_population::PermPopulation, Population};

/// Used to initialize an EA Computation.
#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct EAPermSetup {
    /// Used as an end condition: amount of consecutive generations without a fitness improvement that is allowed.
    pub change_limit: usize,
    /// Name of a crossover method.
    pub cross_method: String,
    /// Which type of EA is used. E.g. (mu + lambda) or (mu, lambda)
    pub is_plus_ea: bool,
    /// Used as an end condition: When this fitness value is reached, the algorithm stops
    pub fitness_limit: f64,
    /// Used as an end condition: When this generation is reached, the algorithm stops
    pub gen_count: usize,
    /// Amount of offspring produced in each generation.
    pub lambda: usize,
    /// Amount of individuals in each generation.
    pub mu: usize,
    /// Name of a mutation method.
    pub mutate_method: String,
    /// Used as an end condition: When this amount of time has elapsed, the algorithm stops
    pub time_limit: usize,
    /// Path to the problem's file
    pub file_path: String,
    /// Indicates if the algorithm should run locally or on a cluster
    pub cluster_computation: bool,
    // Indicates if deterministic search should be performed when reaching an end condition
    pub deterministic_search: bool,
    /// How many runs should be started in parallel
    pub amount_of_runs: usize,
    /// The type of problem to be solved
    pub problem_type: String,
}

impl PermSetup for EAPermSetup {
    fn get_setup_obj(self) -> PermSetupEnum {
        PermSetupEnum::EAPermSetup(self)
    }

    fn get_amount_of_runs(self) -> usize {
        self.amount_of_runs
    }
}

pub struct ComputationEAPerm {
    generation_count: usize,
    mu: usize,
    lambda: usize,
    mutate_method: MutateFunction,
    crossover_method: CrossOverFunction,
    is_plus_ea: bool,
    minimize: bool,
    end_conditions: EndConditions,
    deterministic_search: bool,
    cluster_computation: bool,
    index: usize,
    problem_instance: ProblemInstances,
}

impl PermComputation for ComputationEAPerm {
    /// Takes no arguments.
    /// Creates offspring and then picks the best solutions out of both the offspring and the current generation to make a new generation.
    /// Finishes when an end condition is reached.
    fn run(&mut self, state: &PermState, window: &Arc<Mutex<Window>>) {
        let start_time = std::time::Instant::now();
        let mut sent_immutable_data = false;
        let mut population: PermPopulation;
        match self.problem_instance.clone() {
            ProblemInstances::TSP(tsp_instance) => {
                population = PermPopulation::new(
                    self.mu,
                    self.minimize,
                    ProblemInstances::TSP(tsp_instance),
                    self.mutate_method.clone(),
                );
            }
            ProblemInstances::Benchmark => {
                panic!("Benchmark problems are not supported in the permutation searchspace")
            }
            ProblemInstances::KS(_) => {
                panic!("Knapsack problem is not supported in the permutation searchspace")
            }
        }
        population.calculate_fitness();
        let mut generations: Vec<usize> = vec![self.generation_count];
        let mut fitnesses: Vec<f64> = vec![population.get_fittest().get_fitness()];

        let mut transmitters = vec![];
        let mut receivers = vec![];
        let mut amount_of_threads: usize = std::thread::available_parallelism().unwrap().into();

        if !self.cluster_computation {
            amount_of_threads *= 3;
            if amount_of_threads > self.lambda {
                amount_of_threads = self.lambda;
            }
            for _ in 0..amount_of_threads {
                let (tx_main, rx_thread) = mpsc::channel();
                let (tx_thread, rx_main) = mpsc::channel();
                transmitters.push(tx_main);
                receivers.push(rx_main);
                let crossover_method: CrossOverFunction = self.crossover_method.clone();
                // Create threads receiving a vector of parents and then transmitting the offspring back to main
                std::thread::spawn(move || loop {
                    let received_solution = rx_thread.recv();
                    let parents: Vec<PermSolution> = match received_solution {
                        Ok(vec) => vec,
                        Err(_) => break,
                    };
                    let clone = ComputationEAPerm::create_new_solution(parents, &crossover_method);
                    tx_thread.send(clone).unwrap();
                });
            }
        }

        while !self.end_conditions.end_condition_reached(
            self.generation_count,
            fitnesses[fitnesses.len() - 1],
            generations[generations.len() - 1],
        ) {
            // Check if the current run needs to be terminated now
            let stop_lock = state.stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }

            self.generation_count += 1;
            let offspring = Arc::new(Mutex::new(vec![]));

            // Determine how to compute solutions
            if !self.cluster_computation {
                // Using local multithreading
                // Send set(s) of parents to each thread
                for i in 0..self.lambda {
                    let parents: Vec<PermSolution> = population.select(2);
                    transmitters[i % amount_of_threads].send(parents).unwrap();
                }
                // Gather all offspring in vector
                for i in 0..self.lambda {
                    let mut offspring_lock = offspring.lock().unwrap();
                    offspring_lock.push(receivers[i % amount_of_threads].recv().unwrap());
                    drop(offspring_lock);
                }
            } else {
                // Using cluster
                let ip = format!("ws://{}", state.ip.lock().unwrap());
                connect(ip, |out| {
                    let state = MessageContent::EAPermReq {
                        amount: self.lambda,
                        parents: population.select(2),
                        crossover_method: self.crossover_method.clone(),
                    };
                    let json = serde_json::to_string(&state).unwrap();
                    let _ = out.send(json);
                    let offspring = Arc::clone(&offspring);

                    move |msg: Message| {
                        let mut done = false;
                        if let Ok(text) = msg.into_text() {
                            match serde_json::from_str::<MessageContent>(&text) {
                                Ok(state) => match state {
                                    MessageContent::PermSols { sols } => {
                                        let mut offspring_lock = offspring.lock().unwrap();
                                        *offspring_lock = sols;
                                        drop(offspring_lock);
                                        done = true;
                                    }
                                    _ => {
                                        done = false;
                                    }
                                },
                                Err(e) => {
                                    println!("Could not parse status: {}\n", e);
                                }
                            }
                        }
                        if done {
                            out.close(CloseCode::Normal).unwrap();
                        }
                        Ok(())
                    }
                })
                .unwrap();
            }

            let mut offspring_lock = offspring.lock().unwrap();
            if self.is_plus_ea {
                // is mu + lambda ea
                population.get_mut_population().append(&mut offspring_lock);
            } else {
                // is mu, lambda ea
                population.set_population(offspring_lock.to_vec());
            }
            drop(offspring_lock);
            population.sort_by_fitness();
            let mut new_population: Vec<PermSolution> = vec![];
            for i in 0..self.mu {
                new_population.push(population.get_population()[i].clone());
            }
            population.set_population(new_population);
            population.calculate_fitness();

            if population.get_fittest().get_fitness() != fitnesses[fitnesses.len() - 1] {
                generations.push(self.generation_count);
                fitnesses.push(population.get_fittest().get_fitness());
            }
            let mut done: bool;
            if self.end_conditions.end_condition_reached(
                self.generation_count,
                fitnesses[fitnesses.len() - 1],
                generations[generations.len() - 1],
            ) {
                done = true;
                if self.deterministic_search {
                    let mut clone: PermSolution = population.get_fittest();
                    clone.set_mutation_function(MutateFunction::DeterministicLocalSearch);
                    loop {
                        let fitness: f64 = clone.get_fitness();
                        clone.mutate();
                        if clone.get_fitness() == fitness {
                            break;
                        }
                    }
                    clone.set_mutation_function(population.get_fittest().get_mutation_function());
                    population.set_fittest(clone);
                }
            } else {
                done = false;
            }
            // Write data
            let mut multi_lock = state.multi.lock().unwrap();
            // if done with this permutation run, check if it's the only remaining one
            if done {
                multi_lock.finished_runs[self.index] = true;
                for i in 0..multi_lock.finished_runs.len() {
                    if !multi_lock.finished_runs[i] {
                        done = false;
                        break;
                    }
                }
            }

            let generation = self.generation_count;
            let fitness = population.get_fittest().get_fitness();
            let mut solution = population.get_fittest().get_solution().clone();
            for gene in solution.iter_mut() {
                *gene += 1.
            }
            multi_lock.measurements[self.index] = fitness;
            multi_lock.solutions[self.index] = solution.clone();
            multi_lock.done = done;
            multi_lock.time_spent = start_time.elapsed().as_millis() as usize;
            drop(multi_lock);

            let optimal_fitness: f64;
            let problem = population.get_fittest().get_prob_instance().clone();
            match problem {
                ProblemInstances::TSP(tsp_instance) => {
                    optimal_fitness = tsp_instance.get_optimal_fitness() as f64;
                }
                ProblemInstances::Benchmark => {
                    panic!("Benchmarking is not supported in the permutation searchspace")
                }
                ProblemInstances::KS(_) => {
                    panic!("Knapsack is not supported in the permutation searchspace")
                }
            }

            let (absolute_difference, percentage_difference): (f64, f64) =
                calculate_differences(fitness, optimal_fitness, self.minimize);

            let data: PermGenData = PermGenData {
                done,
                generation,
                fitness,
                solution,
                optimal_fitness,
                absolute_difference,
                percentage_difference,
                time_spent: start_time.elapsed().as_millis() as usize,
            };

            let next_lock = state.next.lock().unwrap();
            let mut gen_data_lock = state.gen_data.lock().unwrap();

            if !sent_immutable_data {
                match self.problem_instance {
                    ProblemInstances::TSP(_) => {
                        let mut tsp_instance_lock = state.tsp_instance.lock().unwrap();
                        *tsp_instance_lock = population.get_fittest().get_instance_graph_nodes();
                        drop(tsp_instance_lock);
                    }
                    ProblemInstances::Benchmark => {
                        panic!("Benchmark problem is not supported in the permutation searchspace")
                    }
                    ProblemInstances::KS(_) => {
                        panic!("Benchmark problem is not supported in the permutation searchspace")
                    }
                }
                sent_immutable_data = true;
            }

            drop(next_lock);

            gen_data_lock.push_back(data);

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

impl ComputationEAPerm {
    pub fn new(setup: EAPermSetup) -> Self {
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
        let end_conditions = EndConditions::new(
            bit_vec,
            setup.gen_count,
            setup.time_limit,
            setup.fitness_limit,
            setup.change_limit,
            true,
        );
        let problem_instance: ProblemInstances = match setup.problem_type.as_str() {
            "tsp" => ProblemInstances::TSP(TSPInstance::parse(&setup.file_path)),
            _ => panic!("Unknown problem type"),
        };
        Self {
            generation_count: 0,
            mu: setup.mu,
            lambda: setup.mu,
            mutate_method: string_to_mutate_enum(setup.mutate_method),
            crossover_method: string_to_crossover_enum(setup.cross_method),
            is_plus_ea: setup.is_plus_ea,
            minimize: true,
            end_conditions,
            cluster_computation: setup.cluster_computation,
            deterministic_search: setup.deterministic_search,
            index: 0,
            problem_instance,
        }
    }

    pub fn set_index(&mut self, index: usize) {
        self.index = index;
    }

    /// Calls crossover_main with the parents given as argument and the crossover method of the object it's called upon.
    pub fn crossover(&self, parents: Vec<PermSolution>) -> PermSolution {
        ComputationEAPerm::crossover_main(parents, &self.crossover_method)
    }
    /// Performs crossover using the parents and crossover specified by the arguments.
    /// Takes two arguments.
    /// Can also be called using the method 'crossover' which only takes one argument but requires a ComputationEAPerm object.
    pub fn crossover_main(
        parents: Vec<PermSolution>,
        crossover_method: &CrossOverFunction,
    ) -> PermSolution {
        match crossover_method {
            CrossOverFunction::Order => {
                let parent_1 = &parents[0];
                let parent_2 = &parents[1];
                let amount_of_cities = parent_1.get_solution().len();
                let mut missing_numbers: Vec<f64> = vec![];
                let numbers: Vec<usize> = generate_numbers(2, amount_of_cities);
                // Create vector with all numbers in the order of parent_2 starting from j as it's the first index not meant to be copied from parent_1
                for i in 0..amount_of_cities {
                    missing_numbers.insert(
                        i,
                        parent_2.get_solution()[(numbers[1] + i) % amount_of_cities],
                    );
                }
                let mut offspring: PermSolution = parent_1.clone();
                for i in (numbers[0] + 1)..numbers[1] {
                    let index: usize = index_of(offspring.get_solution()[i], &missing_numbers);
                    missing_numbers.remove(index);
                }
                let mut index: usize = numbers[1];
                while !missing_numbers.is_empty() {
                    offspring
                        .set_solution_index(index % amount_of_cities, missing_numbers.remove(0));
                    index += 1;
                }
                offspring
            }
            CrossOverFunction::None => {
                let index: Vec<usize> = generate_numbers(1, parents.len());
                parents[index[0]].clone()
            }
            CrossOverFunction::OnePoint => {
                panic!("One-point crossover is not supported in the permutation searchspace")
            }
        }
    }

    pub fn create_new_solution(
        parents: Vec<PermSolution>,
        crossover_method: &CrossOverFunction,
    ) -> PermSolution {
        let mut clone: PermSolution = ComputationEAPerm::crossover_main(parents, crossover_method);
        clone.mutate();
        clone.calculate_fitness();
        clone
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[ignore]
    #[test]
    fn test_run_ea() {
        let setup = EAPermSetup {
            change_limit: 0,
            cross_method: "".to_string(),
            is_plus_ea: true,
            file_path: "eil51.tsp".to_string(),
            fitness_limit: 0.,
            gen_count: 2000,
            lambda: 1,
            cluster_computation: true,
            mu: 1,
            mutate_method: "exchange".to_string(),
            time_limit: 0,
            deterministic_search: false,
            amount_of_runs: 1,
            problem_type: "TSP".to_string(),
        };

        let mut _ea_computation: ComputationEAPerm = ComputationEAPerm::new(setup);
        // ea_computation.run_ea();
    }
}
