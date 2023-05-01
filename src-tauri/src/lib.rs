pub mod algorithms;
pub mod computations;
pub mod enumerators;
pub mod frontend_data;
pub mod helper_functions;
pub mod problems;
use serde::{Deserialize, Serialize};

/// Overall state of the audio player
#[derive(Serialize, Deserialize, Debug)]
pub struct MessageState {
    pub msg: String,
}
