use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
};

use ts_rs::TS;
use ws::{connect, CloseCode, Message};

use crate::{
    algorithms::{aco::Pheromones, end_conditions::EndConditions},
    computations::PermComputation,
    enumerators::MMASTypes,
    frontend_data::PermGenData,
    helper_functions::HelperFunctions,
    problems::{
        tsp::{
            perm::tsp_solution_perm::TSPSolutionPerm,
            tsp_instance::{tsp_parser, Node, TSPInstance},
        },
        TSPSolution,
    },
    MessageState,
};

use super::pheromones_perm::PheromonesPerm;

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct MMASPermSetup {
    pub change_limit: usize,
    pub fitness_limit: usize,
    pub gen_count: usize,
    pub time_limit: usize,
    pub file_path: String,
    pub evaporation: f64,
    pub mmas_type_str: String,
    pub ants: usize,
    pub alpha: f64,
    pub beta: f64,
    pub local_computation: bool,
}

pub struct ComputationMMASPerm {
    current_generation: Arc<Mutex<usize>>,
    pheromones: Arc<Mutex<PheromonesPerm>>,
    mmas_type: Arc<MMASTypes>,
    solution: Arc<Mutex<TSPSolutionPerm>>,
    path: Arc<String>,
    ants: usize,
    alpha: Arc<f64>,
    beta: Arc<f64>,
    end_conditions: EndConditions,
    minimize: Arc<bool>,
    local_computation: bool,
}

impl ComputationMMASPerm {
    pub fn new(
        evaporation: f64,
        mmas_type_str: String,
        ants: usize,
        alpha: f64,
        beta: f64,
        path: String,
        end_conditions: EndConditions,
        minimize: bool,
        local_computation: bool,
    ) -> Self {
        let mmas_type: MMASTypes;
        match mmas_type_str.as_str() {
            "NonStar" => {
                mmas_type = MMASTypes::NonStar;
            }
            "Star" => {
                mmas_type = MMASTypes::Star;
            }
            _ => {
                mmas_type = MMASTypes::Star;
            }
        };

        // Get size of TSP problem (amount of cities)
        let tsp_instance: TSPInstance = tsp_parser(&path);
        let size = tsp_instance.matrix_dim;

        // Create initial pheromone table
        let mut pheromones: PheromonesPerm = PheromonesPerm::new(size, evaporation);

        // Construct first solution
        let mut solution: TSPSolutionPerm =
            TSPSolutionPerm::new_probs(&path, alpha, beta, &pheromones);
        solution.calculate_fitness();

        // Update pheromones
        pheromones.update(solution.get_solution().clone());

        Self {
            current_generation: Arc::new(Mutex::new(0)),
            pheromones: Arc::new(Mutex::new(pheromones)),
            mmas_type: Arc::new(mmas_type),
            solution: Arc::new(Mutex::new(solution)),
            path: Arc::new(path),
            ants,
            alpha: Arc::new(alpha),
            beta: Arc::new(beta),
            end_conditions,
            minimize: Arc::new(minimize),
            local_computation,
        }
    }

    pub fn create_new_solution(
        path: &str,
        alpha: f64,
        beta: f64,
        pheromones: &PheromonesPerm,
        sols: &mut Vec<TSPSolutionPerm>,
    ) {
        let mut sol = TSPSolutionPerm::new_probs(path, alpha, beta, pheromones);
        sol.calculate_fitness();
        sols.push(sol);
    }
}

impl PermComputation for ComputationMMASPerm {
    fn run(
        &mut self,
        gen_data: &Arc<Mutex<VecDeque<PermGenData>>>,
        genes_data: &Arc<Mutex<Vec<Node>>>,
        next: &Arc<Mutex<u8>>,
        stop: &Arc<Mutex<bool>>,
    ) {
        let start_time = std::time::Instant::now();
        let mut sent_genes = false;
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

        while !self.end_conditions.end_condition_reached(
            generation,
            fitness,
            last_generation_change,
        ) {
            // Check if the current run needs to be terminated now
            let stop_lock = stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }

            // Increment the generation counter
            let mut cur_gen_lock = self.current_generation.lock().unwrap();
            *cur_gen_lock += 1;
            drop(cur_gen_lock);

            let solutions_made = Arc::new(Mutex::<Vec<TSPSolutionPerm>>::new(vec![]));
            // Solutions that are found per generation
            let solutions = Arc::new(Mutex::<Vec<Vec<usize>>>::new(vec![]));

            // Determine how to compute solutions
            if self.local_computation {
                // Using local multithreading:
                let ants_left = Arc::new(Mutex::new(0));
                let mut handles: Vec<std::thread::JoinHandle<()>> = vec![];
                let mut amount_of_threads: usize =
                    std::thread::available_parallelism().unwrap().into();
                amount_of_threads *= 3;

                if amount_of_threads > self.ants {
                    amount_of_threads = self.ants;
                }

                // Create threads for handling the ants
                for _ in 0..amount_of_threads {
                    let ants = self.ants.clone();
                    let ants_left = Arc::clone(&ants_left);

                    let alpha = Arc::clone(&self.alpha);
                    let beta = Arc::clone(&self.beta);
                    let path = Arc::clone(&self.path);
                    let pheromones = Arc::clone(&self.pheromones);
                    let solutions_made = Arc::clone(&solutions_made);

                    let handle = std::thread::spawn(move || {
                        loop {
                            let mut ants_lock = ants_left.lock().unwrap();
                            if *ants_lock != ants {
                                *ants_lock += 1;
                                drop(ants_lock);

                                // Create new solution
                                let phero_lock = pheromones.lock().unwrap();
                                let mut solutions_made_lock = solutions_made.lock().unwrap();
                                ComputationMMASPerm::create_new_solution(
                                    &*path,
                                    *alpha,
                                    *beta,
                                    &phero_lock,
                                    &mut solutions_made_lock,
                                );
                                drop(solutions_made_lock);
                                drop(phero_lock);
                            } else {
                                drop(ants_lock);
                                break;
                            }
                        }
                    });
                    handles.push(handle);
                }
                for handle in handles {
                    handle.join().unwrap();
                }
            } else {
                // Using cluster
                connect("ws://127.0.0.1:5556", |out| {
                    let phero_lock = self.pheromones.lock().unwrap();
                    let state = MessageState {
                        state: crate::AlgoStates::MMASPermReq {
                            amount: self.ants,
                            path: String::from(&*self.path),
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

            let mut solutions_lock = solutions.lock().unwrap();
            solutions_lock.push(solution_lock.get_solution().clone());
            drop(fit_lock);
            drop(gen_lock);
            drop(cur_gen_lock);
            drop(solutions_lock);
            drop(solution_lock);

            // Update pheromones w.r.t best solution
            let solutions_lock = solutions.lock().unwrap();
            let mut phero_lock = self.pheromones.lock().unwrap();
            let t = solutions_lock.iter();
            for s in t {
                let r = s.to_owned();
                phero_lock.update(r);
            }
            drop(phero_lock);
            drop(solutions_lock);

            // Write data
            let done: bool;
            let cur_gen_lock = self.current_generation.lock().unwrap();
            let fit_lock = fitnesses.lock().unwrap();
            let gen_lock = generations.lock().unwrap();
            let sol_lock = self.solution.lock().unwrap();

            generation = *cur_gen_lock;
            fitness = fit_lock[fit_lock.len() - 1];
            last_generation_change = gen_lock[gen_lock.len() - 1];

            if !self.end_conditions.end_condition_reached(
                generation,
                fitness,
                last_generation_change,
            ) {
                done = false;
            } else {
                done = true
            }

            let mut solution = sol_lock.get_solution().clone();
            for gene in solution.iter_mut() {
                *gene += 1
            }
            let optimal_fitness: usize = sol_lock.get_tsp_instance().get_optimal_fitness();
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

            let next_lock = next.lock().unwrap();
            let mut gen_data_lock = gen_data.lock().unwrap();

            if !sent_genes {
                let mut genes_data_lock = genes_data.lock().unwrap();
                *genes_data_lock = sol_lock.get_tsp_instance_nodes().clone();
                drop(genes_data_lock);
                sent_genes = true;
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
