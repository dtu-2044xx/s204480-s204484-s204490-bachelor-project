// File written by Peter (s204484)
use crate::{
    algorithms::{Computation, Setup},
    communication::{PermGenData, PermState},
    enumerators::{CoolingSchedule, MutateFunction, PermSetupEnum},
    helper_functions::{calculate_differences, string_to_cooling_enum, string_to_mutate_enum},
    problems::{tsp_instance::TSPInstance, Instance, ProblemInstances},
    searchspace::{perm_solution::PermSolution, Solution},
};
use rand::Rng;
use serde::{Deserialize, Serialize};
use std::f64::consts::E;
use std::time::Instant;
use ts_rs::TS;

use super::cool;

/// Used to create a new SA Computation.
#[derive(Clone, Debug, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SAPermSetup {
    /// Float for start temperature.
    pub start_temperature: f64,
    /// String corresponding to preset cooling schedules.
    pub cooling_schedule: String,
    /// String corresponding to preset mutation methods.
    pub mutation_method: String,
    /// A string with a path to a TSPLib file.
    pub file_path: String,
    // Indicates if deterministic search should be performed when reaching an end condition
    pub deterministic_search: bool,
    /// How many runs should be started in parallel
    pub amount_of_runs: usize,
    /// The type of problem to be solved
    pub problem_type: String,
}

impl Setup<PermSetupEnum> for SAPermSetup {
    fn get_setup_obj(self) -> PermSetupEnum {
        PermSetupEnum::SAPermSetup(self)
    }

    fn get_amount_of_runs(self) -> usize {
        self.amount_of_runs
    }
}

/// Represents an object that computes SA with bitstrings
#[derive(Debug)]
pub struct ComputationSAPerm {
    /// The temperature's initial value
    start_temperature: f64,
    /// The cooling schedule that should be used
    cooling_schedule: CoolingSchedule,
    /// The mutation function that should be used
    mutate_function: MutateFunction,
    /// Determines if the fitness value should be minimzed or maximized
    minimize: bool,
    /// Determines if the last solution made should be subjected to DLS
    deterministic_search: bool,
    /// Vector with constants used in the utilized cooling schedule
    cooling_constants: Vec<f64>,
    /// The run's index, used for when multiple runs are executed in parallel
    index: usize,
    /// The problem the algoritm needs to solve
    problem_instance: ProblemInstances,
    /// Used to keep track of when the computation object was created so CPU time can be calculated
    start_time: Instant,
}

impl Computation<PermState> for ComputationSAPerm {
    /// Runs the algorithm and stores results in the given `PermState` variable
    fn run(&mut self, state: &PermState) {
        // Create first solution
        let mut solution: PermSolution;
        match self.problem_instance.clone() {
            ProblemInstances::TSP(tsp_instance) => {
                solution = PermSolution::new(
                    ProblemInstances::TSP(tsp_instance),
                    self.mutate_function.clone(),
                );
            }
            ProblemInstances::Benchmark => {
                panic!("Benchmark problems are not supported in the permutation searchspace")
            }
            ProblemInstances::KS(_) => {
                panic!("Knapsack problem is not supported in the permutation searchspace")
            }
        }
        solution.calculate_fitness();

        // Optionally save some immutable data to the state variable
        match self.problem_instance {
            ProblemInstances::TSP(_) => {
                // TSP needs to save its graph nodes
                let mut tsp_instance_lock = state.nodes.lock().unwrap();
                *tsp_instance_lock = solution.get_instance_graph_nodes();
                drop(tsp_instance_lock);
            }
            ProblemInstances::Benchmark => {
                panic!("Benchmark problem is not supported in the permutation searchspace")
            }
            ProblemInstances::KS(_) => {
                panic!("Benchmark problem is not supported in the permutation searchspace")
            }
        }

        let mut temperature: f64 = self.start_temperature;
        let end_temperature: f64 = 10_f64.powi(-20);
        let mut generation: usize = 1;

        while temperature > end_temperature {
            // Check if the current run needs to be terminated now
            let stop_lock = state.stop.lock().unwrap();
            let stop_value = *stop_lock;
            drop(stop_lock);
            if stop_value {
                break;
            }

            // Create new solution
            let mut new_solution: PermSolution = solution.clone();
            new_solution.mutate();

            // Determine if new solution should be kept for next generation
            if (self.minimize ^ (new_solution.get_fitness() > solution.get_fitness()))
                || new_solution.get_fitness() == solution.get_fitness()
            {
                solution = new_solution;
            } else {
                // If the new solution is worse, determine if it should still be used based on current temperature
                let mut difference: f64 = new_solution.get_fitness() - solution.get_fitness();
                if difference < 0. {
                    difference *= -1.;
                }
                let probability_to_accept: f64 = E.powf(-difference / temperature);
                let random_number: f64 = rand::thread_rng().gen_range(0.0..1.0);
                if random_number <= probability_to_accept {
                    solution = new_solution;
                }
            }

            let mut done: bool;
            let next_temperature: f64 =
                cool(temperature, &self.cooling_schedule, &self.cooling_constants);
            // Check if this is the last generation
            if next_temperature <= end_temperature {
                done = true;
                // Check if DLS should be used
                if self.deterministic_search {
                    let original_fitness_function: MutateFunction =
                        solution.get_mutation_function();
                    solution.set_mutation_function(MutateFunction::DeterministicLocalSearch);
                    loop {
                        let fitness: f64 = solution.get_fitness();
                        solution.mutate();
                        if solution.get_fitness() == fitness {
                            break;
                        }
                    }
                    solution.set_mutation_function(original_fitness_function);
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

            let fitness: f64 = solution.get_fitness();
            let mut solution_u8 = solution.get_solution().clone();
            for node_index in solution_u8.iter_mut() {
                // Convert indices from 0-index to 1-index
                *node_index += 1.
            }
            multi_lock.measurements[self.index] = fitness;
            multi_lock.solutions[self.index] = solution_u8.clone();
            multi_lock.done = done;
            multi_lock.time_spent = self.start_time.elapsed().as_millis() as usize;
            drop(multi_lock);

            let optimal_fitness: f64;
            let problem: ProblemInstances = solution.get_prob_instance().clone();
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
                measurement: fitness,
                solution: solution_u8,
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
            temperature = next_temperature;
            generation += 1;
        }
    }
}

impl ComputationSAPerm {
    /// Given a `SAPermSetup` object a `ComputationSAPerm` object is returned with the desired parameters
    pub fn new(setup: SAPermSetup) -> Self {
        let cooling_schedule: CoolingSchedule = string_to_cooling_enum(setup.cooling_schedule);
        // Define the problem instance and needed constants
        let mut start_temperature: f64 = setup.start_temperature;
        let mut cooling_constants: Vec<f64> = vec![];
        let problem_instance: ProblemInstances;
        match setup.problem_type.as_str() {
            "tsp" => {
                let tsp_instance: TSPInstance = TSPInstance::parse(&setup.file_path);
                let node_count: usize = tsp_instance.get_matrix_dim();
                // Set start temperature if it's 0
                if start_temperature == 0. {
                    start_temperature = node_count.pow(2) as f64;
                }
                // Set the cooling constants the utilized cooling schedule uses
                match cooling_schedule {
                    // Linear cooling uses no constants
                    CoolingSchedule::Linear => {}
                    // If utilizing exponential cooling, add the alpha value
                    CoolingSchedule::Exponential => {
                        cooling_constants.push(1. - (1. / node_count as f64))
                    }
                }
                problem_instance = ProblemInstances::TSP(tsp_instance);
            }
            _ => panic!("Unknown problem type"),
        };

        Self {
            start_temperature,
            cooling_schedule,
            mutate_function: string_to_mutate_enum(setup.mutation_method),
            minimize: true,
            deterministic_search: setup.deterministic_search,
            cooling_constants,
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
}

#[cfg(test)]
mod tests {
    use std::{
        collections::VecDeque,
        sync::{Arc, Mutex},
    };

    use crate::communication::PermMultiData;

    use super::*;

    #[test]
    fn test_run() {
        let setup = SAPermSetup {
            deterministic_search: false,
            amount_of_runs: 1,
            problem_type: "tsp".to_string(),
            cooling_schedule: "exponential".to_string(),
            file_path: "tsp_test.txt".to_string(),
            mutation_method: "2-opt".to_string(),
            start_temperature: 0.,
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
        };
        let mut sa = ComputationSAPerm::new(setup);
        sa.run(&perm_state);
        let gen_data_lock = perm_state.gen_data.lock().unwrap();
        // Check if the desired amount of generations were made
        assert_eq!(gen_data_lock.len(), 170);
        // Check if the solution consist of four cities
        assert_eq!(gen_data_lock.back().unwrap().solution.len(), 4);
        // Check if the solution has each city's index. Together with the previous assert this we have also checked that each city only appears once in the solution
        for i in 1..=4 {
            assert!(gen_data_lock.back().unwrap().solution.contains(&(i as f64)));
        }
    }
}
