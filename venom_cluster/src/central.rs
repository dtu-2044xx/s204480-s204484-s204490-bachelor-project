// File written by Gustav (s204490)
use clap::Parser;
use log::{error, info, LevelFilter};
use simple_logging::log_to_file;
use std::{
    collections::VecDeque,
    net::Ipv4Addr,
    sync::{Arc, Mutex},
};
use venom_toolkit::{
    communication::cluster::{BenchFileData, KSFileData, MessageContent, TSPFileData},
    enumerators::SetupObjs,
    searchspace::perm_solution::PermSolution,
};
use ws::{listen, Handler, Message, Sender};

/// Represents the CLI arguments the executable can take
#[derive(Debug, Parser)]
struct Cli {
    /// Optional IP override. Default is 127.0.0.1
    #[arg(long)]
    ip: Option<Ipv4Addr>,
    /// Optional port override. Default is 5556
    #[arg(short, long, value_parser = clap::value_parser!(u16).range(1..))]
    port: Option<u16>,
}

/// A data structure containing global variables that are accessible by all connections
#[derive(Debug)]
struct Central {
    /// Represents the outgoing connection. Use this to send outgoing data
    out: Sender,
    /// A vectorr of `PermSolution` objects, used when the cluster has to compute solutions for a client
    sols: Arc<Mutex<Vec<PermSolution>>>,
    /// A counter of how many workers are connected
    workers: Arc<Mutex<usize>>,
    /// The amount of solutions requested by a client
    request_amount: Arc<Mutex<usize>>,
    /// A vector of `SetupObjs` that workers can pop from in order to gain work
    work_queue: Arc<Mutex<VecDeque<SetupObjs>>>,
    /// A vector of precompued tsp data files, which a client can request
    tsp_files: Arc<Mutex<Vec<TSPFileData>>>,
    /// A vector of precompued benchmark data files, which a client can request
    bench_files: Arc<Mutex<Vec<BenchFileData>>>,
    /// A vector of precompued knapsack data files, which a client can request
    ks_files: Arc<Mutex<Vec<KSFileData>>>,
}

impl Handler for Central {
    /// When a connection is closed with an Abnormal closecode, it is assumed worker disconnected. This is not a robust solution
    fn on_close(&mut self, code: ws::CloseCode, _: &str) {
        if code == ws::CloseCode::Abnormal {
            let mut workers_lock = self.workers.lock().unwrap();
            *workers_lock -= 1;
            info!("Workers connected: {}", *workers_lock);
            drop(workers_lock);
        }
    }

    /// Upon receiving a message it is parsed as a `MessageContent` enum which is then matched in order to handle the request or response properly
    fn on_message(&mut self, msg: Message) -> Result<(), ws::Error> {
        if let Ok(text) = msg.into_text() {
            match serde_json::from_str::<MessageContent>(&text) {
                Ok(state) => {
                    match state {
                        // Receiving solutions from worker
                        MessageContent::PermSols { sols } => {
                            info!("Received some solutions from a worker");
                            let mut sols_lock = self.sols.lock().unwrap();
                            for sol in sols {
                                sols_lock.push(sol);
                            }
                            drop(sols_lock);
                        }
                        // Receiving a MMAS permutation request from a client
                        MessageContent::MMASPermReq {
                            amount,
                            problem_instance: tsp_instance,
                            alpha,
                            beta,
                            phero,
                        } => {
                            *self.request_amount.lock().unwrap() = amount;
                            let w = *self.workers.lock().unwrap();
                            let state = MessageContent::MMASPermReq {
                                amount: amount / w,
                                problem_instance: tsp_instance,
                                alpha,
                                beta,
                                phero,
                            };
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.broadcast(json);
                            info!("Received a MMAS perm request from a client. Broadcast it to workers")
                        }
                        // Receiving a EA permutation request from a client
                        MessageContent::EAPermReq {
                            amount,
                            parents,
                            crossover_function: crossover_method,
                        } => {
                            *self.request_amount.lock().unwrap() = amount;
                            let w = *self.workers.lock().unwrap();
                            let state = MessageContent::EAPermReq {
                                amount: amount / w,
                                parents,
                                crossover_function: crossover_method,
                            };
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.broadcast(json);
                            info!("Received an EA perm request from a client. Broadcast it to workers")
                        }
                        // When a worker connects the counter is incremented
                        MessageContent::WorkerConnected => {
                            let mut workers_lock = self.workers.lock().unwrap();
                            *workers_lock += 1;
                            info!("Workers connected: {}", *workers_lock);
                            drop(workers_lock);
                        }
                        // When a client asks the a boolean value is sent back depending on if there are any workers connected
                        MessageContent::CheckStatus => {
                            let workers_lock = self.workers.lock().unwrap();
                            if *workers_lock > 0 {
                                let _ = self.out.send(serde_json::to_string(&true).unwrap());
                                info!("A client requested status and got: {}", true);
                            } else {
                                let _ = self.out.send(serde_json::to_string(&false).unwrap());
                                info!("A client requested status and got: {}", false);
                            }
                            drop(workers_lock);
                        }
                        // A setup object from the user, which needs to be fully computed on the cluster
                        MessageContent::SetupObj(setup) => {
                            // Receive a setup object, which is pushed into the work queue
                            let mut work_queue_lock = self.work_queue.lock().unwrap();
                            work_queue_lock.push_back(setup);
                            // Notify workers
                            let state = MessageContent::NotifyWorkers;
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.broadcast(json);
                            drop(work_queue_lock);
                            info!("Received a setup object from a client. Broadcast it to workers")
                        }
                        // Receives tsp data file from a worker, and stores it
                        MessageContent::TSPFileData(file) => {
                            let mut tsp_files_lock = self.tsp_files.lock().unwrap();
                            tsp_files_lock.push(file);
                            let state = MessageContent::TSPFiles(tsp_files_lock.to_vec());
                            drop(tsp_files_lock);
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.broadcast(json);
                            info!("Received a tsp data file from a worker. Broadcast it to client");
                        }
                        // Receives benchmark file from a worker, and stores it
                        MessageContent::BenchFileData(file) => {
                            let mut bench_files_lock = self.bench_files.lock().unwrap();
                            bench_files_lock.push(file);
                            let state = MessageContent::BenchFiles(bench_files_lock.to_vec());
                            drop(bench_files_lock);
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.broadcast(json);
                            info!("Received a benchmark data file from a worker. Broadcast it to client");
                        }
                        // Receives knapsack file from a worker, and stores it
                        MessageContent::KSFileData(file) => {
                            let mut ks_files_lock = self.ks_files.lock().unwrap();
                            ks_files_lock.push(file);
                            let state = MessageContent::KSFiles(ks_files_lock.to_vec());
                            drop(ks_files_lock);
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.broadcast(json);
                            info!("Received a knapsack data file from a worker. Broadcast it to client");
                        }
                        // Client asked for tsp files and they are sent back
                        MessageContent::AskedForTSP => {
                            let tsp_files_lock = self.tsp_files.lock().unwrap();
                            let state = MessageContent::TSPFiles(tsp_files_lock.to_vec());
                            drop(tsp_files_lock);
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.send(json);
                            info!("Sent tsp data files to client that asked");
                        }
                        // Client asked for benchmark files and they are sent back
                        MessageContent::AskedForBench => {
                            let bench_files_lock = self.bench_files.lock().unwrap();
                            let state = MessageContent::BenchFiles(bench_files_lock.to_vec());
                            drop(bench_files_lock);
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.send(json);
                            info!("Sent benchmark data files to client that asked");
                        }
                        // Client asked for knapsack files and they are sent back
                        MessageContent::AskedForKS => {
                            let ks_files_lock = self.ks_files.lock().unwrap();
                            let state = MessageContent::KSFiles(ks_files_lock.to_vec());
                            drop(ks_files_lock);
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.send(json);
                            info!("Sent knapsack data files to client that asked");
                        }
                        // Asked by workers in order to receive a setup object
                        MessageContent::AskedForWork => {
                            let mut work_queue_lock = self.work_queue.lock().unwrap();
                            if let Some(setup) = work_queue_lock.pop_front() {
                                drop(work_queue_lock);
                                let state = MessageContent::SetupObj(setup);
                                let json = serde_json::to_string(&state).unwrap();
                                let _ = self.out.send(json);
                            }
                            info!("Sent available work to worker that asked");
                        }
                        MessageContent::KSFiles(_) => {}
                        MessageContent::BenchFiles(_) => {}
                        MessageContent::TSPFiles(_) => {}
                        MessageContent::NotifyWorkers => {}
                    }
                }
                Err(e) => {
                    error!("Could not parse the incoming message: {}\n", e);
                }
            }
            // Check if all solutions has been made. Only relevant for when a client has requested solutions to be made with the cluster
            let amount = *self.request_amount.lock().unwrap();
            let sol_len = self.sols.lock().unwrap().len();
            if amount != 0 && amount == sol_len {
                let state = MessageContent::PermSols {
                    sols: self.sols.lock().unwrap().clone(),
                };
                let json = serde_json::to_string(&state).unwrap();
                let _ = self.out.broadcast(json);
                info!("All solutions were made. Broadcast to client");
                *self.sols.lock().unwrap() = vec![];
                *self.request_amount.lock().unwrap() = 0;
            }
        }
        Ok(())
    }
}

fn main() {
    let _ = log_to_file("central.log", LevelFilter::Info);
    let mut ip = "127.0.0.1".to_string();
    let mut port = 5556;

    let cli = Cli::parse();
    if cli.ip.is_some() {
        ip = cli.ip.unwrap().to_string();
    }
    if cli.port.is_some() {
        port = cli.port.unwrap();
    }
    let addr = format!("{ip}:{port}");

    let request_amount = Arc::new(Mutex::new(0));
    let sols = Arc::new(Mutex::new(vec![]));
    let workers = Arc::new(Mutex::new(0));
    let ea_perm_queue = Arc::new(Mutex::new(VecDeque::new()));
    let tsp_files = Arc::new(Mutex::new(vec![]));
    let bench_files = Arc::new(Mutex::new(vec![]));
    let ks_files = Arc::new(Mutex::new(vec![]));

    listen(addr, |out| Central {
        out,
        sols: Arc::clone(&sols),
        request_amount: Arc::clone(&request_amount),
        workers: Arc::clone(&workers),
        work_queue: Arc::clone(&ea_perm_queue),
        tsp_files: Arc::clone(&tsp_files),
        bench_files: Arc::clone(&bench_files),
        ks_files: Arc::clone(&ks_files),
    })
    .unwrap()
}
