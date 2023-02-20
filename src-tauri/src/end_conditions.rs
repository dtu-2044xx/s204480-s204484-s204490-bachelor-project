#[derive(Debug)]
pub struct EndConditions {
    pub generation_limit: usize
}

impl EndConditions {
    pub fn init_end_conditions(generation_limit: usize) -> Self {
        Self {
            generation_limit
        }
    }
    pub fn use_gen_limit(&self) -> bool {
        true
    }
}