use clap::Parser;
use std::net::IpAddr;
use venom_toolkit::{
    algorithms::{
        aco::mmas::computation_mmas_perm::ComputationMMASPerm,
        ea::computation_ea_perm::ComputationEAPerm,
    },
    communication::cluster::{AlgoStates, StateMessage},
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

        let state = StateMessage {
            state: AlgoStates::WorkerConnected,
        };
        let json = serde_json::to_string(&state).unwrap();
        let _ = self.out.send(json);

        Ok(())
    }

    fn on_message(&mut self, msg: Message) -> Result<(), ws::Error> {
        if let Ok(text) = msg.into_text() {
            match serde_json::from_str::<StateMessage>(&text) {
                Ok(status) => match status.state {
                    AlgoStates::MMASPermReq {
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
                        let state = StateMessage {
                            state: AlgoStates::PermSols { sols },
                        };
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.send(json);
                    }
                    AlgoStates::EAPermReq {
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
                        let state = StateMessage {
                            state: AlgoStates::PermSols { sols },
                        };
                        let json = serde_json::to_string(&state).unwrap();
                        let _ = self.out.send(json);
                    }
                    _ => {}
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
