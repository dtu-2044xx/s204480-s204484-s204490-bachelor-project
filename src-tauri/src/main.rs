#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]
pub mod ea_computation;
pub mod end_conditions;
pub mod population;
pub mod tsp_solution;
pub mod tsp_parser;

use bit_vec::BitVec;
use rand::Rng;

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

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![one_max, greet])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");



}
