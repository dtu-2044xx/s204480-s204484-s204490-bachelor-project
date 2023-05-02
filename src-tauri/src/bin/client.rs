use std::{thread, time};

use venom::MessageState;
use ws::{connect, Handler, Handshake, Message, Sender};

struct Client {
    out: Sender,
}
impl Handler for Client {
    fn on_open(&mut self, _: Handshake) -> Result<(), ws::Error> {
        println!("Connected");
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
        // Create initial message
        let state = MessageState {
            msg: String::from("Hello"),
        };

        // Serialise the updated status and send it
        let json = serde_json::to_string(&state).unwrap();
        println!("Transmitting JSON: {}", json);
        let _ = self.out.send(json);

        // Send a new update every two seconds
        thread::sleep(time::Duration::from_millis(500));
        Ok(())
    }
}

fn main() {
    connect("ws://127.0.0.1:5556", |out| Client { out }).unwrap();
}
