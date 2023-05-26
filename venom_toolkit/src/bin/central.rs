use clap::Parser;
use std::{
    collections::VecDeque,
    net::IpAddr,
    sync::{Arc, Mutex},
};
use venom_toolkit::{
    communication::cluster::{BenchFileData, KSFileData, MessageContent, TSPFileData},
    enumerators::SetupObjs,
    searchspace::perm_solution::PermSolution,
};
use ws::{listen, Handler, Message, Sender};

#[derive(Debug, Parser)]
struct Cli {
    /// Optional IP override. Default is 127.0.0.1
    #[arg(long)]
    ip: Option<IpAddr>,
    /// Optional port override. Default is 5556
    #[arg(short, long, value_parser = clap::value_parser!(u16).range(1..))]
    port: Option<u16>,
}

#[derive(Debug)]
struct Central {
    out: Sender,
    sols: Arc<Mutex<Vec<PermSolution>>>,
    workers: Arc<Mutex<usize>>,
    request_amount: Arc<Mutex<usize>>,
    work_queue: Arc<Mutex<VecDeque<SetupObjs>>>,
    tsp_files: Arc<Mutex<Vec<TSPFileData>>>,
    bench_files: Arc<Mutex<Vec<BenchFileData>>>,
    ks_files: Arc<Mutex<Vec<KSFileData>>>,
}

impl Handler for Central {
    fn on_close(&mut self, code: ws::CloseCode, _: &str) {
        if code == ws::CloseCode::Abnormal {
            let mut workers_lock = self.workers.lock().unwrap();
            *workers_lock -= 1;
            println!("Workers connected: {}", *workers_lock);
            drop(workers_lock);
        }
    }

    fn on_message(&mut self, msg: Message) -> Result<(), ws::Error> {
        if let Ok(text) = msg.into_text() {
            match serde_json::from_str::<MessageContent>(&text) {
                Ok(state) => match state {
                    // Receiving solutions from worker
                    MessageContent::PermSols { sols } => {
                        let mut sols_lock = self.sols.lock().unwrap();
                        for sol in sols {
                            sols_lock.push(sol);
                        }
                        drop(sols_lock);
                    }
                    // Receiving request from user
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
                    }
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
                    }
                    MessageContent::WorkerConnected => {
                        let mut workers_lock = self.workers.lock().unwrap();
                        *workers_lock += 1;
                        println!("Workers connected: {}", *workers_lock);
                        drop(workers_lock);
                    }
                    MessageContent::CheckStatus => {
                        let workers_lock = self.workers.lock().unwrap();
                        if *workers_lock > 0 {
                            let _ = self.out.send(serde_json::to_string(&true).unwrap());
                        } else {
                            let _ = self.out.send(serde_json::to_string(&false).unwrap());
                        }
                        drop(workers_lock);
                    }
                    MessageContent::SetupObj(setup) => {
                        // Receive EA perm setup object, which is pushed into queue
                        let mut ea_perm_lock = self.work_queue.lock().unwrap();
                        ea_perm_lock.push_back(setup);
                        // Notify workers
                        let state = MessageContent::NotifyWorkers;
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.broadcast(json);
                        drop(ea_perm_lock);
                    }
                    MessageContent::TSPFileData(file) => {
                        // Receives file from a worker, and stores it
                        println!("Received tsp file");
                        let mut tsp_files_lock = self.tsp_files.lock().unwrap();
                        tsp_files_lock.push(file);
                        let state = MessageContent::TSPFiles(tsp_files_lock.to_vec());
                        drop(tsp_files_lock);
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.broadcast(json);
                    }
                    MessageContent::AskedForWork => {
                        // Asked by worker to receive a setup object
                        let mut ea_perm_lock = self.work_queue.lock().unwrap();
                        if let Some(setup) = ea_perm_lock.pop_front() {
                            drop(ea_perm_lock);
                            let state = MessageContent::SetupObj(setup);
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.send(json);
                        }
                    }
                    MessageContent::AskedForTSP => {
                        // User asked for tsp files
                        let tsp_files_lock = self.tsp_files.lock().unwrap();
                        let state = MessageContent::TSPFiles(tsp_files_lock.to_vec());
                        drop(tsp_files_lock);
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.send(json);

                        println!("Sent tsp files");
                    }
                    MessageContent::AskedForBench => {
                        let bench_files_lock = self.bench_files.lock().unwrap();
                        let state = MessageContent::BenchFiles(bench_files_lock.to_vec());
                        drop(bench_files_lock);
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.send(json);

                        println!("Sent bench files");
                    }
                    MessageContent::AskedForKS => {
                        let ks_files_lock = self.ks_files.lock().unwrap();
                        let state = MessageContent::KSFiles(ks_files_lock.to_vec());
                        drop(ks_files_lock);
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.send(json);

                        println!("Sent ks files");
                    }
                    MessageContent::BenchFileData(file) => {
                        // Receives file from a worker, and stores it
                        println!("Received bench file");
                        let mut bench_files_lock = self.bench_files.lock().unwrap();
                        bench_files_lock.push(file);
                        let state = MessageContent::BenchFiles(bench_files_lock.to_vec());
                        drop(bench_files_lock);
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.broadcast(json);
                    }
                    MessageContent::KSFileData(file) => {
                        // Receives file from a worker, and stores it
                        println!("Received ks file");
                        let mut ks_files_lock = self.ks_files.lock().unwrap();
                        ks_files_lock.push(file);
                        let state = MessageContent::KSFiles(ks_files_lock.to_vec());
                        drop(ks_files_lock);
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.broadcast(json);
                    }
                    MessageContent::KSFiles(_) => {}
                    MessageContent::BenchFiles(_) => {}
                    MessageContent::TSPFiles(_) => {}
                    MessageContent::NotifyWorkers => {}
                },
                Err(e) => {
                    println!("Could not parse the incoming state: {}\n", e);
                }
            }
            // Check if all solutions has been made
            let d = *self.request_amount.lock().unwrap();
            let sol_len = self.sols.lock().unwrap().len();
            if d != 0 && d == sol_len {
                let state = MessageContent::PermSols {
                    sols: self.sols.lock().unwrap().clone(),
                };
                let json = serde_json::to_string(&state).unwrap();
                let _ = self.out.broadcast(json);
                *self.sols.lock().unwrap() = vec![];
                *self.request_amount.lock().unwrap() = 0;
            }
        }
        Ok(())
    }
}

fn main() {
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
