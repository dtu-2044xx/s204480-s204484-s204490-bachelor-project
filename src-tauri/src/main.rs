// File written by Gustav (s204490) and Peter (s204484)
//! Contains the commands that can be invoked by the frontend, in order to exchange data with the backend.
//!
//! The `main` functions start the Tauri Core Process and also manages the state variables, which are used as global variables
#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
    thread::spawn,
    time::Instant,
};
use tauri::State;
use tauri::Window;
use venom_toolkit::{
    algorithms::{
        aco::mmas::{
            computation_mmas_bits::{ComputationMMASBits, MMASBitsSetup},
            computation_mmas_perm::{ComputationMMASPerm, MMASPermSetup},
        },
        ea::{
            computation_ea_bits::{ComputationEABits, EABitsSetup},
            computation_ea_perm::{ComputationEAPerm, EAPermSetup},
        },
        sa::{
            computation_sa_bits::{ComputationSABits, SABitsSetup},
            computation_sa_perm::{ComputationSAPerm, SAPermSetup},
        },
        Computation, Setup,
    },
    communication::{BitGenData, BitMultiData, BitState, PermGenData, PermMultiData, PermState},
    enumerators::{BitsSetupEnum, PermSetupEnum},
    searchspace::graph::Node,
};

/// Tauri command for receiving an EA permutation setup object, it then sends it to `setup_perm`
#[tauri::command]
fn setup_perm_ea(state: State<PermState>, setup: EAPermSetup, window: Window) {
    setup_perm(state, setup, window)
}

/// Tauri command for receiving an SA permutation setup object, it then sends it to `setup_perm`
#[tauri::command]
fn setup_perm_sa(state: State<PermState>, setup: SAPermSetup, window: Window) {
    setup_perm(state, setup, window)
}

/// Tauri command for receiving an MMAS permutation setup object, it then sends it to `setup_perm`
#[tauri::command]
fn setup_perm_mmas(state: State<PermState>, setup: MMASPermSetup, window: Window) {
    setup_perm(state, setup, window)
}

/// Starts a permutation run
/// # Arguments
/// * `state` - a state variable that is global to the entire backend
/// * `setup` - the setup object that implements the `Setup<PermSetupEnum>` trait
/// * `window` - a object representing the GUI window that invoked the command
fn setup_perm<SetupObj>(state: State<PermState>, setup: SetupObj, window: Window)
where
    SetupObj: Setup<PermSetupEnum> + Clone + Send + 'static,
{
    // Reset the PermState variable, i.e. clear the previous run's data
    let mut gen_data_lock = state.gen_data.lock().unwrap();
    let mut genes_data_lock = state.nodes.lock().unwrap();
    let mut stop_lock = state.stop.lock().unwrap();
    let mut multi_lock = state.multi.lock().unwrap();
    *gen_data_lock = VecDeque::new();
    *genes_data_lock = vec![];
    *stop_lock = false;
    let amount_of_runs: usize = setup.clone().get_amount_of_runs();
    let init = PermMultiData {
        measurements: vec![0.; amount_of_runs],
        solutions: vec![vec![]; amount_of_runs],
        begun_runs: vec![false; amount_of_runs],
        finished_runs: vec![false; amount_of_runs],
        done: false,
        time_spent: 0,
    };
    *multi_lock = init;
    drop(gen_data_lock);
    drop(genes_data_lock);
    drop(stop_lock);

    // Create the appropiate amount of threads
    let constant: usize = 3;
    let mut amount_of_threads: usize = std::thread::available_parallelism().unwrap().into();
    amount_of_threads *= constant;
    if amount_of_threads > setup.clone().get_amount_of_runs() {
        amount_of_threads = setup.clone().get_amount_of_runs();
    }
    let window_arc = Arc::new(Mutex::new(window));
    let start_time: Instant = Instant::now();
    for _ in 0..amount_of_threads {
        let state = PermState {
            gen_data: state.gen_data.clone(),
            nodes: state.nodes.clone(),
            next: state.next.clone(),
            stop: state.stop.clone(),
            multi: state.multi.clone(),
        };
        let setup_clone = setup.clone();
        let window_arc_clone = window_arc.clone();
        spawn(move || loop {
            // The thread starts off with checking if there a still more runs to start
            let next_lock = state.next.lock().unwrap();
            let mut multi_lock = state.multi.lock().unwrap();
            drop(next_lock);
            let mut index: usize = multi_lock.begun_runs.len();
            for i in 0..index {
                if !multi_lock.begun_runs[i] {
                    index = i;
                    break;
                }
            }
            // All runs have been/are being computed, so this thread can terminate
            if index == multi_lock.begun_runs.len() {
                break;
            // Mark the unstarted run as started
            } else {
                multi_lock.begun_runs[index] = true;
            }
            drop(multi_lock);

            // Start the unstarted run with the appropiate algorithm
            match setup_clone.clone().get_setup_obj() {
                PermSetupEnum::EAPermSetup(setup_obj) => {
                    let mut ea = ComputationEAPerm::new(setup_obj);
                    ea.set_index(index);
                    ea.set_start_time(start_time);
                    ea.run(&state);
                }
                PermSetupEnum::MMASPermSetup(setup_obj) => {
                    let mut mmas: ComputationMMASPerm = ComputationMMASPerm::new(setup_obj);
                    mmas.set_index(index);
                    mmas.set_start_time(start_time);
                    mmas.run(&state);
                }
                PermSetupEnum::SAPermSetup(setup_obj) => {
                    let mut sa: ComputationSAPerm = ComputationSAPerm::new(setup_obj);
                    sa.set_index(index);
                    sa.set_start_time(start_time);
                    sa.run(&state);
                }
            }
            // Checks if all the runs are finished. If so then emit to the frontend that it is done (this is only used if the user turned off the computation page updating)
            let mut done: bool = true;
            let multi_lock = state.multi.lock().unwrap();
            for i in 0..multi_lock.finished_runs.len() {
                if !multi_lock.finished_runs[i] {
                    done = false;
                    break;
                }
            }
            drop(multi_lock);
            if done {
                window_arc_clone
                    .lock()
                    .unwrap()
                    .emit("computationDone", "Backend is done")
                    .unwrap();
            }
        });
    }
}

/// Tauri command for receiving an EA bits setup object, it then sends it to `setup_bit`
#[tauri::command]
fn setup_bit_ea(state: State<BitState>, setup: EABitsSetup, window: Window) {
    setup_bit(state, setup, window)
}

/// Tauri command for receiving an MMAS bits setup object, it then sends it to `setup_bit`
#[tauri::command]
fn setup_bit_mmas(state: State<BitState>, setup: MMASBitsSetup, window: Window) {
    setup_bit(state, setup, window)
}

/// Tauri command for receiving an SA bits setup object, it then sends it to `setup_bit`
#[tauri::command]
fn setup_bit_sa(state: State<BitState>, setup: SABitsSetup, window: Window) {
    setup_bit(state, setup, window)
}

/// Start a bitstring run
/// # Arguments
/// * `state` - a state variable that is global to the entire backend
/// * `setup` - the setup object that implements the `Setup<BitsSetupEnum>` trait
/// * `window` - a object representing the GUI window that invoked the command
fn setup_bit<SetupObj>(state: State<BitState>, setup: SetupObj, window: Window)
where
    SetupObj: Setup<BitsSetupEnum> + Clone + Send + 'static,
{
    // Reset the BitState variable, i.e. clear the previous run's data
    let mut gen_data_lock = state.gen_data.lock().unwrap();
    let mut bitstr_size_front_lock = state.bitstr_size.lock().unwrap();
    let mut stop_lock = state.stop.lock().unwrap();
    let mut multi_lock = state.multi.lock().unwrap();
    *gen_data_lock = VecDeque::new();
    *bitstr_size_front_lock = 0;
    *stop_lock = false;
    let init: BitMultiData = BitMultiData {
        measurements: vec![0.; setup.clone().get_amount_of_runs()],
        begun_runs: vec![false; setup.clone().get_amount_of_runs()],
        finished_runs: vec![false; setup.clone().get_amount_of_runs()],
        done: false,
        time_spent: 0,
    };
    *multi_lock = init;
    drop(gen_data_lock);
    drop(bitstr_size_front_lock);
    drop(stop_lock);
    drop(multi_lock);

    // Create the appropiate amount of threads
    let constant: usize = 3;
    let mut amount_of_threads: usize = std::thread::available_parallelism().unwrap().into();
    amount_of_threads *= constant;
    if amount_of_threads > setup.clone().get_amount_of_runs() {
        amount_of_threads = setup.clone().get_amount_of_runs();
    }
    let window_arc = Arc::new(Mutex::new(window));
    let start_time: Instant = Instant::now();
    for _ in 0..amount_of_threads {
        let state_clone = BitState {
            gen_data: state.gen_data.clone(),
            bitstr_size: state.bitstr_size.clone(),
            next: state.next.clone(),
            stop: state.stop.clone(),
            multi: state.multi.clone(),
        };
        let setup_clone = setup.clone();
        let window_arc_clone = window_arc.clone();
        spawn(move || loop {
            // The thread starts off with checking if there a still more runs to start
            let next_lock = state_clone.next.lock().unwrap();
            let mut multi_lock = state_clone.multi.lock().unwrap();
            drop(next_lock);
            let mut index: usize = multi_lock.begun_runs.len();
            for i in 0..index {
                if !multi_lock.begun_runs[i] {
                    index = i;
                    break;
                }
            }
            // All runs have been/are being computed, so this thread can terminate
            if index == multi_lock.begun_runs.len() {
                break;
            // Mark the unstarted run as started
            } else {
                multi_lock.begun_runs[index] = true;
            }
            drop(multi_lock);

            // Start the unstarted run with the appropiate algorithm
            match setup_clone.clone().get_setup_obj() {
                BitsSetupEnum::EABitsSetup(setup_obj) => {
                    let mut ea: ComputationEABits = ComputationEABits::new(setup_obj);
                    ea.set_index(index);
                    ea.set_start_time(start_time);
                    ea.run(&state_clone);
                }
                BitsSetupEnum::MMASBitsSetup(setup_obj) => {
                    let mut mmas: ComputationMMASBits = ComputationMMASBits::new(setup_obj);
                    mmas.set_index(index);
                    mmas.set_start_time(start_time);
                    mmas.run(&state_clone);
                }
                BitsSetupEnum::SABitsSetup(setup_obj) => {
                    let mut sa: ComputationSABits = ComputationSABits::new(setup_obj);
                    sa.set_index(index);
                    sa.set_start_time(start_time);
                    sa.run(&state_clone);
                }
            }
            // Checks if all the runs are finished. If so then emit to the frontend that it is done (this is only used if the user turned off the computation page updating)
            let mut done: bool = true;
            let multi_lock = state_clone.multi.lock().unwrap();
            for i in 0..multi_lock.finished_runs.len() {
                if !multi_lock.finished_runs[i] {
                    done = false;
                    break;
                }
            }
            drop(multi_lock);
            if done {
                window_arc_clone
                    .lock()
                    .unwrap()
                    .emit("computationDone", "Backend is done")
                    .unwrap();
            }
        });
    }
}

/// Tauri command that returns the generation data stored in the managed `BitState` variable
#[tauri::command]
fn get_bit_gens(state: State<BitState>) -> Vec<BitGenData> {
    let next_lock = state.next.lock().unwrap();
    let mut gen_data_lock = state.gen_data.lock().unwrap();
    drop(next_lock);
    let mut res: Vec<BitGenData> = vec![];
    for _ in 0..gen_data_lock.len() {
        res.push(gen_data_lock.pop_front().unwrap())
    }
    drop(gen_data_lock);
    res
}

/// Tauri command that returns the bitstring size stored in the managed `BitState` variable
#[tauri::command]
fn get_bitstr_size(state: State<BitState>) -> usize {
    let next_lock = state.next.lock().unwrap();
    let bitstr_size_front_lock = state.bitstr_size.lock().unwrap();
    drop(next_lock);
    let res = *bitstr_size_front_lock;
    drop(bitstr_size_front_lock);
    res
}

/// Tauri command that returns the multi-run data stored in the managed `BitState` variable
#[tauri::command]
fn get_bit_multi(state: State<BitState>) -> BitMultiData {
    let next_lock = state.next.lock().unwrap();
    let multi_lock = state.multi.lock().unwrap();
    drop(next_lock);
    let res = multi_lock.clone();
    drop(multi_lock);
    res
}

/// Tauri command that returns the generation data stored in the managed `PermState` variable
#[tauri::command]
fn get_perm_gens(state: State<PermState>) -> Vec<PermGenData> {
    let next_lock = state.next.lock().unwrap();
    let mut gen_data_lock = state.gen_data.lock().unwrap();
    drop(next_lock);
    let mut res: Vec<PermGenData> = vec![];
    for _ in 0..gen_data_lock.len() {
        res.push(gen_data_lock.pop_front().unwrap());
    }
    drop(gen_data_lock);
    res
}

/// Tauri command that returns the graph nodes stored in the managed `PermState` variable
#[tauri::command]
fn get_graph_nodes(state: State<PermState>) -> Vec<Node> {
    let next_lock = state.next.lock().unwrap();
    let graph_nodes_lock = state.nodes.lock().unwrap();
    drop(next_lock);
    let res: Vec<Node> = graph_nodes_lock.clone();
    drop(graph_nodes_lock);
    res
}

/// Tauri command that returns the multi-run data stored in the managed `PermState` variable
#[tauri::command]
fn get_perm_multi(state: State<PermState>) -> PermMultiData {
    let next_lock = state.next.lock().unwrap();
    let multi_lock = state.multi.lock().unwrap();
    drop(next_lock);
    let res = multi_lock.clone();
    drop(multi_lock);
    res
}

/// Tauri command that stops the current permutation run's execution
#[tauri::command]
fn stop_perm(state: State<PermState>) {
    let mut stop_lock = state.stop.lock().unwrap();
    *stop_lock = true;
    drop(stop_lock);
}

/// Tauri command that stops the current bitstring run's execution
#[tauri::command]
fn stop_bit(state: State<BitState>) {
    let mut stop_lock = state.stop.lock().unwrap();
    *stop_lock = true;
    drop(stop_lock);
}

/// Start the Tauri Core Process
fn main() {
    // Create initial data for the multi-data structs. This is only run when the application launches
    let init_bit_multi_data = BitMultiData {
        measurements: vec![],
        begun_runs: vec![],
        finished_runs: vec![],
        done: false,
        time_spent: 0,
    };
    let init_perm_multi_data = PermMultiData {
        begun_runs: vec![],
        solutions: vec![],
        done: false,
        finished_runs: vec![],
        measurements: vec![],
        time_spent: 0,
    };

    tauri::Builder::default()
        .manage(PermState {
            gen_data: Arc::new(Mutex::new(VecDeque::new())),
            nodes: Arc::new(Mutex::new(vec![])),
            next: Arc::new(Mutex::new(0)),
            stop: Arc::new(Mutex::new(false)),
            multi: Arc::new(Mutex::new(init_perm_multi_data)),
        })
        .manage(BitState {
            gen_data: Arc::new(Mutex::new(VecDeque::new())),
            bitstr_size: Arc::new(Mutex::new(0)),
            next: Arc::new(Mutex::new(0)),
            stop: Arc::new(Mutex::new(false)),
            multi: Arc::new(Mutex::new(init_bit_multi_data)),
        })
        .invoke_handler(tauri::generate_handler![
            setup_bit_ea,
            setup_perm_ea,
            get_perm_gens,
            get_graph_nodes,
            setup_bit_sa,
            setup_perm_sa,
            setup_bit_mmas,
            setup_perm_mmas,
            stop_perm,
            stop_bit,
            get_bit_gens,
            get_bit_multi,
            get_bitstr_size,
            get_perm_multi,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
