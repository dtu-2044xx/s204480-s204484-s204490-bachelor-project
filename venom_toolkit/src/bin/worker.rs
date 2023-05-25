use clap::Parser;
use std::{
    collections::VecDeque,
    net::IpAddr,
    sync::{Arc, Mutex},
};
use venom_toolkit::{
    algorithms::{
        aco::mmas::computation_mmas_perm::ComputationMMASPerm,
        ea::computation_ea_perm::ComputationEAPerm, sa::computation_sa_perm::ComputationSAPerm,
    },
    communication::{
        cluster::{DataPoint, MessageContent, StateData, TSPFileData},
        PermMultiData, PermState,
    },
    computations::PermComputation,
    searchspace::perm_solution::PermSolution,
};
use ws::{connect, Handler, Handshake, Message, Sender};

#[derive(Debug, Parser)]
struct Cli {
    /// Optional IP override. Default is 127.0.0.1
    #[arg(long)]
    ip: Option<IpAddr>,
    /// Optional port override. Default is 5556
    #[arg(short, long, value_parser = clap::value_parser!(u16).range(1..))]
    port: Option<u16>,
}

struct Worker {
    out: Sender,
}
impl Handler for Worker {
    fn on_open(&mut self, _: Handshake) -> Result<(), ws::Error> {
        println!("Connected to central");

        let state = MessageContent::WorkerConnected;
        let json = serde_json::to_string(&state).unwrap();
        let _ = self.out.send(json);

        Ok(())
    }

    fn on_message(&mut self, msg: Message) -> Result<(), ws::Error> {
        if let Ok(text) = msg.into_text() {
            match serde_json::from_str::<MessageContent>(&text) {
                Ok(state) => match state {
                    MessageContent::MMASPermReq {
                        amount,
                        problem_instance,
                        alpha,
                        beta,
                        phero,
                    } => {
                        let mut sols: Vec<PermSolution> = vec![];
                        for _ in 0..amount {
                            ComputationMMASPerm::create_new_solution(
                                &problem_instance,
                                alpha,
                                beta,
                                &phero,
                                &mut sols,
                            );
                        }
                        let state = MessageContent::PermSols { sols };
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.send(json);
                    }
                    MessageContent::EAPermReq {
                        amount,
                        parents,
                        crossover_method,
                    } => {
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
                    MessageContent::NotifyWorkers => {
                        let state = MessageContent::AskedForWork;
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.send(json);
                    }
                    MessageContent::SetupObj(setup) => {
                        // Run the algorithm correct algorithm
                        let init_perm_multi_data = PermMultiData {
                            measurements: vec![0.; 1],
                            solutions: vec![vec![]; 1],
                            begun_runs: vec![false; 1],
                            finished_runs: vec![false; 1],
                            done: false,
                            time_spent: 0,
                        };
                        let perm_state = PermState {
                            gen_data: Arc::new(Mutex::new(VecDeque::new())),
                            tsp_instance: Arc::new(Mutex::new(vec![])),
                            next: Arc::new(Mutex::new(0)),
                            stop: Arc::new(Mutex::new(false)),
                            multi: Arc::new(Mutex::new(init_perm_multi_data)),
                            ip: Arc::new(Mutex::new("127.0.0.1:5556".to_string())),
                        };
                        let is_perm_run = true;
                        match setup {
                            venom_toolkit::enumerators::SetupObjs::EAPerm(mut setup) => {
                                setup.cluster_computation = false;
                                setup.file_path = format!("src-tauri/{}", setup.file_path);
                                let mut ea = ComputationEAPerm::new(setup);
                                ea.set_index(0);
                                ea.run(&perm_state);
                            }
                            venom_toolkit::enumerators::SetupObjs::MMASPerm(mut setup) => {
                                setup.cluster_computation = false;
                                setup.file_path = format!("src-tauri/{}", setup.file_path);
                                let mut mmas = ComputationMMASPerm::new(setup);
                                mmas.set_index(0);
                                mmas.run(&perm_state);
                            }
                            venom_toolkit::enumerators::SetupObjs::SAPerm(mut setup) => {
                                setup.file_path = format!("src-tauri/{}", setup.file_path);
                                let mut sa = ComputationSAPerm::new(setup);
                                sa.set_index(0);
                                sa.run(&perm_state);
                            }
                            _ => {}
                        }
                        if is_perm_run {
                            // Create data file
                            let gen_data_lock = perm_state.gen_data.lock().unwrap();
    
                            let last_gen = gen_data_lock.back().unwrap();
    
                            let mut fitnesses = vec![];
                            let mut generations = vec![];
                            let mut solution_history = vec![];
                            let mut fitness_data = vec![];
    
                            for gen in gen_data_lock.iter() {
                                fitnesses.push(gen.fitness);
                                generations.push(gen.generation);
                                solution_history.push(gen.solution.clone());
                                fitness_data.push(DataPoint {
                                    gen_s: gen.generation.to_string(),
                                    fitness: gen.fitness,
                                });
                            }
    
                            let state_data = StateData {
                                done: true,
                                fitnesses,
                                generations,
                                solution: last_gen.solution.clone(),
                            };
    
                            let genes_lock = perm_state.tsp_instance.lock().unwrap();
    
                            let filedata = TSPFileData {
                                problem_type: "tsp".to_string(),
                                absolute_difference: last_gen.absolute_difference,
                                percentage_difference: last_gen.percentage_difference,
                                time_spent: last_gen.time_spent,
                                optimal_fitness: last_gen.optimal_fitness,
                                best_fitness: last_gen.fitness,
                                generation: last_gen.generation,
                                start_drawing: true,
                                fitness_data,
                                solution_history,
                                state_data,
                                genes: genes_lock.clone(),
                            };
    
                            // Send data file to central
                            let state = MessageContent::TSPFileData(filedata);
                            let json = serde_json::to_string(&state).unwrap();
                            let _ = self.out.send(json);
                        }
                    }
                    MessageContent::AskedForWork => {}
                    MessageContent::CheckStatus => {}
                    MessageContent::PermSols { sols: _ } => {}
                    MessageContent::TSPFileData(_) => {}
                    MessageContent::WorkerConnected => {}
                    MessageContent::AskedForTSP => {}
                    MessageContent::TSPFiles(_) => {}
                },
                Err(e) => {
                    println!("Could not parse status: {}\n", e);
                }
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
    let url = format!("ws://{ip}:{port}");

    connect(url, |out| Worker { out }).unwrap();
}
