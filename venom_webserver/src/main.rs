#[macro_use]
extern crate rocket;

use std::{
    collections::VecDeque,
    io,
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
    thread::spawn,
    time::Instant,
};

use rocket::{
    fairing::{Fairing, Info, Kind},
    fs::NamedFile,
    http::Header,
    serde::json::{serde_json, Json},
    Request, Response, State,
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
    },
    communication::{
        cluster::MessageContent, BitGenData, BitMultiData, BitState, PermGenData, PermMultiData,
        PermState,
    },
    computations::{BitComputation, BitsSetup, PermComputation, PermSetup},
    enumerators::{BitsSetupEnum, PermSetupEnum},
    searchspace::graph::Node,
};
use ws::{connect, CloseCode, Message};

#[get("/")]
async fn index() -> io::Result<NamedFile> {
    let page_directory_path = format!("{}/../dist", env!("CARGO_MANIFEST_DIR"));
    NamedFile::open(Path::new(&page_directory_path).join("index.html")).await
}

#[get("/<file..>")]
async fn files(file: PathBuf) -> io::Result<NamedFile> {
    let page_directory_path = format!("{}/../dist", env!("CARGO_MANIFEST_DIR"));
    NamedFile::open(Path::new(&page_directory_path).join(file)).await
}

fn setup_perm<Setup>(arc: &State<PermState>, setup: Setup)
where
    Setup: PermSetup + Clone + Send + 'static,
{
    // Reset the PermState variable, i.e. clear the previous run's data
    let mut gen_data_lock = arc.gen_data.lock().unwrap();
    let mut genes_data_lock = arc.nodes.lock().unwrap();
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
    let start_time: Instant = Instant::now();
    for _ in 0..amount_of_threads {
        let state = PermState {
            gen_data: arc.gen_data.clone(),
            nodes: arc.nodes.clone(),
            next: arc.next.clone(),
            stop: arc.stop.clone(),
            multi: arc.multi.clone(),
            ip: arc.ip.clone(),
        };
        let setup_clone = setup.clone();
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
        });
    }
}

#[post("/setup_perm_ea", data = "<user_input>")]
async fn setup_perm_ea(user_input: Json<EAPermSetup>, arc: &State<PermState>) {
    setup_perm(arc, user_input.0)
}

#[post("/setup_perm_sa", data = "<user_input>")]
async fn setup_perm_sa(user_input: Json<SAPermSetup>, arc: &State<PermState>) {
    setup_perm(arc, user_input.0)
}

#[post("/setup_perm_mmas", data = "<user_input>")]
async fn setup_perm_mmas(user_input: Json<MMASPermSetup>, arc: &State<PermState>) {
    setup_perm(arc, user_input.0)
}

fn setup_bit<Setup>(arc: &State<BitState>, setup: Setup)
where
    Setup: BitsSetup + Clone + Send + 'static,
{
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
                BitsSetupEnum::EABitsSetup(setup_obj) => {
                    let mut ea: ComputationEABits = ComputationEABits::new(setup_obj);
                    ea.set_index(index);
                    ea.set_start_time(start_time);
                    ea.run(&state);
                }
                BitsSetupEnum::MMASBitsSetup(setup_obj) => {
                    let mut mmas: ComputationMMASBits = ComputationMMASBits::new(setup_obj);
                    mmas.set_index(index);
                    mmas.set_start_time(start_time);
                    mmas.run(&state);
                }
                BitsSetupEnum::SABitsSetup(setup_obj) => {
                    let mut sa: ComputationSABits = ComputationSABits::new(setup_obj);
                    sa.set_index(index);
                    sa.set_start_time(start_time);
                    sa.run(&state);
                }
            }
        });
    }
}

#[post("/setup_bit_ea", data = "<user_input>")]
async fn setup_bit_ea(user_input: Json<EABitsSetup>, arc: &State<BitState>) {
    setup_bit(arc, user_input.0)
}

#[post("/setup_bit_mmas", data = "<user_input>")]
async fn setup_bit_mmas(user_input: Json<MMASBitsSetup>, arc: &State<BitState>) {
    setup_bit(arc, user_input.0)
}

#[post("/setup_bit_sa", data = "<user_input>")]
async fn setup_bit_sa(user_input: Json<SABitsSetup>, arc: &State<BitState>) {
    setup_bit(arc, user_input.0)
}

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

#[post("/get_bitstr_size")]
async fn get_bitstr_size(arc: &State<BitState>) -> Json<usize> {
    let next_lock = arc.next.lock().unwrap();
    let bitstr_size_front_lock = arc.bitstr_size.lock().unwrap();
    drop(next_lock);
    let res = *bitstr_size_front_lock;
    drop(bitstr_size_front_lock);
    Json(res)
}

#[post("/get_bit_multi")]
async fn get_bit_multi(arc: &State<BitState>) -> Json<BitMultiData> {
    let next_lock = arc.next.lock().unwrap();
    let multi_lock = arc.multi.lock().unwrap();
    drop(next_lock);
    let res = multi_lock.clone();
    drop(multi_lock);
    Json(res)
}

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

#[post("/get_graph_nodes")]
async fn get_graph_nodes(arc: &State<PermState>) -> Json<Vec<Node>> {
    let next_lock = arc.next.lock().unwrap();
    let graph_nodes_lock = arc.nodes.lock().unwrap();
    drop(next_lock);
    let res: Vec<Node> = graph_nodes_lock.clone();
    drop(graph_nodes_lock);
    Json(res)
}

#[post("/get_perm_multi")]
async fn get_perm_multi(arc: &State<PermState>) -> Json<PermMultiData> {
    let next_lock = arc.next.lock().unwrap();
    let multi_lock = arc.multi.lock().unwrap();
    drop(next_lock);
    let res = multi_lock.clone();
    drop(multi_lock);
    Json(res)
}

#[post("/stop_perm")]
async fn stop_perm(arc: &State<PermState>) {
    let mut stop_lock = arc.stop.lock().unwrap();
    *stop_lock = true;
    drop(stop_lock);
}

#[post("/stop_bit")]
async fn stop_bit(arc: &State<BitState>) {
    let mut stop_lock = arc.stop.lock().unwrap();
    *stop_lock = true;
    drop(stop_lock);
}

#[post("/check_cluster_status")]
async fn check_cluster_status(arc: &State<PermState>) -> Json<bool> {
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
    Json(*rtn_lock)
}

#[post("/set_central_ip", data = "<user_input>")]
async fn set_central_ip(arc: &State<PermState>, user_input: Json<String>) {
    let ip = user_input.0;
    let mut ip_lock = arc.ip.lock().unwrap();
    *ip_lock = ip;
}

#[launch]
fn rocket() -> _ {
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
        .attach(Cors)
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
                check_cluster_status,
                set_central_ip,
            ],
        )
        .manage(PermState {
            gen_data: Arc::new(Mutex::new(VecDeque::new())),
            nodes: Arc::new(Mutex::new(vec![])),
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
}

pub struct Cors;

#[rocket::async_trait]
impl Fairing for Cors {
    fn info(&self) -> Info {
        Info {
            name: "Cross-Origin-Resource-Sharing Fairing",
            kind: Kind::Response,
        }
    }

    async fn on_response<'r>(&self, _request: &'r Request<'_>, response: &mut Response<'r>) {
        response.set_header(Header::new("Access-Control-Allow-Origin", "*"));
        response.set_header(Header::new(
            "Access-Control-Allow-Methods",
            "POST, PATCH, PUT, DELETE, HEAD, OPTIONS, GET",
        ));
        response.set_header(Header::new("Access-Control-Allow-Headers", "*"));
        response.set_header(Header::new("Access-Control-Allow-Credentials", "true"));
    }
}
