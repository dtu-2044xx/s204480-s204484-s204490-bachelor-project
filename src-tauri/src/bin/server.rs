use venom::MessageState;
use ws::{listen, Message};

fn main() {
    listen("0.0.0.0:5556", |_out| {
        move |msg: Message| {
            if let Ok(text) = msg.into_text() {
                match serde_json::from_str::<MessageState>(&text) {
                    Ok(status) => println!("{}", status.msg),
                    Err(e) => println!("Could not parse status: {}\n", e),
                }
            }
            Ok(())
        }
    })
    .unwrap()
}
