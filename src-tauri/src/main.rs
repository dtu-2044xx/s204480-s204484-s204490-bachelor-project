#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]
pub mod ea_bit;
pub mod ea_computation;
pub mod end_conditions;
pub mod population;
pub mod sa_bit;
pub mod tsp_parser;
pub mod tsp_solution;

pub mod new;

use bit_vec::BitVec;
use ea_bit::ea_computation::EABitData;
use new::computation::Computation;
use new::computation_ea_perm::EAPermData;
use rand::Rng;
use sa_bit::sa_computation::SAComputation;
use std::sync::{Arc, Mutex};
use tauri::{State, Window};
use ts_rs::TS;

struct EABitState(Arc<Mutex<EABitData>>);
struct EAPermState(Arc<Mutex<EAPermData>>);

/// 1. p = 1/n
/// 2. Create random bit string x
/// 3. Repeat:
/// 4. Compute x' by flipping each bit in x with the probability of p
/// 5. Break when the bit string is all ones
#[tauri::command]
fn one_max(num: u8) -> (u8, u8) {
    let mut x = BitVec::from_bytes(&[num]);
    let n = x.len() as f64;
    let p = 1.0 / n;
    for i in 0..x.len() {
        let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
        if r <= p && !x.get(i).unwrap() {
            x.set(i, !x[i]);
        }
    }
    let mut fitness = 0;
    for i in 0..x.len() {
        if x.get(i).unwrap() {
            fitness += 1;
        }
    }
    let t = *x.to_bytes().first().unwrap();
    (t, fitness)
}

// Learn more about Tauri commands at https://tauri.app/v1/guides/features/command
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
struct SetupObj {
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
}

#[tauri::command]
fn setup_ea(window: Window, setup: SetupObj) {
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
        let end_conditions = end_conditions::EndConditions::init_end_conditions(
            bit_vec,
            setup.gen_count,
            setup.time_limit,
            setup.fitness_limit,
            setup.change_limit,
            true,
        );
        let mut ea_c = ea_computation::EAComputation::init_ea_computation(
            setup.mu,
            setup.lambda,
            setup.mutate_method,
            setup.cross_method,
            true,
            end_conditions,
            setup.file_path,
        );
        ea_c.run_ea(window);
    });
}

#[tauri::command]
fn setup_perm_ea(arc: State<EAPermState>, setup: SetupObj) {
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
            let end_conditions = new::end_conditions_ea::EndConditions::new(
                bit_vec,
                setup.gen_count,
                setup.time_limit,
                setup.fitness_limit,
                setup.change_limit,
                true,
            );
            let mut ea_c = new::computation_ea_perm::ComputationEAPerm::new(
                setup.mu,
                setup.lambda,
                setup.mutate_method,
                setup.cross_method,
                true,
                end_conditions,
                setup.file_path,
            );
            ea_c.run(&output);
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
        };
        *guard = init_dat;
    }
    {
        let arc: Arc<Mutex<EABitData>> = arc.0.clone();
        std::thread::spawn(move || {
            let mut sa_b: SAComputation = sa_bit::sa_computation::SAComputation::new(
                20000,
                "linear".to_string(),
                setup.mutation_func,
                0.05,
                8,
                setup.fitness_func,
            );
            sa_b.run(&arc);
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
    let init_dat: EABitData = EABitData {
        bitstr_size: 0,
        solutions: vec![],
        optimal_sol: vec![],
        optimal_fit: 0,
        fitnesses: vec![],
        done: false,
    };

     let init_perm: EAPermData = EAPermData {
            fitnesses: vec![],
            generations: vec![],
            done: false,
            genes: vec![],
            solution: vec![],
        };

    tauri::Builder::default()
        .manage(EABitState(Arc::new(Mutex::new(init_dat))))
        .manage(EAPermState(Arc::new(Mutex::new(init_perm))))
        .invoke_handler(tauri::generate_handler![
            one_max,
            greet,
            setup_ea,
            setup_bit_ea,
            get_bit_ea,
            setup_perm_ea,
            get_perm_ea
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
