use std::sync::{Arc, Mutex};

use crate::{
    ea::{computation_ea_perm::EAPermData, end_conditions_ea::EndConditions},
    enumerators::MMASTypes,
    problems::tsp::permutation::tsp_solution_perm::TSPSolutionPerm,
    traits::{Computation, TSPSolution},
    tsp_parser::{tsp_parser, TSPInstance},
};

use super::pheromones_perm::Pheromones;

pub struct ComputationACOPerm {
    current_generation: usize,
    pheromones: Pheromones,
    mmas_type: MMASTypes,
    solution: TSPSolutionPerm,
    path: String,
    alpha: f64,
    beta: f64,
    end_conditions: EndConditions,
}

impl ComputationACOPerm {
    pub fn new(
        evaporation: f64,
        mmas_type_str: String,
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
            current_generation: 0,
            pheromones,
            mmas_type,
            solution,
            path,
            alpha,
            beta,
            end_conditions,
        }
    }
}

impl Computation<EAPermData> for ComputationACOPerm {
    fn run(&mut self, data: &Arc<Mutex<EAPermData>>, next: &Arc<Mutex<u8>>) {
        let mut generations: Vec<usize> = vec![self.current_generation];
        let mut fitnesses: Vec<usize> = vec![self.solution.get_fitness()];

        while !self.end_conditions.end_condition_reached(
            self.current_generation,
            fitnesses[fitnesses.len() - 1],
            generations[generations.len() - 1],
        ) {
            self.current_generation += 1;

            // Create new solution
            let mut new_sol: TSPSolutionPerm =
                TSPSolutionPerm::new_probs(&self.path, self.alpha, self.beta, &self.pheromones);
            new_sol.calculate_fitness();

            // Compare fitness and save best
            let mut new_sol_chosen = false;
            match self.mmas_type {
                MMASTypes::NonStar => {
                    if new_sol.get_fitness() <= self.solution.get_fitness() {
                        self.solution = new_sol;
                        new_sol_chosen = true;
                    }
                }
                MMASTypes::Star => {
                    if new_sol.get_fitness() < self.solution.get_fitness() {
                        self.solution = new_sol;
                        new_sol_chosen = true;
                    }
                }
            }
            if new_sol_chosen {
                generations.insert(generations.len(), self.current_generation);
                fitnesses.insert(fitnesses.len(), self.solution.get_fitness());
            }

            // Update pheromones w.r.t best solution
            self.pheromones.update(self.solution.get_solution().clone());

            // Write data
            let next_lock = next.lock().unwrap();
            let mut data_lock = data.lock().unwrap();
            drop(next_lock);
            if !self.end_conditions.end_condition_reached(
                self.current_generation,
                fitnesses[fitnesses.len() - 1],
                generations[generations.len() - 1],
            ) {
                data_lock.done = false;
            } else {
                data_lock.done = true
            }
            data_lock.generations = generations.clone();
            data_lock.fitnesses = fitnesses.clone();
            data_lock.genes = self.solution.get_tsp_instance_nodes().clone();
            let mut sol = self.solution.get_solution().clone();
            for gene in sol.iter_mut() {
                *gene += 1
            }
            data_lock.solution = sol;
            drop(data_lock);
        }
    }
}
