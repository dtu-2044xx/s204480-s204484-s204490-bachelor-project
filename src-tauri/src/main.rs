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
    },
    communication::{
        cluster::MessageContent, BitGenData, BitMultiData, BitState, PermGenData, PermMultiData,
        PermState,
    },
    computations::{
        BitComputation, BitsSetup, BitsSetupEnum, PermComputation, PermSetup, PermSetupEnum,
    },
    searchspace::graph::Node,
};
use ws::{connect, CloseCode, Message};

/// Starts a permutation run
fn setup_perm<T: PermSetup + Clone + Send + 'static>(
    arc: State<PermState>,
    setup: T,
    window: Window,
) {
    // Reset the BitState variable, i.e. clear the previous run's data
    let mut gen_data_lock = arc.gen_data.lock().unwrap();
    let mut genes_data_lock = arc.tsp_instance.lock().unwrap();
    let mut stop_lock = arc.stop.lock().unwrap();
    let mut multi_lock = arc.multi.lock().unwrap();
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
    let mut array_of_runs = vec![];
    let window_arc = Arc::new(Mutex::new(window));
    let start_time: Instant = Instant::now();
    for _ in 0..amount_of_threads {
        let state = PermState {
            gen_data: arc.gen_data.clone(),
            tsp_instance: arc.tsp_instance.clone(),
            next: arc.next.clone(),
            stop: arc.stop.clone(),
            multi: arc.multi.clone(),
            ip: arc.ip.clone(),
        };
        let setup_clone = setup.clone();
        let window_arc_clone = window_arc.clone();
        array_of_runs.push(spawn(move || loop {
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
                }
                PermSetupEnum::MMASPermSetup(setup_obj) => {
                    let mut mmas: ComputationMMASPerm = ComputationMMASPerm::new(setup_obj);
                    mmas.set_index(index);
                    mmas.set_start_time(start_time);
                    mmas.run(&state);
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
                }
                PermSetupEnum::SAPermSetup(setup_obj) => {
                    let mut sa: ComputationSAPerm = ComputationSAPerm::new(setup_obj);
                    sa.set_index(index);
                    sa.set_start_time(start_time);
                    sa.run(&state);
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
                }
            }
        }))
    }
}

#[tauri::command]
fn setup_perm_ea(arc: State<PermState>, setup: EAPermSetup, window: Window) {
    setup_perm(arc, setup, window)
}

#[tauri::command]
fn setup_perm_sa(arc: State<PermState>, setup: SAPermSetup, window: Window) {
    setup_perm(arc, setup, window)
}

#[tauri::command]
fn setup_perm_mmas(arc: State<PermState>, setup: MMASPermSetup, window: Window) {
    setup_perm(arc, setup, window)
}

/// Start a bitstring run
fn setup_bit<Setup: BitsSetup + Clone + Send + 'static>(
    arc: State<BitState>,
    setup: Setup,
    window: Window,
) {
    // Reset the BitState variable, i.e. clear the previous run's data
    let mut gen_data_lock = arc.gen_data.lock().unwrap();
    let mut bitstr_size_front_lock = arc.bitstr_size.lock().unwrap();
    let mut stop_lock = arc.stop.lock().unwrap();
    let mut multi_lock = arc.multi.lock().unwrap();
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
    let mut array_of_runs = vec![];
    let window_arc = Arc::new(Mutex::new(window));
    let start_time: Instant = Instant::now();
    for _ in 0..amount_of_threads {
        let state = BitState {
            gen_data: arc.gen_data.clone(),
            bitstr_size: arc.bitstr_size.clone(),
            next: arc.next.clone(),
            stop: arc.stop.clone(),
            multi: arc.multi.clone(),
        };
        let setup_clone = setup.clone();
        let window_arc_clone = window_arc.clone();
        array_of_runs.push(std::thread::spawn(move || loop {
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
                BitsSetupEnum::EABitsSetup(setup_obj) => {
                    let mut ea: ComputationEABits = ComputationEABits::new(setup_obj);
                    ea.set_index(index);
                    ea.set_start_time(start_time);
                    ea.run(&state);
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
                }
                BitsSetupEnum::MMASBitsSetup(setup_obj) => {
                    let mut mmas: ComputationMMASBits = ComputationMMASBits::new(setup_obj);
                    mmas.set_index(index);
                    mmas.set_start_time(start_time);
                    mmas.run(&state);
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
                }
                BitsSetupEnum::SABitsSetup(setup_obj) => {
                    let mut sa: ComputationSABits = ComputationSABits::new(setup_obj);
                    sa.set_index(index);
                    sa.set_start_time(start_time);
                    sa.run(&state);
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
                }
            }
        }));
    }
}

#[tauri::command]
fn setup_bit_ea(arc: State<BitState>, setup: EABitsSetup, window: Window) {
    setup_bit(arc, setup, window)
}

#[tauri::command]
fn setup_bit_mmas(arc: State<BitState>, setup: MMASBitsSetup, window: Window) {
    setup_bit(arc, setup, window)
}

#[tauri::command]
fn setup_bit_sa(arc: State<BitState>, setup: SABitsSetup, window: Window) {
    setup_bit(arc, setup, window)
}

#[tauri::command]
fn get_bit_gens(arc: State<BitState>) -> Vec<BitGenData> {
    let next_lock = arc.next.lock().unwrap();
    let mut gen_data_lock = arc.gen_data.lock().unwrap();
    drop(next_lock);
    let mut res: Vec<BitGenData> = vec![];
    for _ in 0..gen_data_lock.len() {
        res.push(gen_data_lock.pop_front().unwrap())
    }
    drop(gen_data_lock);
    res
}

#[tauri::command]
fn get_bitstr_size(arc: State<BitState>) -> usize {
    let next_lock = arc.next.lock().unwrap();
    let bitstr_size_front_lock = arc.bitstr_size.lock().unwrap();
    drop(next_lock);
    let res = *bitstr_size_front_lock;
    drop(bitstr_size_front_lock);
    res
}

#[tauri::command]
fn get_bit_multi(arc: State<BitState>) -> BitMultiData {
    let next_lock = arc.next.lock().unwrap();
    let multi_lock = arc.multi.lock().unwrap();
    drop(next_lock);
    let res = multi_lock.clone();
    drop(multi_lock);
    res
}

#[tauri::command]
fn get_perm_gens(arc: State<PermState>) -> Vec<PermGenData> {
    let next_lock = arc.next.lock().unwrap();
    let mut gen_data_lock = arc.gen_data.lock().unwrap();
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
    let next_lock = arc.next.lock().unwrap();
    let genes_data_lock = arc.tsp_instance.lock().unwrap();
    drop(next_lock);
    let res: Vec<Node> = genes_data_lock.clone();
    drop(genes_data_lock);
    res
}

#[tauri::command]
fn get_perm_multi(arc: State<PermState>) -> PermMultiData {
    let next_lock = arc.next.lock().unwrap();
    let multi_lock = arc.multi.lock().unwrap();
    drop(next_lock);
    let res = multi_lock.clone();
    drop(multi_lock);
    res
}

#[tauri::command]
fn stop_perm(arc: State<PermState>) {
    let mut stop_lock = arc.stop.lock().unwrap();
    *stop_lock = true;
    drop(stop_lock);
}

#[tauri::command]
fn stop_bit(arc: State<BitState>) {
    let mut stop_lock = arc.stop.lock().unwrap();
    *stop_lock = true;
    drop(stop_lock);
}

#[tauri::command]
fn check_cluster_status(arc: State<PermState>) -> bool {
    let rtn = Arc::new(Mutex::new(false));
    let ip = format!("ws://{}", arc.ip.lock().unwrap());
    connect(ip, |out| {
        let state = MessageContent::CheckStatus;
        let json = serde_json::to_string(&state).unwrap();
        let _ = out.send(json);
        let rtn = Arc::clone(&rtn);

        move |msg: Message| {
            if let Ok(text) = msg.into_text() {
                match serde_json::from_str::<bool>(&text) {
                    Ok(status) => {
                        let mut rtn_lock = rtn.lock().unwrap();
                        *rtn_lock = status;
                    }
                    Err(e) => {
                        println!("Could not parse status: {}\n", e);
                    }
                }
            }
            out.close(CloseCode::Normal).unwrap();
            Ok(())
        }
    })
    .unwrap();
    let rtn_lock = rtn.lock().unwrap();
    *rtn_lock
}

#[tauri::command]
fn set_central_ip(arc: State<PermState>, ip: String) {
    let mut ip_lock = arc.ip.lock().unwrap();
    *ip_lock = ip;
}

fn main() {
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
            tsp_instance: Arc::new(Mutex::new(vec![])),
            next: Arc::new(Mutex::new(0)),
            stop: Arc::new(Mutex::new(false)),
            multi: Arc::new(Mutex::new(init_perm_multi_data)),
            ip: Arc::new(Mutex::new("127.0.0.1:5556".to_string())),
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
            get_perm_genes,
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
            check_cluster_status,
            set_central_ip,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
