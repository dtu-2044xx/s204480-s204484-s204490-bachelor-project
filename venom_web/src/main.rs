// File written by Gustav (s204490)
#[macro_use]
extern crate rocket;

use rocket::{fs::NamedFile, serde::json::Json, State};
use std::{
    collections::VecDeque,
    io,
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
    thread::spawn,
    time::Instant,
};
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

#[get("/")]
/// Send the website's index.html file
async fn index() -> io::Result<NamedFile> {
    let page_directory_path = format!("{}/../dist", env!("CARGO_MANIFEST_DIR"));
    NamedFile::open(Path::new(&page_directory_path).join("index.html")).await
}

#[get("/<file..>")]
/// Sends whatever file the client needs, e.g. js or css files
async fn files(file: PathBuf) -> io::Result<NamedFile> {
    let page_directory_path = format!("{}/../dist", env!("CARGO_MANIFEST_DIR"));
    NamedFile::open(Path::new(&page_directory_path).join(file)).await
}

/// Tauri command for receiving an EA permutation setup object, it then sends it to `setup_perm`
#[post("/setup_perm_ea", data = "<user_input>")]
async fn setup_perm_ea(user_input: Json<EAPermSetup>, arc: &State<PermState>) {
    setup_perm(arc, user_input.0)
}

/// Tauri command for receiving an SA permutation setup object, it then sends it to `setup_perm`
#[post("/setup_perm_sa", data = "<user_input>")]
async fn setup_perm_sa(user_input: Json<SAPermSetup>, arc: &State<PermState>) {
    setup_perm(arc, user_input.0)
}

/// Tauri command for receiving an MMAS permutation setup object, it then sends it to `setup_perm`
#[post("/setup_perm_mmas", data = "<user_input>")]
async fn setup_perm_mmas(user_input: Json<MMASPermSetup>, arc: &State<PermState>) {
    setup_perm(arc, user_input.0)
}

/// Starts a permutation run
/// # Arguments
/// * `state` - a state variable that is global to the entire backend
/// * `setup` - the setup object that implements the `Setup<PermSetupEnum>` trait
fn setup_perm<SetupObj>(state: &State<PermState>, setup: SetupObj)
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
    let start_time: Instant = Instant::now();
    for _ in 0..amount_of_threads {
        let state_clone = PermState {
            gen_data: state.gen_data.clone(),
            nodes: state.nodes.clone(),
            next: state.next.clone(),
            stop: state.stop.clone(),
            multi: state.multi.clone(),
        };
        let setup_clone = setup.clone();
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
                PermSetupEnum::EAPermSetup(setup_obj) => {
                    let mut ea = ComputationEAPerm::new(setup_obj);
                    ea.set_index(index);
                    ea.set_start_time(start_time);
                    ea.run(&state_clone);
                }
                PermSetupEnum::MMASPermSetup(setup_obj) => {
                    let mut mmas: ComputationMMASPerm = ComputationMMASPerm::new(setup_obj);
                    mmas.set_index(index);
                    mmas.set_start_time(start_time);
                    mmas.run(&state_clone);
                }
                PermSetupEnum::SAPermSetup(setup_obj) => {
                    let mut sa: ComputationSAPerm = ComputationSAPerm::new(setup_obj);
                    sa.set_index(index);
                    sa.set_start_time(start_time);
                    sa.run(&state_clone);
                }
            }
        });
    }
}

/// Tauri command for receiving an EA bits setup object, it then sends it to `setup_bit`
#[post("/setup_bit_ea", data = "<user_input>")]
async fn setup_bit_ea(user_input: Json<EABitsSetup>, arc: &State<BitState>) {
    setup_bit(arc, user_input.0)
}

/// Tauri command for receiving an MMAS bits setup object, it then sends it to `setup_bit`
#[post("/setup_bit_mmas", data = "<user_input>")]
async fn setup_bit_mmas(user_input: Json<MMASBitsSetup>, arc: &State<BitState>) {
    setup_bit(arc, user_input.0)
}

/// Tauri command for receiving an SA bits setup object, it then sends it to `setup_bit`
#[post("/setup_bit_sa", data = "<user_input>")]
async fn setup_bit_sa(user_input: Json<SABitsSetup>, arc: &State<BitState>) {
    setup_bit(arc, user_input.0)
}

/// Start a bitstring run
/// # Arguments
/// * `state` - a state variable that is global to the entire backend
/// * `setup` - the setup object that implements the `Setup<BitsSetupEnum>` trait
fn setup_bit<SetupObj>(state: &State<BitState>, setup: SetupObj)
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
        });
    }
}

/// Tauri command that returns the generation data stored in the managed `BitState` variable
#[post("/get_bit_gens")]
async fn get_bit_gens(arc: &State<BitState>) -> Json<Vec<BitGenData>> {
    let next_lock = arc.next.lock().unwrap();
    let mut gen_data_lock = arc.gen_data.lock().unwrap();
    drop(next_lock);
    let mut res: Vec<BitGenData> = vec![];
    for _ in 0..gen_data_lock.len() {
        res.push(gen_data_lock.pop_front().unwrap())
    }
    drop(gen_data_lock);
    Json(res)
}

/// Tauri command that returns the bitstring size stored in the managed `BitState` variable
#[post("/get_bitstr_size")]
async fn get_bitstr_size(arc: &State<BitState>) -> Json<usize> {
    let next_lock = arc.next.lock().unwrap();
    let bitstr_size_front_lock = arc.bitstr_size.lock().unwrap();
    drop(next_lock);
    let res = *bitstr_size_front_lock;
    drop(bitstr_size_front_lock);
    Json(res)
}

/// Tauri command that returns the multi-run data stored in the managed `BitState` variable
#[post("/get_bit_multi")]
async fn get_bit_multi(arc: &State<BitState>) -> Json<BitMultiData> {
    let next_lock = arc.next.lock().unwrap();
    let multi_lock = arc.multi.lock().unwrap();
    drop(next_lock);
    let res = multi_lock.clone();
    drop(multi_lock);
    Json(res)
}

/// Tauri command that returns the generation data stored in the managed `PermState` variable
#[post("/get_perm_gens")]
async fn get_perm_gens(arc: &State<PermState>) -> Json<Vec<PermGenData>> {
    let next_lock = arc.next.lock().unwrap();
    let mut gen_data_lock = arc.gen_data.lock().unwrap();
    drop(next_lock);
    let mut res: Vec<PermGenData> = vec![];
    for _ in 0..gen_data_lock.len() {
        res.push(gen_data_lock.pop_front().unwrap());
    }
    drop(gen_data_lock);
    Json(res)
}

/// Tauri command that returns the graph nodes stored in the managed `PermState` variable
#[post("/get_graph_nodes")]
async fn get_graph_nodes(arc: &State<PermState>) -> Json<Vec<Node>> {
    let next_lock = arc.next.lock().unwrap();
    let graph_nodes_lock = arc.nodes.lock().unwrap();
    drop(next_lock);
    let res: Vec<Node> = graph_nodes_lock.clone();
    drop(graph_nodes_lock);
    Json(res)
}

/// Tauri command that returns the multi-run data stored in the managed `PermState` variable
#[post("/get_perm_multi")]
async fn get_perm_multi(arc: &State<PermState>) -> Json<PermMultiData> {
    let next_lock = arc.next.lock().unwrap();
    let multi_lock = arc.multi.lock().unwrap();
    drop(next_lock);
    let res = multi_lock.clone();
    drop(multi_lock);
    Json(res)
}

/// Tauri command that stops the current permutation run's execution
#[post("/stop_perm")]
async fn stop_perm(arc: &State<PermState>) {
    let mut stop_lock = arc.stop.lock().unwrap();
    *stop_lock = true;
    drop(stop_lock);
}

/// Tauri command that stops the current bitstring run's execution
#[post("/stop_bit")]
async fn stop_bit(arc: &State<BitState>) {
    let mut stop_lock = arc.stop.lock().unwrap();
    *stop_lock = true;
    drop(stop_lock);
}

/// Launches the Rocket server
#[launch]
fn rocket() -> _ {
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

    rocket::build()
        .mount(
            "/",
            routes![
                index,
                files,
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
            ],
        )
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
}
