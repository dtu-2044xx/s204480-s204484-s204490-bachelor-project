use std::{
    sync::{Arc, Mutex},
    vec,
};

use crate::{
    ea::{computation_ea_perm::EAPermData, end_conditions_ea::EndConditions},
    enumerators::MMASTypes,
    problems::tsp::permutation::tsp_solution_perm::TSPSolutionPerm,
    traits::{Computation, TSPSolution},
    tsp_parser::{tsp_parser, TSPInstance},
};

use super::pheromones_perm::Pheromones;

pub struct ComputationACOPerm {
    current_generation: Arc<Mutex<usize>>,
    pheromones: Arc<Mutex<Pheromones>>,
    mmas_type: Arc<MMASTypes>,
    solution: Arc<Mutex<TSPSolutionPerm>>,
    path: Arc<String>,
    ants: usize,
    alpha: Arc<f64>,
    beta: Arc<f64>,
    end_conditions: EndConditions,
}

impl ComputationACOPerm {
    pub fn new(
        evaporation: f64,
        mmas_type_str: String,
        ants: usize,
        alpha: f64,
        beta: f64,
        path: String,
        end_conditions: EndConditions,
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
        let mut pheromones: Pheromones = Pheromones::new(size, evaporation);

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
        }
    }
}

impl Computation<EAPermData> for ComputationACOPerm {
    fn run(&mut self, data: &Arc<Mutex<EAPermData>>, next: &Arc<Mutex<u8>>) {
        let start_time = std::time::Instant::now();
        let cur_gen_lock = self.current_generation.lock().unwrap();
        let generations = Arc::new(Mutex::new(vec![*cur_gen_lock]));

        let sol_lock = self.solution.lock().unwrap();
        let fitnesses = Arc::new(Mutex::new(vec![sol_lock.get_fitness()]));
        drop(sol_lock);

        let fit_lock = fitnesses.lock().unwrap();
        let gen_lock = generations.lock().unwrap();

        let mut generation_count = *cur_gen_lock;
        let mut best_current_fitness = fit_lock[fit_lock.len() - 1];
        let mut last_generation_change = gen_lock[gen_lock.len() - 1];

        let mut stop = false;

        drop(fit_lock);
        drop(gen_lock);
        drop(cur_gen_lock);

        while !self.end_conditions.end_condition_reached(
            generation_count,
            best_current_fitness,
            last_generation_change,
        ) {
            if stop {
                break;
            }

            let mut cur_gen_lock = self.current_generation.lock().unwrap();
            *cur_gen_lock += 1;
            drop(cur_gen_lock);

            let ants_left = Arc::new(Mutex::new(0));
            // Solutions that are found per generation
            let solutions = Arc::new(Mutex::<Vec<Vec<usize>>>::new(vec![]));
            let mut handles = vec![];
            let mut amount_of_threads: usize = std::thread::available_parallelism().unwrap().into();
            amount_of_threads *= 3;

            if amount_of_threads > self.ants {
                amount_of_threads = self.ants;
            }

            // Indicate if the current generation has found a better solution, compared to the previous generation
            let sol_inserted = Arc::new(Mutex::new(false));

            // Create threads for handling the ants
            for _ in 0..amount_of_threads {
                let ants = self.ants.clone();
                let ants_left = Arc::clone(&ants_left);

                let alpha = Arc::clone(&self.alpha);
                let beta = Arc::clone(&self.beta);
                let path = Arc::clone(&self.path);
                let mmas_type = Arc::clone(&self.mmas_type);
                let pheromones = Arc::clone(&self.pheromones);
                let solution = Arc::clone(&self.solution);
                let solutions = Arc::clone(&solutions);
                let generations = Arc::clone(&generations);
                let fitnesses = Arc::clone(&fitnesses);
                let current_generation = Arc::clone(&self.current_generation);
                let sol_inserted = Arc::clone(&sol_inserted);

                let handle = std::thread::spawn(move || {
                    loop {
                        let mut ants_lock = ants_left.lock().unwrap();
                        if *ants_lock != ants {
                            *ants_lock += 1;
                            drop(ants_lock);

                            // Create new solution
                            let phero_lock = pheromones.lock().unwrap();
                            let mut new_sol: TSPSolutionPerm =
                                TSPSolutionPerm::new_probs(&*path, *alpha, *beta, &phero_lock);
                            new_sol.calculate_fitness();
                            drop(phero_lock);

                            // Compare fitness and save best
                            let mut solution_lock = solution.lock().unwrap();
                            let mut new_sol_chosen = false;
                            match *mmas_type {
                                MMASTypes::NonStar => {
                                    if new_sol.get_fitness() <= solution_lock.get_fitness() {
                                        *solution_lock = new_sol;
                                        new_sol_chosen = true;
                                    }
                                }
                                MMASTypes::Star => {
                                    if new_sol.get_fitness() < solution_lock.get_fitness() {
                                        *solution_lock = new_sol;
                                        new_sol_chosen = true;
                                    }
                                }
                            }

                            let mut fit_lock = fitnesses.lock().unwrap();
                            let mut gen_lock = generations.lock().unwrap();
                            let cur_gen_lock = current_generation.lock().unwrap();

                            // If a better solution has been found, it needs to be saved, so that the other ants/threads can also see it
                            if new_sol_chosen {
                                let mut sol_inserted_lock = sol_inserted.lock().unwrap();

                                // If a solution has already been added this generation, then it has to be removed, so that the better solution can be saved at its index
                                if *sol_inserted_lock {
                                    gen_lock.pop().unwrap();
                                    fit_lock.pop().unwrap();
                                }

                                let gen_l = gen_lock.len();
                                let fit_l = fit_lock.len();

                                gen_lock.insert(gen_l, *cur_gen_lock);
                                fit_lock.insert(fit_l, solution_lock.get_fitness());

                                *sol_inserted_lock = true;
                                drop(sol_inserted_lock);
                            }

                            let mut solutions_lock = solutions.lock().unwrap();
                            solutions_lock.push(solution_lock.get_solution().clone());
                            drop(fit_lock);
                            drop(gen_lock);
                            drop(cur_gen_lock);
                            drop(solutions_lock);
                            drop(solution_lock);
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
            let next_lock = next.lock().unwrap();
            let mut data_lock = data.lock().unwrap();
            drop(next_lock);

            let cur_gen_lock = self.current_generation.lock().unwrap();
            let fit_lock = fitnesses.lock().unwrap();
            let gen_lock = generations.lock().unwrap();
            let sol_lock = self.solution.lock().unwrap();

            generation_count = *cur_gen_lock;
            best_current_fitness = fit_lock[fit_lock.len() - 1];
            last_generation_change = gen_lock[gen_lock.len() - 1];

            if !self.end_conditions.end_condition_reached(
                generation_count,
                best_current_fitness,
                last_generation_change,
            ) {
                data_lock.done = false;
            } else {
                data_lock.done = true
            }
            data_lock.generations = gen_lock.clone();
            data_lock.fitnesses = fit_lock.clone();
            data_lock.genes = sol_lock.get_tsp_instance_nodes().clone();
            let mut sol = sol_lock.get_solution().clone();
            for gene in sol.iter_mut() {
                *gene += 1
            }
            data_lock.solution = sol;
            data_lock.time_spent = start_time.elapsed().as_millis() as usize;
            stop = data_lock.stop;
            drop(cur_gen_lock);
            drop(fit_lock);
            drop(gen_lock);
            drop(sol_lock);
            drop(data_lock);
        }
    }
}
