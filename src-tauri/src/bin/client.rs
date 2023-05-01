use std::{thread, time};

use venom::MessageState;
use ws::{connect, Handler, Handshake, Sender};

struct Client {
    out: Sender,
}
impl Handler for Client {
    fn on_open(&mut self, _: Handshake) -> Result<(), ws::Error> {
        println!("Connected");
        let sender = self.out.clone();
        thread::spawn(move || {
            send_msg(sender);
        });
        Ok(())
    }
}

fn send_msg(sender: Sender) {
    // Create initial message
    let mut state = MessageState {
        msg: String::from("Hello"),
    };

    loop {
        // Serialise the updated status and send it
        let json = serde_json::to_string(&state).unwrap();
        println!("Transmitting JSON: {}", json);
        let _ = sender.send(json);

        // Send a new update every two seconds
        thread::sleep(time::Duration::from_millis(2000));

        // Update message
        state.msg += " Hello";
    }
}

fn main() {
    connect("ws://127.0.0.1:5556", |out| Client { out }).unwrap();
}
