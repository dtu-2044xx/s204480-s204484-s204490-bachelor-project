use std::sync::{Arc, Mutex};

use rand::Rng;
use tauri::Window;
use ts_rs::TS;

use crate::{
    communication::{PermGenData, PermState},
    computations::{PermComputation, PermSetup, PermSetupEnum},
    enumerators::MutateFunction,
    helper_functions::{calculate_differences, string_to_cooling_enum, string_to_mutate_enum},
    problems::{tsp_instance::TSPInstance, Instance, ProblemInstances},
    searchspace::{perm_solution::PermSolution, Solution},
};

use super::computation_sa_bits::CoolingSchedule;

/// Used to create a new SA Computation.
#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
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

impl PermSetup for SAPermSetup {
    fn get_setup_obj(self) -> PermSetupEnum {
        PermSetupEnum::SAPermSetup(self)
    }

    fn get_amount_of_runs(self) -> usize {
        self.amount_of_runs
    }
}

pub struct ComputationSAPerm {
    start_temperature: f64,
    cooling_schedule: CoolingSchedule,
    mutate_method: MutateFunction,
    minimize: bool,
    deterministic_search: bool,
    alpha: f64,
    index: usize,
    problem_instance: ProblemInstances,
}

impl PermComputation for ComputationSAPerm {
    /// Takes two Arcs as arguments.
    /// Starts the SA computation.
    /// Finishes when temperature reaches 0.
    fn run(&mut self, state: &PermState, window: &Arc<Mutex<Window>>) {
        let start_time = std::time::Instant::now();
        let mut sent_immutable_data = false;
        let mut solution: PermSolution;
        match self.problem_instance.clone() {
            ProblemInstances::TSP(tsp_instance) => {
                solution = PermSolution::new(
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
        solution.calculate_fitness();
        let m: usize = solution.get_instance_graph_nodes().len();
        if self.start_temperature == 0. {
            self.start_temperature = m.pow(2) as f64;
        }
        if self.cooling_schedule == CoolingSchedule::Exponential {
            self.alpha = 1. - (1. / m as f64);
        }
        let euler: f64 = std::f64::consts::E;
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

            let mut new_solution: PermSolution = solution.clone();
            new_solution.mutate();
            new_solution.calculate_fitness();

            if (self.minimize ^ (new_solution.get_fitness() > solution.get_fitness()))
                || new_solution.get_fitness() == solution.get_fitness()
            {
                solution = new_solution;
            } else {
                let mut diff: f64 = new_solution.get_fitness() - solution.get_fitness();
                if diff < 0. {
                    diff *= -1.;
                }
                let p: f64 = euler.powf(-diff / temperature);
                let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
                if r <= p {
                    solution = new_solution;
                }
            }

            let mut done: bool;
            if self.cool(temperature) <= end_temperature {
                done = true;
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
            // let generation: usize = temperature as usize;
            let fitness = solution.get_fitness();
            let mut solution_u8 = solution.get_solution().clone();
            for gene in solution_u8.iter_mut() {
                *gene += 1.
            }
            multi_lock.measurements[self.index] = fitness;
            multi_lock.solutions[self.index] = solution_u8.clone();
            multi_lock.done = done;
            multi_lock.time_spent = start_time.elapsed().as_millis() as usize;
            drop(multi_lock);

            let optimal_fitness: f64;
            let problem = solution.get_prob_instance().clone();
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
                solution: solution_u8,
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
                sent_immutable_data = true;
            }
            drop(next_lock);
            gen_data_lock.push_back(data);
            drop(gen_data_lock);

            temperature = self.cool(temperature);
            generation += 1;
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

impl ComputationSAPerm {
    pub fn new(setup: SAPermSetup) -> Self {
        let problem_instance: ProblemInstances = match setup.problem_type.as_str() {
            "tsp" => ProblemInstances::TSP(TSPInstance::parse(&setup.file_path)),
            _ => panic!("Unknown problem type"),
        };
        Self {
            start_temperature: setup.start_temperature,
            cooling_schedule: string_to_cooling_enum(setup.cooling_schedule),
            mutate_method: string_to_mutate_enum(setup.mutation_method),
            minimize: true,
            deterministic_search: setup.deterministic_search,
            alpha: 0.,
            index: 0,
            problem_instance,
        }
    }
    pub fn cool(&self, temperature: f64) -> f64 {
        match self.cooling_schedule {
            CoolingSchedule::Linear => temperature - 1.,
            CoolingSchedule::Exponential => temperature * self.alpha,
        }
    }

    pub fn set_index(&mut self, index: usize) {
        self.index = index;
    }
}
