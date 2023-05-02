use venom::{
    problems::{tsp::perm::tsp_solution_perm::TSPSolutionPerm, TSPSolution},
    MessageState,
};
use ws::{connect, Handler, Handshake, Message, Sender};

struct Worker {
    out: Sender,
}
impl Handler for Worker {
    fn on_open(&mut self, _: Handshake) -> Result<(), ws::Error> {
        println!("Connected to central");

        let state = MessageState {
            state: venom::AlgoStates::WorkerConnected,
        };
        let json = serde_json::to_string(&state).unwrap();
        let _ = self.out.send(json);

        Ok(())
    }

    fn on_message(&mut self, msg: Message) -> Result<(), ws::Error> {
        if let Ok(text) = msg.into_text() {
            match serde_json::from_str::<MessageState>(&text) {
                Ok(status) => match status.state {
                    venom::AlgoStates::MMASSolReq {
                        amount,
                        path,
                        alpha,
                        beta,
                        phero,
                    } => {
                        let mut sols: Vec<TSPSolutionPerm> = vec![];
                        for _ in 0..amount {
                            let mut sol = TSPSolutionPerm::new_probs(&path, alpha, beta, &phero);
                            sol.calculate_fitness();
                            sols.push(sol);
                        }
                        let state = MessageState {
                            state: venom::AlgoStates::TSPPermSols { sols },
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
    connect("ws://127.0.0.1:5556", |out| Worker { out }).unwrap();
}
