use rand::{thread_rng, Rng};
use serde::{Deserialize, Serialize};

use crate::problems::{ks::ks_instance::KSInstance, Solution};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KSSolution {
    solution: Vec<usize>,
    fitness: usize,
    ks_instance: KSInstance,
}

impl Solution<Vec<usize>> for KSSolution {
    fn get_solution(&self) -> &Vec<usize> {
        &self.solution
    }

    fn get_mut_solution(&mut self) -> &mut Vec<usize> {
        &mut self.solution
    }

    fn get_fitness(&self) -> usize {
        self.fitness
    }

    fn calculate_fitness(&mut self) {
        self.fitness = 0;
        let mut capacity_used = 0;
        for item in 0..self.solution.len() {
            if self.solution[item] == 1 {
                self.fitness += self.ks_instance.get_value_for(item);
                capacity_used += self.ks_instance.get_weight_for(item);
            }
        }
        if capacity_used > self.ks_instance.get_capacity() {
            self.fitness = 0
        }
    }

    fn mutate(&mut self) {
        for index in 0..self.solution.len() {
            let r = thread_rng().gen_range(0.0..1.0);
            if r <= (1.0 / self.solution.len() as f64) {
                if self.solution[index] == 1 {
                    self.solution[index] = 0
                } else {
                    self.solution[index] = 1
                }
            }
        }
    }
}

impl KSSolution {
    pub fn new(ks_instance: KSInstance) -> Self {
        let mut solution = vec![];
        for _ in 0..ks_instance.get_item_amount() {
            solution.push(thread_rng().gen_range(0..1));
        }
        Self {
            solution,
            fitness: 0,
            ks_instance,
        }
    }

    pub fn new_raw(solution: Vec<usize>, fitness: usize, ks_instance: KSInstance) -> Self {
        Self {
            solution,
            fitness,
            ks_instance,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new() {
        let ks_instance = KSInstance::parse("");
        let sol = KSSolution::new(ks_instance);
        assert_eq!(sol.solution.len(), 6);
    }

    #[test]
    fn test_calculate_fitness() {
        let ks_instance = KSInstance::parse("");
        let mut sol = KSSolution::new_raw(vec![1, 0, 0, 1, 0, 1], 0, ks_instance);
        sol.calculate_fitness();
        assert_eq!(sol.fitness, 7);
    }
}
