// File written by Gustav (s204490)
use clap::Parser;
use log::{error, info, LevelFilter};
use simple_logging::log_to_file;
use std::{
    collections::VecDeque,
    net::IpAddr,
    sync::{Arc, Mutex},
};
use venom_toolkit::{
    algorithms::{
        aco::mmas::{
            computation_mmas_bits::ComputationMMASBits, computation_mmas_perm::ComputationMMASPerm,
        },
        ea::{computation_ea_bits::ComputationEABits, computation_ea_perm::ComputationEAPerm},
        sa::{computation_sa_bits::ComputationSABits, computation_sa_perm::ComputationSAPerm},
    },
    communication::{
        cluster::{BenchFileData, DataPoint, KSFileData, MessageContent, TSPFileData},
        BitMultiData, BitState, PermMultiData, PermState,
    },
    computations::{BitComputation, PermComputation},
    searchspace::perm_solution::PermSolution,
};
use ws::{connect, Handler, Handshake, Message, Sender};

/// Represents the CLI arguments the executable can take
#[derive(Debug, Parser)]
struct Cli {
    /// Optional IP override. Default is 127.0.0.1
    #[arg(long)]
    ip: Option<IpAddr>,
    /// Optional port override. Default is 5556
    #[arg(short, long, value_parser = clap::value_parser!(u16).range(1..))]
    port: Option<u16>,
}

/// Struct containing the outgoing connection variable
struct Worker {
    /// Represents the outgoing connection. Use this to send outgoing data
    out: Sender,
}

impl Handler for Worker {
    /// Upon establishing a connection to the central node, it tells it that its a worker
    fn on_open(&mut self, _: Handshake) -> Result<(), ws::Error> {
        info!("Connected to central");
        let state = MessageContent::WorkerConnected;
        let json = serde_json::to_string(&state).unwrap();
        let _ = self.out.send(json);

        Ok(())
    }

    /// Upon receiving a message it is parsed as a `MessageContent` enum which is then matched in order to handle the request or response properly
    fn on_message(&mut self, msg: Message) -> Result<(), ws::Error> {
        if let Ok(text) = msg.into_text() {
            match serde_json::from_str::<MessageContent>(&text) {
                Ok(state) => {
                    match state {
                        // Creates the desired amount `PermSolution` objects based on the MMAS algorithm
                        MessageContent::MMASPermReq {
                            amount,
                            problem_instance,
                            alpha,
                            beta,
                            phero,
                        } => {
                            info!("Received a request to make MMAS solutions");
                            let mut sols: Vec<PermSolution> = vec![];
                            for _ in 0..amount {
                                sols.push(ComputationMMASPerm::create_new_solution(
                                    &problem_instance,
                                    alpha,
                                    beta,
                                    &phero,
                                ));
                            }
                            let state = MessageContent::PermSols { sols };
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.send(json);
                        }
                        // Creates the desired amount `PermSolution` objects based on EA
                        MessageContent::EAPermReq {
                            amount,
                            parents,
                            crossover_function: crossover_method,
                        } => {
                            info!("Received a request to make EA solutions");
                            let mut sols: Vec<PermSolution> = vec![];
                            for _ in 0..amount {
                                sols.push(ComputationEAPerm::create_new_solution(
                                    parents.clone(),
                                    &crossover_method,
                                ));
                            }
                            let state = MessageContent::PermSols { sols };
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.send(json);
                        }
                        // Sent from central, it means that there is work available which the worker immediatly asks for
                        MessageContent::NotifyWorkers => {
                            let state = MessageContent::AskedForWork;
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.send(json);
                            info!("Got notified that work is available, now asked for some");
                        }
                        // A setup object that this worker should compute from start to finish
                        MessageContent::SetupObj(setup) => {
                            let is_bench_run: bool;
                            let problem_type: String;
                            match setup {
                                venom_toolkit::enumerators::SetupObjs::PermSetup(perm_setup) => {
                                    // Initialize the `PermState` variable
                                    let perm_multi = PermMultiData {
                                        measurements: vec![0.; 1],
                                        solutions: vec![vec![]; 1],
                                        begun_runs: vec![false; 1],
                                        finished_runs: vec![false; 1],
                                        done: false,
                                        time_spent: 0,
                                    };
                                    let perm_state = PermState {
                                        gen_data: Arc::new(Mutex::new(VecDeque::new())),
                                        nodes: Arc::new(Mutex::new(vec![])),
                                        next: Arc::new(Mutex::new(0)),
                                        stop: Arc::new(Mutex::new(false)),
                                        multi: Arc::new(Mutex::new(perm_multi)),
                                        ip: Arc::new(Mutex::new("127.0.0.1:5556".to_string())),
                                    };
                                    // Run the appropiate algorithm
                                    match perm_setup {
                                        venom_toolkit::enumerators::PermSetupEnum::EAPermSetup(mut setup) => {
                                            info!("Received an EA perm setup object, now running it");
                                            problem_type = setup.problem_type.clone();
                                            setup.cluster_computation = false;
                                            setup.file_path = format!("src-tauri/{}", setup.file_path);
                                            let mut ea = ComputationEAPerm::new(setup);
                                            ea.set_index(0);
                                            ea.run(&perm_state);
                                        }
                                        venom_toolkit::enumerators::PermSetupEnum::MMASPermSetup(mut setup) => {
                                            info!("Received an MMAS perm setup object, now running it");
                                            problem_type = setup.problem_type.clone();
                                            setup.cluster_computation = false;
                                            setup.file_path = format!("src-tauri/{}", setup.file_path);
                                            let mut mmas = ComputationMMASPerm::new(setup);
                                            mmas.set_index(0);
                                            mmas.run(&perm_state);
                                        }
                                        venom_toolkit::enumerators::PermSetupEnum::SAPermSetup(mut setup) => {
                                            info!("Received an SA perm setup object, now running it");
                                            problem_type = setup.problem_type.clone();
                                            setup.file_path = format!("src-tauri/{}", setup.file_path);
                                            let mut sa = ComputationSAPerm::new(setup);
                                            sa.set_index(0);
                                            sa.run(&perm_state);
                                        }
                                    }
                                    match problem_type.as_str() {
                                        "tsp" => {
                                            // Create tsp data file
                                            let gen_data_lock = perm_state.gen_data.lock().unwrap();
                                            let last_gen = gen_data_lock.back().unwrap();

                                            let mut fitnesses = vec![];
                                            let mut generations = vec![];
                                            let mut solution_history = vec![];
                                            let mut data_points = vec![];

                                            for gen in gen_data_lock.iter() {
                                                fitnesses.push(gen.measurement);
                                                generations.push(gen.generation);
                                                solution_history.push(gen.solution.clone());
                                                data_points.push(DataPoint {
                                                    x_axis: gen.generation.to_string(),
                                                    measurement: gen.measurement,
                                                });
                                            }

                                            let nodes_lock = perm_state.nodes.lock().unwrap();

                                            let filedata = TSPFileData {
                                                problem_type: "tsp".to_string(),
                                                absolute_difference: last_gen.absolute_difference,
                                                percentage_difference: last_gen
                                                    .percentage_difference,
                                                time_spent: last_gen.time_spent,
                                                optimal_fitness: last_gen.optimal_measurement,
                                                best_fitness: last_gen.measurement,
                                                generations: last_gen.generation,
                                                start_drawing: true,
                                                solution_history,
                                                data_points,
                                                nodes: nodes_lock.clone(),
                                            };

                                            // Send data file to central
                                            let state = MessageContent::TSPFileData(filedata);
                                            let json = serde_json::to_string(&state).unwrap();
                                            let _ = self.out.send(json);
                                            info!("Sent tsp data file to central");
                                        }
                                        _ => panic!(
                                            "Unknown problem for the permutation searchspace"
                                        ),
                                    }
                                }
                                venom_toolkit::enumerators::SetupObjs::BitsSetup(bits_setup) => {
                                    // Initialize the `BitState` variable
                                    let init_bit_multi_data = BitMultiData {
                                        measurements: vec![0.; 1],
                                        begun_runs: vec![false; 1],
                                        finished_runs: vec![false; 1],
                                        done: false,
                                        time_spent: 0,
                                    };

                                    let bit_state = BitState {
                                        gen_data: Arc::new(Mutex::new(VecDeque::new())),
                                        bitstr_size: Arc::new(Mutex::new(0)),
                                        next: Arc::new(Mutex::new(0)),
                                        stop: Arc::new(Mutex::new(false)),
                                        multi: Arc::new(Mutex::new(init_bit_multi_data)),
                                    };
                                    // Run the appropiate algorithm
                                    match bits_setup {
                                        venom_toolkit::enumerators::BitsSetupEnum::EABitsSetup(mut setup) => {
                                            info!("Received an EA bits setup object, now running it");
                                            setup.path = format!("src-tauri/{}", setup.path);
                                            match setup.problem_type.as_str() {
                                                "benchmark" => {
                                                    problem_type = "benchmark".to_string();
                                                    is_bench_run = true;
                                                }
                                                "ks" => {
                                                    problem_type = "ks".to_string();
                                                    is_bench_run = false;
                                                }
                                                _ => panic!("Unknown problem for the bitstring searchspace"),
                                            }
                                            let mut ea = ComputationEABits::new(setup);
                                            ea.set_index(0);
                                            ea.run(&bit_state);
                                        }
                                        venom_toolkit::enumerators::BitsSetupEnum::MMASBitsSetup(setup) => {
                                            info!("Received an MMAS bits setup object, now running it");
                                            is_bench_run = true;
                                            problem_type = "benchmark".to_string();
                                            let mut mmas = ComputationMMASBits::new(setup);
                                            mmas.set_index(0);
                                            mmas.run(&bit_state);
                                        }
                                        venom_toolkit::enumerators::BitsSetupEnum::SABitsSetup(mut setup) => {
                                            info!("Received an SA bits setup object, now running it");
                                            setup.path = format!("src-tauri/{}", setup.path);
                                            match setup.problem_type.as_str() {
                                                "benchmark" => {
                                                    problem_type = "benchmark".to_string();
                                                    is_bench_run = true;
                                                }
                                                "ks" => {
                                                    problem_type = "ks".to_string();
                                                    is_bench_run = false;
                                                }
                                                _ => panic!("Unknown problem for the bitstring searchspace"),
                                            }
                                            let mut sa = ComputationSABits::new(setup);
                                            sa.set_index(0);
                                            sa.run(&bit_state);
                                        }
                                    }
                                    if is_bench_run {
                                        // Create benchmark data file
                                        let gen_data_lock = bit_state.gen_data.lock().unwrap();
                                        let last_gen = gen_data_lock.back().unwrap();

                                        let mut data_points = vec![];
                                        let mut solutions = vec![];

                                        for gen in gen_data_lock.iter() {
                                            data_points.push(DataPoint {
                                                x_axis: gen.generation.to_string(),
                                                measurement: gen.measurement,
                                            });
                                            // Convert vector of bytes into bitstring
                                            let mut bitstring = String::new();
                                            for byte in gen.solution.iter() {
                                                bitstring = format!("{bitstring}{:08b}", byte);
                                            }
                                            // Convert bitstring to vector of usize
                                            let mut solution = vec![];
                                            for c in bitstring.chars() {
                                                if c == '1' {
                                                    solution.push(1)
                                                } else {
                                                    solution.push(0)
                                                }
                                            }
                                            solutions.push(solution);
                                        }

                                        let filedata = BenchFileData {
                                            best_fitness: last_gen.measurement,
                                            bitstr_size: *bit_state.bitstr_size.lock().unwrap(),
                                            time_spent: last_gen.time_spent,
                                            problem_type: "benchmark".to_string(),
                                            solutions,
                                            data_points,
                                        };

                                        // Send data file to central
                                        let state = MessageContent::BenchFileData(filedata);
                                        let json = serde_json::to_string(&state).unwrap();
                                        let _ = self.out.send(json);
                                        info!("Sent benchmark data file to central");
                                    } else {
                                        // Check which bitstring problem was computed
                                        match problem_type.as_str() {
                                            "ks" => {
                                                // Create knapsack data file
                                                let gen_data_lock =
                                                    bit_state.gen_data.lock().unwrap();
                                                let last_gen = gen_data_lock.back().unwrap();

                                                let mut data_points = vec![];
                                                let mut solutions = vec![];

                                                for gen in gen_data_lock.iter() {
                                                    data_points.push(DataPoint {
                                                        x_axis: gen.generation.to_string(),
                                                        measurement: gen.measurement,
                                                    });
                                                    // Convert vector of bytes into bitstring
                                                    let mut bitstring = String::new();
                                                    for byte in gen.solution.iter() {
                                                        bitstring =
                                                            format!("{bitstring}{:08b}", byte);
                                                    }
                                                    // Convert bitstring to vector of usize
                                                    let mut solution = String::new();
                                                    for (i, c) in bitstring.chars().enumerate() {
                                                        if c == '1' {
                                                            solution =
                                                                format!("{solution} Item nr. {i}");
                                                        }
                                                    }
                                                    solutions.push(solution);
                                                }

                                                let filedata = KSFileData {
                                                    problem_type: "ks".to_string(),
                                                    best_fitness: last_gen.measurement,
                                                    generations: last_gen.generation,
                                                    time_spent: last_gen.time_spent,
                                                    data_points,
                                                    solutions,
                                                };

                                                // Send data file to central
                                                let state = MessageContent::KSFileData(filedata);
                                                let json = serde_json::to_string(&state).unwrap();
                                                let _ = self.out.send(json);
                                                info!("Sent knapsack data file to central");
                                            }
                                            _ => panic!(
                                                "Unknown problem for the bitstring searchspace"
                                            ),
                                        }
                                    }
                                }
                            }
                        }
                        MessageContent::AskedForWork => {}
                        MessageContent::CheckStatus => {}
                        MessageContent::PermSols { sols: _ } => {}
                        MessageContent::TSPFileData(_) => {}
                        MessageContent::WorkerConnected => {}
                        MessageContent::AskedForTSP => {}
                        MessageContent::TSPFiles(_) => {}
                        MessageContent::BenchFileData(_) => {}
                        MessageContent::BenchFiles(_) => {}
                        MessageContent::AskedForBench => {}
                        MessageContent::AskedForKS => {}
                        MessageContent::KSFileData(_) => {}
                        MessageContent::KSFiles(_) => {}
                    }
                }
                Err(e) => {
                    error!("Could not parse status: {}\n", e);
                }
            }
        }
        Ok(())
    }
}

fn main() {
    let _ = log_to_file("worker.log", LevelFilter::Info);
    let mut ip = "127.0.0.1".to_string();
    let mut port = 5556;

    let cli = Cli::parse();
    if cli.ip.is_some() {
        ip = cli.ip.unwrap().to_string();
    }
    if cli.port.is_some() {
        port = cli.port.unwrap();
    }
    let url = format!("ws://{ip}:{port}");

    connect(url, |out| Worker { out }).unwrap();
}
