use std::{fs::File, path::Path};

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct KSInstance {
    items: usize,
    weights: Vec<usize>,
    values: Vec<usize>,
    max_cap: usize,
}

impl KSInstance {
    pub fn parse(filename: &str) -> KSInstance {
        let json_file_path = Path::new(filename);
        let file = File::open(json_file_path).expect("Error in opening knapsack file");
        serde_json::from_reader(file).expect("Error in parsing knapsack file")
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
