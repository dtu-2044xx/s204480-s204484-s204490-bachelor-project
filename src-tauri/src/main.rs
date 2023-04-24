#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

pub mod aco;
pub mod ea;
pub mod enumerators;
pub mod frontend_data;
pub mod helper_functions;
pub mod problems;
pub mod sa;
pub mod traits;
pub mod tsp_parser;

use aco::{computation_aco_bits::ComputationACOBits, computation_aco_perm::ComputationACOPerm};
use bit_vec::BitVec;
use ea::{
    computation_ea_bits::{ComputationEABits, EABitData},
    computation_ea_perm::{self, EAPermData},
    end_conditions_ea,
};
use frontend_data::{BitGenData, BitMultiData, BitState, PermGenData, PermState};
use sa::{
    computation_sa_bits::ComputationSABits,
    computation_sa_perm::{self, ComputationSAPerm},
};
use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
};
use tauri::State;
use traits::*;
use ts_rs::TS;
use tsp_parser::Node;

struct EABitState(Arc<Mutex<EABitData>>, Arc<Mutex<u8>>);
struct EAPermState(Arc<Mutex<EAPermData>>, Arc<Mutex<u8>>);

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
struct SAPermSetup {
    start_temperature: usize,
    cooling_schedule: String,
    mutation_method: String,
    file_path: String,
}

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
struct ACOPermSetup {
    change_limit: usize,
    fitness_limit: usize,
    gen_count: usize,
    time_limit: usize,
    file_path: String,
    evaporation: f64,
    mmas_type_str: String,
    ants: usize,
    alpha: f64,
    beta: f64,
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
    amount_of_runs: usize,
}

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
struct ACOBenchSetup {
    evaporation: f64,
    bitstr_size: usize,
    mmas_type_str: String,
    fitness_func_str: String,
    amount_of_runs: usize,
}

#[tauri::command]
fn setup_perm_ea(arc: State<PermState>, setup: EAPermSetup) {
    {
        let mut gen_data_lock = arc.0.lock().unwrap();
        let mut genes_data_lock = arc.1.lock().unwrap();
        let mut stop_lock = arc.3.lock().unwrap();

        *gen_data_lock = VecDeque::new();
        *genes_data_lock = vec![];
        *stop_lock = false;
    }

    {
        let gen_data = arc.0.clone();
        let genes_data = arc.1.clone();
        let next: Arc<Mutex<u8>> = arc.2.clone();
        let stop = arc.3.clone();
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
                setup.ea_type == "+",
                true,
                end_conditions,
                setup.file_path,
            );
            ea.run(&gen_data, &genes_data, &next, &stop);
        });
    }
}

#[tauri::command]
fn setup_perm_sa(arc: State<PermState>, setup: SAPermSetup) {
    {
        let mut gen_data_lock = arc.0.lock().unwrap();
        let mut genes_data_lock = arc.1.lock().unwrap();
        let mut stop_lock = arc.3.lock().unwrap();

        *gen_data_lock = VecDeque::new();
        *genes_data_lock = vec![];
        *stop_lock = false;
    }

    {
        let gen_data = arc.0.clone();
        let genes_data = arc.1.clone();
        let next: Arc<Mutex<u8>> = arc.2.clone();
        let stop = arc.3.clone();
        std::thread::spawn(move || {
            let mut sa: ComputationSAPerm = computation_sa_perm::ComputationSAPerm::new(
                setup.start_temperature,
                setup.cooling_schedule,
                setup.mutation_method,
                true,
                setup.file_path,
            );
            sa.run(&gen_data, &genes_data, &next, &stop);
        });
    }
}

#[tauri::command]
fn setup_perm_aco(arc: State<PermState>, setup: ACOPermSetup) {
    {
        let mut gen_data_lock = arc.0.lock().unwrap();
        let mut genes_data_lock = arc.1.lock().unwrap();
        let mut stop_lock = arc.3.lock().unwrap();

        *gen_data_lock = VecDeque::new();
        *genes_data_lock = vec![];
        *stop_lock = false;
    }

    {
        let gen_data = arc.0.clone();
        let genes_data = arc.1.clone();
        let next: Arc<Mutex<u8>> = arc.2.clone();
        let stop = arc.3.clone();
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
            let mut aco: ComputationACOPerm = ComputationACOPerm::new(
                setup.evaporation,
                setup.mmas_type_str,
                setup.ants,
                setup.alpha,
                setup.beta,
                setup.file_path,
                end_conditions,
            );
            aco.run(&gen_data, &genes_data, &next, &stop);
        });
    }
}

#[tauri::command]
fn setup_bit_ea(arc: State<BitState>, setup: EABenchSetup) {
    {
        let mut gen_data_lock = arc.0.lock().unwrap();
        let mut bitstr_size_front_lock = arc.1.lock().unwrap();
        let mut stop_lock = arc.3.lock().unwrap();
        let mut multi_lock = arc.4.lock().unwrap();

        *gen_data_lock = vec![];
        *bitstr_size_front_lock = 0;
        *stop_lock = false;
        let init: BitMultiData = BitMultiData {
            generations: vec![0; setup.amount_of_runs],
            begun_runs: vec![false; setup.amount_of_runs],
            finished_runs: vec![false; setup.amount_of_runs],
            done: false,
            time_spent: 0,
        };
        *multi_lock = init;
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
            let gen_data = arc.0.clone();
            let bitstr_size_front = arc.1.clone();
            let next = arc.2.clone();
            let stop = arc.3.clone();
            let multi = arc.4.clone();
            let setup_clone = setup.clone();
            array_of_runs.push(std::thread::spawn(move || loop {
                let mut found_unstarted_run: bool = false;
                let mut index: usize;

                let next_lock = next.lock().unwrap();
                let mut multi_lock = multi.lock().unwrap();
                drop(next_lock);
                index = multi_lock.begun_runs.len();
                for i in 0..multi_lock.begun_runs.len() {
                    if !multi_lock.begun_runs[i] {
                        found_unstarted_run = true;
                        index = i;
                        break;
                    }
                }
                if found_unstarted_run {
                    multi_lock.begun_runs[index] = true;
                } else {
                    break;
                }
                drop(multi_lock);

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
                ea.run(&gen_data, &bitstr_size_front, &next, &stop, &multi);
            }));
        }
    }
}

#[tauri::command]
fn setup_bit_aco(arc: State<BitState>, setup: ACOBenchSetup) {
    {
        let mut gen_data_lock = arc.0.lock().unwrap();
        let mut bitstr_size_front_lock = arc.1.lock().unwrap();
        let mut stop_lock = arc.3.lock().unwrap();
        let mut multi_lock = arc.4.lock().unwrap();

        *gen_data_lock = vec![];
        *bitstr_size_front_lock = 0;
        *stop_lock = false;
        let init: BitMultiData = BitMultiData {
            generations: vec![0; setup.amount_of_runs],
            begun_runs: vec![false; setup.amount_of_runs],
            finished_runs: vec![false; setup.amount_of_runs],
            done: false,
            time_spent: 0,
        };
        *multi_lock = init;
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
            let gen_data = arc.0.clone();
            let bitstr_size_front = arc.1.clone();
            let next = arc.2.clone();
            let stop = arc.3.clone();
            let multi = arc.4.clone();
            let setup_clone = setup.clone();
            array_of_runs.push(std::thread::spawn(move || loop {
                let mut found_unstarted_run: bool = false;
                let mut index: usize;

                let next_lock = next.lock().unwrap();
                let mut multi_lock = multi.lock().unwrap();
                drop(next_lock);
                index = multi_lock.begun_runs.len();
                for i in 0..multi_lock.begun_runs.len() {
                    if !multi_lock.begun_runs[i] {
                        found_unstarted_run = true;
                        index = i;
                        break;
                    }
                }
                if found_unstarted_run {
                    multi_lock.begun_runs[index] = true;
                } else {
                    break;
                }
                drop(multi_lock);

                let mut aco: ComputationACOBits = ComputationACOBits::new(
                    setup_clone.evaporation,
                    setup_clone.bitstr_size,
                    setup_clone.mmas_type_str.clone(),
                    setup_clone.fitness_func_str.clone(),
                );
                aco.set_index(index);
                aco.run(&gen_data, &bitstr_size_front, &next, &stop, &multi);
            }));
        }
    }
}

#[tauri::command]
fn setup_bit_sa(arc: State<BitState>, setup: SABenchSetup) {
    {
        let mut gen_data_lock = arc.0.lock().unwrap();
        let mut bitstr_size_front_lock = arc.1.lock().unwrap();
        let mut stop_lock = arc.3.lock().unwrap();
        let mut multi_lock = arc.4.lock().unwrap();

        *gen_data_lock = vec![];
        *bitstr_size_front_lock = 0;
        *stop_lock = false;
        let init: BitMultiData = BitMultiData {
            generations: vec![0; setup.amount_of_runs],
            begun_runs: vec![false; setup.amount_of_runs],
            finished_runs: vec![false; setup.amount_of_runs],
            done: false,
            time_spent: 0,
        };
        *multi_lock = init;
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
            let gen_data = arc.0.clone();
            let bitstr_size_front = arc.1.clone();
            let next = arc.2.clone();
            let stop = arc.3.clone();
            let multi = arc.4.clone();
            let setup_clone = setup.clone();
            let mutation_probability: f64 = if setup.mutation_probability == 0. {
                1. / setup.bitstr_size as f64
            } else {
                setup.mutation_probability
            };
            array_of_runs.push(std::thread::spawn(move || loop {
                let mut found_unstarted_run: bool = false;
                let mut index: usize;

                let next_lock = next.lock().unwrap();
                let mut multi_lock = multi.lock().unwrap();
                drop(next_lock);
                index = multi_lock.begun_runs.len();
                for i in 0..multi_lock.begun_runs.len() {
                    if !multi_lock.begun_runs[i] {
                        found_unstarted_run = true;
                        index = i;
                        break;
                    }
                }
                if found_unstarted_run {
                    multi_lock.begun_runs[index] = true;
                } else {
                    break;
                }
                drop(multi_lock);

                let mut sa: ComputationSABits = ComputationSABits::new(
                    setup_clone.start_temperature,
                    setup_clone.cooling_schedule.clone(),
                    setup_clone.bitstr_size,
                    setup_clone.fitness_func.clone(),
                    setup_clone.mutation_func.clone(),
                    mutation_probability,
                );
                sa.set_index(index);
                sa.run(&gen_data, &bitstr_size_front, &next, &stop, &multi);
            }));
        }
    }
}

#[tauri::command]
fn get_bit_ea(arc: State<EABitState>) -> EABitData {
    let next_lock = arc.1.lock().unwrap();
    let data_lock = arc.0.lock().unwrap();
    drop(next_lock);
    let data = data_lock.clone();
    drop(data_lock);
    data
}

#[tauri::command]
fn get_bit_gens(arc: State<BitState>) -> Vec<BitGenData> {
    let next_lock = arc.2.lock().unwrap();
    let mut gen_data_lock = arc.0.lock().unwrap();
    drop(next_lock);
    let mut res: Vec<BitGenData> = vec![];
    for _ in 0..gen_data_lock.len() {
        res.push(gen_data_lock.remove(0));
    }
    res
}

#[tauri::command]
fn get_bitstr_size(arc: State<BitState>) -> usize {
    let next_lock = arc.2.lock().unwrap();
    let bitstr_size_front_lock = arc.1.lock().unwrap();
    drop(next_lock);
    let res = bitstr_size_front_lock.clone();
    drop(bitstr_size_front_lock);
    res
}

#[tauri::command]
fn get_bit_multi(arc: State<BitState>) -> BitMultiData {
    let next_lock = arc.2.lock().unwrap();
    let multi_lock = arc.4.lock().unwrap();
    drop(next_lock);
    let res = multi_lock.clone();
    drop(multi_lock);
    res
}

#[tauri::command]
fn get_perm_gens(arc: State<PermState>) -> Vec<PermGenData> {
    let next_lock = arc.2.lock().unwrap();
    let mut gen_data_lock = arc.0.lock().unwrap();
    drop(next_lock);
    let mut res: Vec<PermGenData> = vec![];
    for _ in 0..gen_data_lock.len() {
        res.push(gen_data_lock.pop_front().unwrap());
    }
    drop(gen_data_lock);
    res
}

#[tauri::command]
fn get_perm_genes(arc: State<PermState>) -> Vec<Node> {
    let next_lock = arc.2.lock().unwrap();
    let genes_data_lock = arc.1.lock().unwrap();
    drop(next_lock);
    let res: Vec<Node> = genes_data_lock.clone();
    drop(genes_data_lock);
    res
}

#[tauri::command]
fn stop_perm(arc: State<PermState>) {
    let mut stop_lock = arc.3.lock().unwrap();
    *stop_lock = true;
    drop(stop_lock);
}

#[tauri::command]
fn stop_bit(arc: State<BitState>) {
    let mut stop_lock = arc.3.lock().unwrap();
    *stop_lock = true;
    drop(stop_lock);
}

fn main() {
    let init_ea_bit_data: EABitData = EABitData {
        stop: false,
        bitstr_size: 0,
        solutions: vec![],
        optimal_sol: vec![],
        optimal_fit: 0,
        fitnesses: vec![],
        done: false,
        generations: vec![],
        begun_runs: vec![],
        finished_runs: vec![],
        time_spent: 0,
    };

    let init_ea_perm_data: EAPermData = EAPermData {
        stop: false,
        fitnesses: vec![],
        generations: vec![],
        done: false,
        genes: vec![],
        solution: vec![],
        time_spent: 0,
    };

    let init: BitMultiData = BitMultiData {
        generations: vec![],
        begun_runs: vec![],
        finished_runs: vec![],
        done: false,
        time_spent: 0,
    };

    tauri::Builder::default()
        .manage(EABitState(
            Arc::new(Mutex::new(init_ea_bit_data)),
            Arc::new(Mutex::new(0)),
        ))
        .manage(EAPermState(
            Arc::new(Mutex::new(init_ea_perm_data)),
            Arc::new(Mutex::new(0)),
        ))
        .manage(PermState(
            Arc::new(Mutex::new(VecDeque::new())),
            Arc::new(Mutex::new(vec![])),
            Arc::new(Mutex::new(0)),
            Arc::new(Mutex::new(false)),
        ))
        .manage(BitState(
            Arc::new(Mutex::new(vec![])),
            Arc::new(Mutex::new(0)),
            Arc::new(Mutex::new(0)),
            Arc::new(Mutex::new(false)),
            Arc::new(Mutex::new(init)),
        ))
        .invoke_handler(tauri::generate_handler![
            setup_bit_ea,
            get_bit_ea,
            setup_perm_ea,
            get_perm_gens,
            get_perm_genes,
            setup_bit_sa,
            setup_perm_sa,
            setup_bit_aco,
            setup_perm_aco,
            stop_perm,
            stop_bit,
            get_bit_gens,
            get_bit_multi,
            get_bitstr_size
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
