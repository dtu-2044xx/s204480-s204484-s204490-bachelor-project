use std::{
    sync::{mpsc::channel, Arc, Mutex},
    thread::{available_parallelism, spawn},
};

use bit_vec::BitVec;
use ts_rs::TS;
use ws::{connect, CloseCode, Message};

use crate::{
    algorithms::{aco::Pheromones, end_conditions::EndConditions},
    computations::{PermComputation, PermSetup, PermSetupEnum},
    enumerators::{MMASTypes, MutateFunction},
    frontend_data::{PermGenData, PermState},
    helper_functions::HelperFunctions,
    problems::{
        tsp_instance::{tsp_parser, TSPInstance},
        ProblemInstances,
    },
    searchspace::{perm_solution::PermSolution, Solution},
    MessageState,
};

use super::pheromones_perm::PheromonesPerm;

/// Used to initialize an MMAS permutation Computation.
#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct MMASPermSetup {
    /// Used as an end condition: amount of consecutive generations without a fitness improvement that is allowed.
    pub change_limit: usize,
    /// Used as an end condition: When this fitness value is reached, the algorithm stops
    pub fitness_limit: usize,
    /// Used as an end condition: When this generation is reached, the algorithm stops
    pub gen_count: usize,
    /// Used as an end condition: When this amount of time has elapsed, the algorithm stops
    pub time_limit: usize,
    /// Path to the problem's file
    pub file_path: String,
    /// The rate of pheromone evaporation
    pub evaporation: f64,
    /// Determines the type of MMAS to use. E.g. MMAS or MMAS*
    pub mmas_type_str: String,
    /// The amount of ants that walk every generation
    pub ants: usize,
    /// How much the pheromone weight statistically
    pub alpha: f64,
    /// How much the edge length weight statistically
    pub beta: f64,
    /// Indicates if the algorithm should run locally or on a cluster
    pub cluster_computation: bool,
    /// Highest possible pheromone value
    pub max_phero: f64,
    /// Lowest possible pheromone value
    pub min_phero: f64,
    // Indicates if deterministic search should be performed when reaching an end condition
    pub deterministic_search: bool,
    /// How many runs should be started in parallel
    pub amount_of_runs: usize,
    /// The type of problem to be solved
    pub problem_type: String,
}

impl PermSetup for MMASPermSetup {
    fn get_setup_obj(self) -> PermSetupEnum {
        PermSetupEnum::MMASPermSetup(self)
    }

    fn get_amount_of_runs(self) -> usize {
        self.amount_of_runs
    }
}

pub struct ComputationMMASPerm {
    current_generation: Arc<Mutex<usize>>,
    pheromones: Arc<Mutex<PheromonesPerm>>,
    mmas_type: Arc<MMASTypes>,
    solution: Arc<Mutex<PermSolution>>,
    problem_instance: Arc<ProblemInstances>,
    ants: usize,
    alpha: Arc<f64>,
    beta: Arc<f64>,
    end_conditions: EndConditions,
    minimize: Arc<bool>,
    cluster_computation: bool,
    deterministic_search: bool,
    index: usize,
}

impl ComputationMMASPerm {
    pub fn new(setup: MMASPermSetup) -> Self {
        let mut bit_vec: BitVec = BitVec::from_elem(4, false);
        if setup.gen_count != 0 {
            bit_vec.set(0, true);
        }
        if setup.time_limit != 0 {
            bit_vec.set(1, true);
        }
        if setup.fitness_limit != 0 {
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

        let mmas_type: MMASTypes;
        match setup.mmas_type_str.as_str() {
            "NonStar" => {
                mmas_type = MMASTypes::NonStar;
            }
            "Star" => {
                mmas_type = MMASTypes::Star;
            }
            _ => panic!("Unknown MMAS type"),
        };

        let problem_instance: ProblemInstances;
        let mut solution: PermSolution;
        let mut pheromones: PheromonesPerm;
        match setup.problem_type.as_str() {
            "tsp" => {
                // Get size of TSP problem (amount of cities)
                let tsp_instance: TSPInstance = tsp_parser(&setup.file_path);
                let size = tsp_instance.matrix_dim;
                // Create initial pheromone table
                pheromones =
                    PheromonesPerm::new(size, setup.evaporation, setup.max_phero, setup.min_phero);

                // Construct first solution
                solution = PermSolution::new_probs(
                    &ProblemInstances::TSP(tsp_instance.clone()),
                    setup.alpha,
                    setup.beta,
                    &pheromones,
                );

                problem_instance = ProblemInstances::TSP(tsp_instance);
            }
            _ => panic!("Unknown problem type"),
        }

        solution.calculate_fitness();

        // Update pheromones
        pheromones.update(solution.get_solution().clone());

        Self {
            current_generation: Arc::new(Mutex::new(0)),
            pheromones: Arc::new(Mutex::new(pheromones)),
            mmas_type: Arc::new(mmas_type),
            solution: Arc::new(Mutex::new(solution)),
            ants: setup.ants,
            alpha: Arc::new(setup.alpha),
            beta: Arc::new(setup.beta),
            end_conditions,
            minimize: Arc::new(true),
            cluster_computation: setup.cluster_computation,
            deterministic_search: setup.deterministic_search,
            problem_instance: Arc::new(problem_instance),
            index: 0,
        }
    }

    pub fn set_index(&mut self, index: usize) {
        self.index = index;
    }

    pub fn create_new_solution(
        problem_instance: &ProblemInstances,
        alpha: f64,
        beta: f64,
        pheromones: &PheromonesPerm,
        sols: &mut Vec<PermSolution>,
    ) -> PermSolution {
        let mut sol = PermSolution::new_probs(problem_instance, alpha, beta, pheromones);
        sol.calculate_fitness();
        sols.push(sol.clone());
        sol
    }
}

impl PermComputation for ComputationMMASPerm {
    fn run(&mut self, state: &PermState) {
        let start_time = std::time::Instant::now();
        let mut sent_immutable_data = false;
        let cur_gen_lock = self.current_generation.lock().unwrap();
        let generations = Arc::new(Mutex::new(vec![*cur_gen_lock]));

        let sol_lock = self.solution.lock().unwrap();
        let fitnesses = Arc::new(Mutex::new(vec![sol_lock.get_fitness()]));
        drop(sol_lock);

        let fit_lock = fitnesses.lock().unwrap();
        let gen_lock = generations.lock().unwrap();

        let mut generation = *cur_gen_lock;
        let mut fitness = fit_lock[fit_lock.len() - 1];
        let mut last_generation_change = gen_lock[gen_lock.len() - 1];

        drop(fit_lock);
        drop(gen_lock);
        drop(cur_gen_lock);

        let mut transmitters = vec![];
        let mut receivers = vec![];
        let mut amount_of_threads: usize = available_parallelism().unwrap().into();

        if !self.cluster_computation {
            amount_of_threads *= 3;
            if amount_of_threads > self.ants {
                amount_of_threads = self.ants;
            }
            for _ in 0..amount_of_threads {
                let (tx_main, rx_thread) = channel();
                let (tx_thread, rx_main) = channel();
                transmitters.push(tx_main);
                receivers.push(rx_main);

                let alpha = Arc::clone(&self.alpha);
                let beta = Arc::clone(&self.beta);
                let pheromones = Arc::clone(&self.pheromones);
                let problem_instance = Arc::clone(&self.problem_instance);

                spawn(move || loop {
                    let make_one = rx_thread.recv();
                    let _ok_l: bool;
                    match make_one {
                        Ok(ok) => _ok_l = ok,
                        Err(_) => break,
                    }
                    let mut sols: Vec<PermSolution> = vec![];
                    let phero_lock = pheromones.lock().unwrap();
                    let sol = ComputationMMASPerm::create_new_solution(
                        &problem_instance,
                        *alpha,
                        *beta,
                        &phero_lock,
                        &mut sols,
                    );
                    drop(phero_lock);
                    tx_thread.send(sol).unwrap();
                });
            }
        }

        while !self.end_conditions.end_condition_reached(
            generation,
            fitness,
            last_generation_change,
        ) {
            // Check if the current run needs to be terminated now
            let stop_lock = state.stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }

            // Increment the generation counter
            let mut cur_gen_lock = self.current_generation.lock().unwrap();
            *cur_gen_lock += 1;
            drop(cur_gen_lock);

            // Solutions that are found per generation
            let solutions_made = Arc::new(Mutex::<Vec<PermSolution>>::new(vec![]));

            // Determine how to compute solutions
            if !self.cluster_computation {
                // Using local multithreading:
                // Send request for a solution per ant
                for i in 0..self.ants {
                    let t = true;
                    transmitters[i % amount_of_threads].send(t).unwrap();
                }
                // Gather all solutions
                for i in 0..self.ants {
                    let mut solutions_made_lock = solutions_made.lock().unwrap();
                    solutions_made_lock.push(receivers[i % amount_of_threads].recv().unwrap());
                    drop(solutions_made_lock);
                }
            } else {
                // Using cluster
                let ip = format!("ws://{}", state.ip.lock().unwrap());
                connect(ip, |out| {
                    let phero_lock = self.pheromones.lock().unwrap();
                    let tsp_instance = &*self.problem_instance;
                    let state = MessageState {
                        state: crate::AlgoStates::MMASPermReq {
                            amount: self.ants,
                            problem_instance: tsp_instance.to_owned(),
                            alpha: *self.alpha,
                            beta: *self.beta,
                            phero: phero_lock.clone(),
                        },
                    };
                    let json = serde_json::to_string(&state).unwrap();
                    let _ = out.send(json);
                    let solutions_made = Arc::clone(&solutions_made);

                    move |msg: Message| {
                        let mut done = false;
                        if let Ok(text) = msg.into_text() {
                            match serde_json::from_str::<MessageState>(&text) {
                                Ok(status) => match status.state {
                                    crate::AlgoStates::TSPPermSols { sols } => {
                                        let mut solutions_made_lock =
                                            solutions_made.lock().unwrap();
                                        *solutions_made_lock = sols;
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

            // Compare fitness and save best
            let solutions_made_lock = solutions_made.lock().unwrap();
            let mut solution_lock = self.solution.lock().unwrap();
            for sol in &*solutions_made_lock {
                match *self.mmas_type {
                    MMASTypes::NonStar => {
                        if sol.get_fitness() <= solution_lock.get_fitness() && *self.minimize {
                            *solution_lock = sol.clone();
                        } else if sol.get_fitness() >= solution_lock.get_fitness()
                            && !*self.minimize
                        {
                            *solution_lock = sol.clone();
                        }
                    }
                    MMASTypes::Star => {
                        if sol.get_fitness() < solution_lock.get_fitness() && *self.minimize {
                            *solution_lock = sol.clone();
                        } else if sol.get_fitness() > solution_lock.get_fitness() && !*self.minimize
                        {
                            *solution_lock = sol.clone();
                        }
                    }
                }
            }

            let mut fit_lock = fitnesses.lock().unwrap();
            let mut gen_lock = generations.lock().unwrap();
            let cur_gen_lock = self.current_generation.lock().unwrap();

            let gen_l = gen_lock.len();
            let fit_l = fit_lock.len();

            gen_lock.insert(gen_l, *cur_gen_lock);
            fit_lock.insert(fit_l, solution_lock.get_fitness());

            drop(fit_lock);
            drop(gen_lock);
            drop(cur_gen_lock);

            // Update pheromones w.r.t best solution
            let mut phero_lock = self.pheromones.lock().unwrap();
            phero_lock.update(solution_lock.get_solution().to_owned());
            drop(phero_lock);
            drop(solution_lock);

            // Write data
            let mut multi_lock = state.multi.lock().unwrap();
            let cur_gen_lock = self.current_generation.lock().unwrap();
            let fit_lock = fitnesses.lock().unwrap();
            let gen_lock = generations.lock().unwrap();
            let mut sol_lock = self.solution.lock().unwrap();

            generation = *cur_gen_lock;
            fitness = fit_lock[fit_lock.len() - 1];
            last_generation_change = gen_lock[gen_lock.len() - 1];
            let mut done: bool;
            if self.end_conditions.end_condition_reached(
                generation,
                fitness,
                last_generation_change,
            ) {
                done = true;
                if self.deterministic_search {
                    let original_fitness_function: MutateFunction =
                        sol_lock.get_mutation_function();
                    sol_lock.set_mutation_function(MutateFunction::DeterministicLocalSearch);
                    loop {
                        fitness = sol_lock.get_fitness();
                        sol_lock.mutate();
                        if sol_lock.get_fitness() == fitness {
                            break;
                        }
                    }
                    sol_lock.set_mutation_function(original_fitness_function);
                }
                // Check if other potential runs are done
                multi_lock.finished_runs[self.index] = true;
                for i in 0..multi_lock.finished_runs.len() {
                    if !multi_lock.finished_runs[i] {
                        done = false;
                        break;
                    }
                }
            } else {
                done = false;
            }

            let mut solution = sol_lock.get_solution().clone();
            for gene in solution.iter_mut() {
                *gene += 1
            }
            multi_lock.fitnesses[self.index] = fitness;
            multi_lock.solutions[self.index] = solution.clone();
            multi_lock.done = done;
            multi_lock.time_spent = start_time.elapsed().as_millis() as usize;
            drop(multi_lock);

            let optimal_fitness: usize;
            let problem = sol_lock.get_prob_instance();
            match problem {
                ProblemInstances::TSP(tsp_instance) => {
                    optimal_fitness = tsp_instance.get_optimal_fitness();
                }
                ProblemInstances::Benchmark => {
                    panic!("Benchmarking is not supported in the permutation searchspace")
                }
                ProblemInstances::KS(_) => {
                    panic!("Knapsack is not supported in the permutation searchspace")
                }
            }

            let (absolute_difference, percentage_difference): (usize, f64) =
                HelperFunctions::calculate_differences(fitness, optimal_fitness, true); // should use minimize instead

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
                match *self.problem_instance {
                    ProblemInstances::TSP(_) => {
                        let mut tsp_instance_lock = state.tsp_instance.lock().unwrap();
                        *tsp_instance_lock = sol_lock.get_tsp_instance_nodes().clone();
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

            drop(cur_gen_lock);
            drop(fit_lock);
            drop(gen_lock);
            drop(sol_lock);
            drop(gen_data_lock);
        }
    }
}
