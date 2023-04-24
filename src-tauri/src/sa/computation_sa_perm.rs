use rand::Rng;
use std::sync::{Arc, Mutex};

use super::computation_sa_bits::CoolingSchedule;
use crate::ea::computation_ea_perm::EAPermData;
use crate::traits::TSPSolution;
use crate::{
    enumerators::MutateFunction, helper_functions::HelperFunctions,
    problems::tsp::permutation::tsp_solution_perm::TSPSolutionPerm, traits::Computation,
};

pub struct ComputationSAPerm {
    start_temperature: usize,
    cooling_schedule: CoolingSchedule,
    mutate_method: MutateFunction,
    minimize: bool,
    path: String,
    alpha: f64,
}

impl Computation<EAPermData> for ComputationSAPerm {
    /// Takes two Arcs as arguments.
    /// Starts the SA computation.
    /// Finishes when temperature reaches 0.
    fn run(&mut self, output: &Arc<Mutex<EAPermData>>, next: &Arc<Mutex<u8>>) {
        let start_time = std::time::Instant::now();
        let mut solution: TSPSolutionPerm =
            TSPSolutionPerm::new(&self.path.clone(), self.mutate_method.clone());
        solution.calculate_fitness();
        let m: usize = solution.get_tsp_instance_nodes().len();
        if self.start_temperature == 0 {
            self.start_temperature = m.pow(2);
        }
        if self.cooling_schedule == CoolingSchedule::Exponential {
            self.alpha = 1. - (1. / m as f64);
        }
        let euler: f64 = std::f64::consts::E;
        let mut temperature: f64 = self.start_temperature as f64;
        let mut temperatures: Vec<usize> = vec![temperature as usize];
        let mut fitnesses: Vec<usize> = vec![solution.get_fitness()];
        let end_temperature: f64 = 10_f64.powi(-20);
        let mut stop: bool = false;
        while temperature > end_temperature {
            if stop {
                break;
            }
            let mut new_solution: TSPSolutionPerm = solution.clone();
            new_solution.mutate();
            new_solution.calculate_fitness();

            if (self.minimize ^ (new_solution.get_fitness() > solution.get_fitness()))
                && new_solution.get_fitness() != fitnesses[fitnesses.len() - 1]
            {
                solution = new_solution;
                temperatures.push(temperature as usize);
                fitnesses.push(solution.get_fitness());
            } else {
                // Put fitnesses of the solutions into a vector and sort it to always get a positive difference
                let mut vec: Vec<usize> = vec![new_solution.get_fitness(), solution.get_fitness()];
                vec.sort();
                let diff: f64 = (vec[1] - vec[0]) as f64;

                let p: f64 = euler.powf(-diff / temperature);
                let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
                if r <= p {
                    solution = new_solution;
                    temperatures.push(temperature as usize);
                    fitnesses.push(solution.get_fitness());
                }
            }
            temperature = self.cool(temperature);
            let next_lock = next.lock().unwrap();
            let mut data_lock = output.lock().unwrap();
            drop(next_lock);
            if temperature <= end_temperature {
                data_lock.done = true
            }
            data_lock.generations = temperatures.clone();
            data_lock.fitnesses = fitnesses.clone();
            data_lock.genes = solution.get_tsp_instance_nodes();
            let mut sol = solution.get_solution().clone();
            for gene in sol.iter_mut() {
                *gene += 1
            }
            data_lock.solution = sol;
            data_lock.time_spent = start_time.elapsed().as_millis() as usize;
            stop = data_lock.stop;
            drop(data_lock)
        }
    }
}

impl ComputationSAPerm {
    /// Used to create a new SA Computation.
    /// Takes five arguments.
    /// start_temperature: Integer for start temperature.
    /// cooling_schedule_str: String corresponding to preset cooling schedules.
    /// mutate_method_str: String corresponding to preset mutation methods.
    /// minimize: True means lower fitness is better and false means higher fitness is better.
    /// path: A string with a path to a TSPLib file.
    pub fn new(
        start_temperature: usize,
        cooling_schedule_str: String,
        mutate_method_str: String,
        minimize: bool,
        path: String,
    ) -> Self {
        Self {
            start_temperature,
            cooling_schedule: HelperFunctions::string_to_cooling_enum(cooling_schedule_str),
            mutate_method: HelperFunctions::string_to_mutate_enum(mutate_method_str),
            minimize,
            path,
            alpha: 0.,
        }
    }
    pub fn cool(&self, temperature: f64) -> f64 {
        match self.cooling_schedule {
            CoolingSchedule::Linear => return temperature - 1.,
            CoolingSchedule::Exponential => return temperature * self.alpha,
        }
    }
}
