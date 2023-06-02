// File written by Gustav (s204490)
use super::Instance;
use serde::{Deserialize, Serialize};
use std::{fs::File, path::Path};

/// A data structure that represents a Knapsack problem
///
/// It is created from a JSON file containing the same attributes as this struct
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct KSInstance {
    /// The amount of items
    items: usize,
    /// A vector of weights for each item
    weights: Vec<f64>,
    /// A vector of values for each item
    values: Vec<f64>,
    /// The maximum capacity of the knapsack
    max_cap: f64,
}

impl KSInstance {
    /// Returns the weight of the given item index
    pub fn get_weight_for(&self, item_index: usize) -> f64 {
        self.weights[item_index]
    }

    /// Returns the value of the given item index
    pub fn get_value_for(&self, item_index: usize) -> f64 {
        self.values[item_index]
    }

    pub fn get_capacity(&self) -> f64 {
        self.max_cap
    }

    pub fn get_item_amount(&self) -> usize {
        self.items
    }
}

impl Instance<KSInstance> for KSInstance {
    fn parse(filename: &str) -> KSInstance {
        let json_file_path = Path::new(filename);
        let file = File::open(json_file_path).expect("Error in opening knapsack file");
        serde_json::from_reader(file).expect("Error in parsing knapsack file")
    }
}
