// File written by Peter (s204484)
use super::{perm_population::PermPopulation, Population};
use crate::{
    algorithms::end_conditions::EndConditions,
    communication::{cluster::MessageContent, PermGenData, PermState},
    computations::{PermComputation, PermSetup},
    enumerators::{CrossOverFunction, MutateFunction, PermSetupEnum},
    helper_functions::{
        calculate_differences, generate_numbers, string_to_crossover_enum, string_to_mutate_enum,
    },
    problems::{tsp_instance::TSPInstance, Instance, ProblemInstances},
    searchspace::{perm_solution::PermSolution, Solution},
};
use bit_vec::BitVec;
use serde::{Deserialize, Serialize};
use std::{
    sync::{mpsc, Arc, Mutex},
    time::Instant,
};
use ts_rs::TS;
use ws::{connect, CloseCode, Message};

/// Used to initialize an EA permutation Computation.
#[derive(Clone, Debug, Serialize, Deserialize, TS)]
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

/// Represents an object that computes MMAS with vectors of floats
#[derive(Debug)]
pub struct ComputationEAPerm {
    /// The current generation number
    current_generation: usize,
    /// The mu value (population size) used for the run
    mu: usize,
    /// The lambda value (amount of offspring) used for the run
    lambda: usize,
    /// The mutation function used for the run
    mutate_method: MutateFunction,
    /// The crossover function used for the run
    crossover_method: CrossOverFunction,
    /// Indicates if (mu + lambda) or (mu, lambda) should be used
    is_plus_ea: bool,
    /// Determines if the fitness value should be minimzed or maximized
    minimize: bool,
    /// The run's end conditions
    end_conditions: EndConditions,
    /// Determines if the last solution made should be subjected to DLS
    deterministic_search: bool,
    /// Determines if the solutions should be made on the cluster
    cluster_computation: bool,
    /// The run's index, used for when multiple runs are executed in parallel
    index: usize,
    /// The problem the algoritm needs to solve
    problem_instance: ProblemInstances,
    /// Used to keep track of when the computation object was created so CPU time can be calculated
    start_time: Instant,
}

impl PermComputation for ComputationEAPerm {
    /// Runs the algorithm and stores results in the given `PermState` variable
    fn run(&mut self, state: &PermState) {
        // Create the initial population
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
        // Optionally save some immutable data to the state variable
        match self.problem_instance {
            ProblemInstances::TSP(_) => {
                // TSP needs to save its graph nodes
                let mut tsp_instance_lock = state.nodes.lock().unwrap();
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

        // Setup multithreading computation, if needed
        // The three variables below has to be initialized no matter what, so they are in scope if they are needed later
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
                    let offspring =
                        ComputationEAPerm::create_new_solution(parents, &crossover_method);
                    tx_thread.send(offspring).unwrap();
                });
            }
        }

        let mut best_fitness = population.get_fittest().get_fitness(); // Keeps track of the best so far fitness value
        let mut last_measurement_change = self.current_generation; // Keeps track of the last generation that changed the best measurement value
        while !self.end_conditions.end_condition_reached(
            self.current_generation,
            best_fitness,
            last_measurement_change,
        ) {
            // Check if the current run needs to be terminated now
            let stop_lock = state.stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }

            // Create offsprings
            self.current_generation += 1;
            let offspring = Arc::new(Mutex::new(vec![]));
            // Determine how to compute solutions
            if !self.cluster_computation {
                // Using local multithreading
                // Send vector(s) of parents to each thread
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
                    // Sends request for lambda solutions
                    let state = MessageContent::EAPermReq {
                        amount: self.lambda,
                        parents: population.select(2),
                        crossover_function: self.crossover_method.clone(),
                    };
                    let json = serde_json::to_string(&state).unwrap();
                    let _ = out.send(json);
                    let offspring = Arc::clone(&offspring);

                    move |msg: Message| {
                        let mut done = false;
                        if let Ok(text) = msg.into_text() {
                            match serde_json::from_str::<MessageContent>(&text) {
                                Ok(state) => match state {
                                    // Listens for a `PermSols` message, which contains the solution and are saved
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

            // Update the population and find the fittest solution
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
            let mut next_generation_population: Vec<PermSolution> = vec![];
            for i in 0..self.mu {
                next_generation_population.push(population.get_population()[i].clone());
            }
            population.set_population(next_generation_population);
            population.set_fittest(population.get_population()[0].clone());
            if population.get_fittest().get_fitness() != best_fitness {
                best_fitness = population.get_fittest().get_fitness();
                last_measurement_change = self.current_generation;
            }

            let mut done: bool;
            if self.end_conditions.end_condition_reached(
                self.current_generation,
                best_fitness,
                last_measurement_change,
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

            // Write data in state variable
            let mut multi_lock = state.multi.lock().unwrap();
            // If done with this permutation run, check if it's the only remaining one
            if done {
                multi_lock.finished_runs[self.index] = true;
                for i in 0..multi_lock.finished_runs.len() {
                    if !multi_lock.finished_runs[i] {
                        done = false;
                        break;
                    }
                }
            }

            let fitness = population.get_fittest().get_fitness();
            let mut solution_vec = population.get_fittest().get_solution().clone();
            for gene in solution_vec.iter_mut() {
                *gene += 1.
            }
            multi_lock.measurements[self.index] = fitness;
            multi_lock.solutions[self.index] = solution_vec.clone();
            multi_lock.done = done;
            multi_lock.time_spent = self.start_time.elapsed().as_millis() as usize;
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
                generation: self.current_generation,
                measurement: fitness,
                solution: solution_vec,
                optimal_measurement: optimal_fitness,
                absolute_difference,
                percentage_difference,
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
            current_generation: 0,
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
    ///
    /// Fitness is automatically calculated for the new solution
    /// # Arguments
    /// * `crossover_func` - the crossover function to use
    /// * `parents` - the parents to the new solution
    pub fn crossover(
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
                    let index = missing_numbers
                        .iter()
                        .position(|&num| num == offspring.get_solution()[i])
                        .unwrap();
                    missing_numbers.remove(index);
                }
                let mut index: usize = numbers[1];
                while !missing_numbers.is_empty() {
                    offspring
                        .set_solution_index(index % amount_of_cities, missing_numbers.remove(0));
                    index += 1;
                }
                offspring.calculate_fitness();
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

    /// Creates a new solution
    ///
    /// If `CrossOverFunction::None` is chosen then the first solution in the `parents` vector is returned
    /// Arguments
    /// * `parents` - the parents of the solution
    /// * `crossover_func` - the crossover function to use
    pub fn create_new_solution(
        parents: Vec<PermSolution>,
        crossover_func: &CrossOverFunction,
    ) -> PermSolution {
        let mut clone: PermSolution = ComputationEAPerm::crossover(parents, crossover_func);
        clone.mutate();
        clone
    }
}

#[cfg(test)]
mod tests {
    use std::collections::VecDeque;

    use crate::communication::PermMultiData;

    use super::*;

    #[test]
    fn test_run() {
        let setup = EAPermSetup {
            change_limit: 0,
            cross_method: "none".to_string(),
            is_plus_ea: true,
            file_path: "test.tsp".to_string(),
            fitness_limit: 0.,
            gen_count: 10,
            lambda: 1,
            cluster_computation: false,
            mu: 1,
            mutate_method: "2-opt".to_string(),
            time_limit: 0,
            deterministic_search: false,
            amount_of_runs: 1,
            problem_type: "tsp".to_string(),
        };
        // Initialize the `PermState` variable
        let perm_multi = PermMultiData {
            measurements: vec![0.; 1],
            solutions: vec![vec![]; 1],
            begun_runs: vec![false; 1],
            finished_runs: vec![false; 1],
            done: false,
            time_spent: 0,
        };
        let perm_state = PermState {
            gen_data: Arc::new(Mutex::new(VecDeque::new())),
            nodes: Arc::new(Mutex::new(vec![])),
            next: Arc::new(Mutex::new(0)),
            stop: Arc::new(Mutex::new(false)),
            multi: Arc::new(Mutex::new(perm_multi)),
            ip: Arc::new(Mutex::new("127.0.0.1:5556".to_string())),
        };
        let mut ea = ComputationEAPerm::new(setup);
        ea.run(&perm_state);
        let gen_data_lock = perm_state.gen_data.lock().unwrap();
        assert_eq!(gen_data_lock.len(), 10);
    }
}
