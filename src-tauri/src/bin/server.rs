use venom::MessageState;
use ws::{listen, Handler, Handshake, Message, Sender};

struct Central {
    out: Sender,
}

impl Handler for Central {
    fn on_open(&mut self, _: Handshake) -> Result<(), ws::Error> {
        println!("Worker connected");
        let state = MessageState {
            msg: String::from("Hello"),
        };
        let json = serde_json::to_string(&state).unwrap();
        let _ = self.out.broadcast(json);
        Ok(())
    }

    fn on_message(&mut self, msg: Message) -> Result<(), ws::Error> {
        if let Ok(text) = msg.into_text() {
            match serde_json::from_str::<MessageState>(&text) {
                Ok(status) => {
                    println!("Received {} from {:#?}", status.msg, self.out);
                }
                Err(e) => {
                    println!("Could not parse status: {}\n", e);
                }
            }
        }
        let state = MessageState {
            msg: String::from("Hello"),
        };
        let json = serde_json::to_string(&state).unwrap();
        let _ = self.out.broadcast(json);
        Ok(())
    }
}

fn main() {
    listen("0.0.0.0:5556", |out| Central { out }).unwrap()
}
