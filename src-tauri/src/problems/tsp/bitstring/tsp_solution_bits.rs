use bit_vec::BitVec;
use rand::Rng;

use crate::{
    enumerators::{FitnessFunction, MutateFunction},
    traits::TSPSolution,
};

/// Represents a TSP Solution in a bitstring search space.
#[derive(Debug, PartialEq, Clone)]
pub struct TSPSolutionBits {
    solution: BitVec,
    fitness: usize,
    fitness_func: FitnessFunction,
    mutate_func: MutateFunction,
}

impl TSPSolution<BitVec> for TSPSolutionBits {
    fn get_solution(&self) -> &BitVec {
        &self.solution
    }

    fn get_mut_solution(&mut self) -> &mut BitVec {
        &mut self.solution
    }

    fn get_fitness(&self) -> usize {
        self.fitness
    }

    fn calculate_fitness(&mut self) {
        self.fitness = 0;
        match self.fitness_func {
            FitnessFunction::OneMax => {
                for i in 0..self.solution.len() {
                    if self.solution.get(i).unwrap() {
                        self.fitness += 1;
                    }
                }
            }
            FitnessFunction::LeadingOnes => {
                for i in 0..self.solution.len() {
                    if self.solution.get(i).unwrap() {
                        self.fitness += 1;
                    } else {
                        break;
                    }
                }
            }
        }
    }

    /// Mutates itself according to function designated by the `mutate_func` attribute
    fn mutate(&mut self) {
        match self.mutate_func {
            MutateFunction::EqualDistFlip => {
                for i in 0..self.solution.len() {
                    let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
                    if r <= (1.0 / self.solution.len() as f64) {
                        let val = !self.solution[i].clone();
                        self.solution.set(i, val);
                    }
                }
            }
            _ => {}
        }
    }
}

impl TSPSolutionBits {
    /// Creates a new TSPSolution object with a bitstring of given size. The fitness value will default to 0.
    pub fn new(size: usize, fitness_func: FitnessFunction, mutate_func: MutateFunction) -> Self {
        let mut solution = BitVec::from_elem(size, false);
        let n = solution.len() as f64;
        let p = 1.0 / n;
        for i in 0..solution.len() {
            let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
            if r <= p && !solution.get(i).unwrap() {
                solution.set(i, !solution[i]);
            }
        }
        Self {
            solution,
            fitness: 0,
            fitness_func,
            mutate_func,
        }
    }

    /// Creates a new TSPSolution object with specific attribute values.
    pub fn new_raw(
        solution: BitVec,
        fitness: usize,
        fitness_func: FitnessFunction,
        mutate_func: MutateFunction,
    ) -> Self {
        Self {
            solution,
            fitness,
            fitness_func,
            mutate_func,
        }
    }

    // Creates a new TSPSolution object with specific flip probabilities for each bit.
    pub fn new_probs(
        probs: Vec<f64>,
        fitness_func: FitnessFunction,
        mutate_func: MutateFunction,
    ) -> Self {
        let mut solution = BitVec::from_elem(probs.len(), false);
        for i in 0..solution.len() {
            let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
            if r <= probs.get(i).unwrap().clone() {
                solution.set(i, true);
            }
        }
        Self {
            solution,
            fitness: 0,
            fitness_func,
            mutate_func,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new() {
        let tsp_sol_1: TSPSolutionBits =
            TSPSolutionBits::new(8, FitnessFunction::OneMax, MutateFunction::EqualDistFlip);
        assert_eq!(tsp_sol_1.solution.len(), 8);

        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_2: TSPSolutionBits = TSPSolutionBits {
            solution,
            fitness: 0,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
        };
        assert!(tsp_sol_2
            .solution
            .eq_vec(&[true, true, false, true, true, false, true, false]));
        assert_eq!(tsp_sol_2.fitness, 0);
    }

    #[test]
    fn test_new_probs() {
        let tsp_sol: TSPSolutionBits = TSPSolutionBits::new_probs(
            vec![1., 1., 0., 0., 1.],
            FitnessFunction::OneMax,
            MutateFunction::None,
        );
        assert_eq!(tsp_sol.solution.len(), 5);
        assert!(tsp_sol.solution.eq_vec(&[true, true, false, false, true]));
    }

    #[test]
    fn test_get_solution() {
        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol: TSPSolutionBits = TSPSolutionBits {
            solution: solution.clone(),
            fitness: 0,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
        };
        assert_eq!(tsp_sol.get_solution(), &solution);
    }

    #[test]
    fn test_get_fitness() {
        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol: TSPSolutionBits = TSPSolutionBits {
            solution,
            fitness: 0,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
        };
        assert_eq!(tsp_sol.get_fitness(), 0);
    }

    #[test]
    fn test_calculate_fitness() {
        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let mut tsp_sol_1: TSPSolutionBits = TSPSolutionBits {
            solution: solution.clone(),
            fitness: 0,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
        };
        tsp_sol_1.calculate_fitness();
        assert_eq!(tsp_sol_1.fitness, 5);
        let mut tsp_sol_2: TSPSolutionBits = TSPSolutionBits {
            solution,
            fitness: 0,
            fitness_func: FitnessFunction::LeadingOnes,
            mutate_func: MutateFunction::EqualDistFlip,
        };
        tsp_sol_2.calculate_fitness();
        assert_eq!(tsp_sol_2.fitness, 2);
    }
}
