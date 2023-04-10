#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

pub mod aco;
pub mod ea;
pub mod enumerators;
pub mod helper_functions;
pub mod problems;
pub mod sa;
pub mod traits;
pub mod tsp_parser;

use bit_vec::BitVec;
use ea::{
    computation_ea_bits::{ComputationEABits, EABitData},
    computation_ea_perm::{self, EAPermData},
    end_conditions_ea,
};
use sa::computation_sa_bits::ComputationSABits;
use std::sync::{Arc, Mutex};
use tauri::State;
use traits::*;
use ts_rs::TS;

struct EABitState(Arc<Mutex<EABitData>>);
struct EAPermState(Arc<Mutex<EAPermData>>);

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
struct EAPermSetup {
    change_limit: usize,
    cross_method: String,
    ea_type: String,
    fitness_limit: usize,
    gen_count: usize,
    lambda: usize,
    mu: usize,
    mutate_method: String,
    time_limit: usize,
    file_path: String,
}

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
struct EABenchSetup {
    mu: usize,
    lambda: usize,
    bitstr_size: usize,
    fitness_func: String,
    mutation_func: String,
    amount_of_runs: usize,
}

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
struct SABenchSetup {
    start_temperature: usize,
    cooling_schedule: String,
    bitstr_size: usize,
    fitness_func: String,
    mutation_func: String,
    mutation_probability: f64,
}

#[tauri::command]
fn setup_perm_ea(arc: State<EAPermState>, setup: EAPermSetup) {
    {
        let mut guard = arc.0.lock().unwrap();
        let init_perm: EAPermData = EAPermData {
            fitnesses: vec![],
            generations: vec![],
            done: false,
            genes: vec![],
            solution: vec![],
        };
        *guard = init_perm;
    }

    {
        let output: Arc<Mutex<EAPermData>> = arc.0.clone();
        std::thread::spawn(move || {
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
            let end_conditions = end_conditions_ea::EndConditions::new(
                bit_vec,
                setup.gen_count,
                setup.time_limit,
                setup.fitness_limit,
                setup.change_limit,
                true,
            );
            let mut ea = computation_ea_perm::ComputationEAPerm::new(
                setup.mu,
                setup.lambda,
                setup.mutate_method,
                setup.cross_method,
                true,
                end_conditions,
                setup.file_path,
            );
            ea.run(&output);
        });
    }
}

#[tauri::command]
fn setup_bit_ea(arc: State<EABitState>, setup: EABenchSetup) {
    {
        let mut guard = arc.0.lock().unwrap();
        let init_dat: EABitData = EABitData {
            bitstr_size: 0,
            solutions: vec![],
            optimal_sol: vec![],
            optimal_fit: 0,
            fitnesses: vec![],
            done: false,
            generations: vec![0; setup.amount_of_runs],
            begun_runs: vec![false; setup.amount_of_runs],
            finished_runs: vec![false; setup.amount_of_runs],
        };
        *guard = init_dat;
    }
    {
        // should handle the result on the following line for available_parallelism instead of unwrapping
        let constant: usize = 3;
        let mut amount_of_threads: usize = std::thread::available_parallelism().unwrap().into(); // (availabe_parallelism returns 8 for me?)
        amount_of_threads *= constant;
        if amount_of_threads > setup.amount_of_runs {
            amount_of_threads = setup.amount_of_runs;
        }
        let mut array_of_runs = vec![];
        for _ in 0..amount_of_threads {
            let arc: Arc<Mutex<EABitData>> = arc.0.clone();
            let setup_clone = setup.clone();
            array_of_runs.push(std::thread::spawn(move || {
                loop {
                    let mut found_unstarted_run: bool = false;
                    let mut index: usize;
                    {
                        let mut guard = arc.lock().unwrap();
                        index = guard.begun_runs.len();
                        for i in 0..guard.begun_runs.len() {
                            if !guard.begun_runs[i] {
                                found_unstarted_run = true;
                                index = i;
                                break;
                            }
                        }
                        if found_unstarted_run {
                            guard.begun_runs[index] = true;
                        } else {
                            break;
                        }
                    }
                    let mut ea: ComputationEABits = ComputationEABits::new(
                        setup_clone.mu,
                        setup_clone.lambda,
                        setup_clone.mutation_func.clone(),
                        0.05,
                        "Plus".to_string(),
                        setup_clone.bitstr_size,
                        setup_clone.fitness_func.clone(),
                    );
                    ea.set_index(index);
                    ea.run(&arc);
                }
            }));
        }
    }
}

#[tauri::command]
fn setup_bit_sa(arc: State<EABitState>, setup: SABenchSetup) {
    {
        let mut guard = arc.0.lock().unwrap();
        let init_dat: EABitData = EABitData {
            bitstr_size: 0,
            solutions: vec![],
            optimal_sol: vec![],
            optimal_fit: 0,
            fitnesses: vec![],
            done: false,
            generations: vec![],
            begun_runs: vec![],
            finished_runs: vec![],
        };
        *guard = init_dat;
    }
    {
        let arc: Arc<Mutex<EABitData>> = arc.0.clone();
        let mutation_probability: f64 = if setup.mutation_probability == 0. {
            1. / setup.bitstr_size as f64
        } else {
            setup.mutation_probability
        };
        std::thread::spawn(move || {
            let mut sa: ComputationSABits = ComputationSABits::new(
                setup.start_temperature,
                setup.cooling_schedule,
                setup.bitstr_size,
                setup.fitness_func,
                setup.mutation_func,
                mutation_probability,
            );
            sa.run(&arc);
        });
    }
}

#[tauri::command]
fn get_bit_ea(arc: State<EABitState>) -> EABitData {
    arc.0.lock().unwrap().clone()
}

#[tauri::command]
fn get_perm_ea(arc: State<EAPermState>) -> EAPermData {
    arc.0.lock().unwrap().clone()
}

fn main() {
    let init_ea_bit_data: EABitData = EABitData {
        bitstr_size: 0,
        solutions: vec![],
        optimal_sol: vec![],
        optimal_fit: 0,
        fitnesses: vec![],
        done: false,
        generations: vec![],
        begun_runs: vec![],
        finished_runs: vec![],
    };

    let init_ea_perm_data: EAPermData = EAPermData {
        fitnesses: vec![],
        generations: vec![],
        done: false,
        genes: vec![],
        solution: vec![],
    };

    tauri::Builder::default()
        .manage(EABitState(Arc::new(Mutex::new(init_ea_bit_data))))
        .manage(EAPermState(Arc::new(Mutex::new(init_ea_perm_data))))
        .invoke_handler(tauri::generate_handler![
            setup_bit_ea,
            get_bit_ea,
            setup_perm_ea,
            get_perm_ea,
            setup_bit_sa
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
