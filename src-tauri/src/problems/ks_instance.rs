use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct KSInstance {
    // SHOULD SUPPORT F64
    items: usize,
    weights: Vec<usize>,
    values: Vec<usize>,
    max_cap: usize,
}

impl KSInstance {
    pub fn parse(_filename: &str) -> KSInstance {
        Self {
            items: 6,
            weights: vec![1, 5, 3, 7, 4, 2],
            values: vec![2, 8, 5, 3, 6, 2],
            max_cap: 10,
        }
    }

    pub fn get_weight_for(&self, item: usize) -> usize {
        self.weights[item]
    }

    pub fn get_value_for(&self, item: usize) -> usize {
        self.values[item]
    }

    pub fn get_capacity(&self) -> usize {
        self.max_cap
    }

    pub fn get_item_amount(&self) -> usize {
        self.items
    }
}
