use std::{
    collections::VecDeque,
    sync::{mpsc, Arc, Mutex},
};

use ts_rs::TS;
use ws::{connect, CloseCode, Message};

use crate::{
    algorithms::end_conditions::EndConditions,
    computations::PermComputation,
    enumerators::{CrossOverFunction, MutateFunction},
    frontend_data::PermGenData,
    helper_functions::HelperFunctions,
    problems::{
        tsp::{
            perm::{population_tsp_perm::PopulationTSPPerm, tsp_solution_perm::TSPSolutionPerm},
            tsp_instance::Node,
        },
        Population, TSPSolution,
    },
    MessageState,
};

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct EAPermSetup {
    pub change_limit: usize,
    pub cross_method: String,
    pub ea_type: String,
    pub fitness_limit: usize,
    pub gen_count: usize,
    pub lambda: usize,
    pub mu: usize,
    pub mutate_method: String,
    pub time_limit: usize,
    pub file_path: String,
    pub local_computation: bool,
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
    path: String,
    pub local_computation: bool,
}

impl PermComputation for ComputationEAPerm {
    /// Takes no arguments.
    /// Creates offspring and then picks the best solutions out of both the offspring and the current generation to make a new generation.
    /// Finishes when an end condition is reached.
    fn run(
        &mut self,
        gen_data: &Arc<Mutex<VecDeque<PermGenData>>>,
        genes_data: &Arc<Mutex<Vec<Node>>>,
        next: &Arc<Mutex<u8>>,
        stop: &Arc<Mutex<bool>>,
    ) {
        let start_time = std::time::Instant::now();
        let mut sent_genes = false;
        let path: String = String::from(&self.path);
        let mut population =
            PopulationTSPPerm::new(self.mu, self.minimize, path, self.mutate_method.clone());
        population.calculate_fitness();
        let mut generations: Vec<usize> = vec![self.generation_count];
        let mut fitnesses: Vec<usize> = vec![population.get_fittest().get_fitness()];

        let mut transmitters = vec![];
        let mut receivers = vec![];
        let mut amount_of_threads: usize = std::thread::available_parallelism().unwrap().into();

        if self.local_computation {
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
                    let parents: Vec<TSPSolutionPerm>;
                    match received_solution {
                        Ok(vec) => parents = vec,
                        Err(_) => break,
                    }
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
            let stop_lock = stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }

            self.generation_count += 1;
            let offspring = Arc::new(Mutex::new(vec![]));

            // Determine how to compute solutions
            if self.local_computation {
                // Using local multithreading
                // Send set(s) of parents to each thread
                for i in 0..self.lambda {
                    let parents: Vec<TSPSolutionPerm> = population.select(2);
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
                connect("ws://127.0.0.1:5556", |out| {
                    let state = MessageState {
                        state: crate::AlgoStates::EAPermReq {
                            amount: self.lambda,
                            parents: population.select(2),
                            crossover_method: self.crossover_method.clone(),
                        },
                    };
                    let json = serde_json::to_string(&state).unwrap();
                    let _ = out.send(json);
                    let offspring = Arc::clone(&offspring);

                    move |msg: Message| {
                        let mut done = false;
                        if let Ok(text) = msg.into_text() {
                            match serde_json::from_str::<MessageState>(&text) {
                                Ok(status) => match status.state {
                                    crate::AlgoStates::TSPPermSols { sols } => {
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
            let mut new_population: Vec<TSPSolutionPerm> = vec![];
            for i in 0..self.mu {
                new_population.push(population.get_population()[i].clone());
            }
            population.set_population(new_population);
            population.calculate_fitness();

            if population.get_fittest().get_fitness() != fitnesses[fitnesses.len() - 1] {
                generations.push(self.generation_count);
                fitnesses.push(population.get_fittest().get_fitness());
            }

            let done: bool;
            if !self.end_conditions.end_condition_reached(
                self.generation_count,
                fitnesses[fitnesses.len() - 1],
                generations[generations.len() - 1],
            ) {
                done = false;
            } else {
                done = true
            }

            let generation = self.generation_count;
            let fitness = population.get_fittest().get_fitness();

            let mut solution = population.get_fittest().get_solution().clone();
            for gene in solution.iter_mut() {
                *gene += 1
            }
            let optimal_fitness: usize = population
                .get_fittest()
                .get_tsp_instance()
                .get_optimal_fitness();
            let (absolute_difference, percentage_difference): (usize, f64) =
                HelperFunctions::calculate_differences(fitness, optimal_fitness, self.minimize);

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
                *genes_data_lock = population.get_fittest().get_tsp_instance_nodes();
                drop(genes_data_lock);
                sent_genes = true;
            }

            drop(next_lock);

            gen_data_lock.push_back(data);

            drop(gen_data_lock);
        }
    }
}

impl ComputationEAPerm {
    /// Used to initialize an EA Computation.
    /// Takes eight arguments.
    /// mu: Amount of individuals in each generation.
    /// lambda: Amount of offspring produced in each generation.
    /// mutate_method_str: Name of a mutation method.
    /// crossover_method_str: Name of a crossover method.
    /// is_plus_ea: Whether or not it is (mu + lambda) EA. False means (mu, lambda) EA.
    /// minimize: Whether fitness should be minimized or maximized. True means lower fitnesses are better and false means higher fitnesses are better.
    /// end_conditions: An EndCondition object specifying when computation should terminate.
    /// path: A string with a path to a file containing information of a problem.
    pub fn new(
        mu: usize,
        lambda: usize,
        mutate_method_str: String,
        crossover_method_str: String,
        is_plus_ea: bool,
        minimize: bool,
        end_conditions: EndConditions,
        path: String,
        local_computation: bool,
    ) -> Self {
        let crossover_method: CrossOverFunction;
        match crossover_method_str.as_str() {
            "order" => crossover_method = CrossOverFunction::Order,
            "none" => crossover_method = CrossOverFunction::None,
            _ => crossover_method = CrossOverFunction::None,
        }
        Self {
            generation_count: 0,
            mu,
            lambda,
            mutate_method: HelperFunctions::string_to_mutate_enum(mutate_method_str),
            crossover_method,
            is_plus_ea,
            minimize,
            end_conditions,
            path,
            local_computation,
        }
    }
    /// Calls crossover_main with the parents given as argument and the crossover method of the object it's called upon.
    pub fn crossover(&self, parents: Vec<TSPSolutionPerm>) -> TSPSolutionPerm {
        ComputationEAPerm::crossover_main(parents, &self.crossover_method)
    }
    /// Performs crossover using the parents and crossover specified by the arguments.
    /// Takes two arguments.
    /// Can also be called using the method 'crossover' which only takes one argument but requires a ComputationEAPerm object.
    pub fn crossover_main(
        parents: Vec<TSPSolutionPerm>,
        crossover_method: &CrossOverFunction,
    ) -> TSPSolutionPerm {
        match crossover_method {
            CrossOverFunction::Order => {
                let parent_1 = &parents[0];
                let parent_2 = &parents[1];
                let amount_of_cities = parent_1.get_solution().len();
                let mut missing_numbers: Vec<usize> = vec![];
                let numbers: Vec<usize> = HelperFunctions::generate_numbers(2, amount_of_cities);
                // Create vector with all numbers in the order of parent_2 starting from j as it's the first index not meant to be copied from parent_1
                for i in 0..amount_of_cities {
                    missing_numbers.insert(
                        i,
                        parent_2.get_solution()[(numbers[1] + i) % amount_of_cities],
                    );
                }
                let mut offspring: TSPSolutionPerm = parent_1.clone();
                for i in (numbers[0] + 1)..numbers[1] {
                    let index: usize =
                        HelperFunctions::index_of(offspring.get_solution()[i], &missing_numbers);
                    missing_numbers.remove(index);
                }
                let mut index: usize = numbers[1];
                while missing_numbers.len() > 0 {
                    offspring
                        .set_solution_index(index % amount_of_cities, missing_numbers.remove(0));
                    index += 1;
                }
                offspring
            }
            CrossOverFunction::None => {
                let index: Vec<usize> = HelperFunctions::generate_numbers(1, parents.len());
                parents[index[0]].clone()
            }
        }
    }

    pub fn create_new_solution(
        parents: Vec<TSPSolutionPerm>,
        crossover_method: &CrossOverFunction,
    ) -> TSPSolutionPerm {
        let mut clone: TSPSolutionPerm =
            ComputationEAPerm::crossover_main(parents, &crossover_method);
        clone.mutate();
        clone.calculate_fitness();
        clone
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use bit_vec::BitVec;

    #[ignore]
    #[test]
    fn test_run_ea() {
        let mut bit_vec: BitVec = BitVec::from_elem(4, false);
        bit_vec.set(0, true);
        let end_conditions: EndConditions = EndConditions::new(bit_vec, 100000, 0, 0, 0, true);

        let mut _ea_computation: ComputationEAPerm = ComputationEAPerm::new(
            1,
            1,
            "exchange".to_string(),
            "".to_string(),
            true,
            true,
            end_conditions,
            "eil51.tsp".to_string(),
            true,
        );
        // ea_computation.run_ea();
    }
}
