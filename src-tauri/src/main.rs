#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]
pub mod ea_computation;
pub mod end_conditions;
pub mod population;
pub mod tsp_parser;
pub mod tsp_solution;

use bit_vec::BitVec;
use rand::Rng;
use tauri::Window;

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

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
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

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![one_max, greet, setup_ea])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
