use bit_vec::BitVec;
use rand::{thread_rng, Rng};

use crate::{
    enumerators::{FitnessFunction, MutateFunction},
    problems::ProblemInstances,
};

use super::Solution;

/// Represents a TSP Solution in a bitstring search space.
#[derive(Debug, PartialEq, Clone)]
pub struct BitsSolution {
    solution: BitVec,
    fitness: usize,
    fitness_func: FitnessFunction,
    mutate_func: MutateFunction,
    next_pos: isize,
    l: f64,
    problem_instance: ProblemInstances,
}

impl Solution<BitVec> for BitsSolution {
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
            FitnessFunction::KS => {
                match self.problem_instance.clone() {
                    ProblemInstances::KS(ks_instance) => {
                        let mut used_capacity = 0;
                        for item in 0..self.solution.len() {
                            if self.solution.get(item).unwrap() {
                                // If the item is in the solution, then add its value and weight
                                self.fitness += ks_instance.get_value_for(item);
                                used_capacity += ks_instance.get_weight_for(item);
                            }
                        }
                        // If the weight is exceeded then set fitness to 0
                        if used_capacity > ks_instance.get_capacity() {
                            self.fitness = 0
                        }
                    }
                    _ => panic!("Only the knapsack problem can use its fitness function"),
                }
            }
            FitnessFunction::TSP => panic!("TSP is not supported in the bitstring searchspace"),
        }
    }

    /// Mutates itself according to function designated by the `mutate_func` attribute
    fn mutate(&mut self) {
        match self.mutate_func {
            MutateFunction::EqualDistFlip => {
                for i in 0..self.solution.len() {
                    let r: f64 = thread_rng().gen_range(0.0..1.0);
                    if r <= (1.0 / self.solution.len() as f64) {
                        let val = !self.solution[i].clone();
                        self.solution.set(i, val);
                    }
                }
            }
            MutateFunction::EqualDistFlipImproved => {
                let mut start: isize = 0;
                let n: isize = self.solution.len() as isize;
                let mut next: isize = self.get_calc_next_pos(n - 1);
                // Keep computing mutation sites and flip this boolean value while still inside the bitstring
                while next != -1 {
                    let index: usize = (start + next) as usize;
                    self.solution.set(index, !self.solution[index]);
                    self.calculate_fitness();
                    start += next + 1;
                    next = self.get_calc_next_pos(n - start - 1);
                }
            }
            MutateFunction::RLS => {
                let index = thread_rng().gen_range(0..self.solution.len());
                self.solution.set(index, !self.solution[index]);
            }
            _ => panic!("This mutation function is not supported in the bitstring searchspace"),
        }
    }
}

impl BitsSolution {
    pub fn set_next_pos(&mut self, next_pos: isize) {
        self.next_pos = next_pos;
    }
    pub fn get_next_pos(&self) -> isize {
        self.next_pos
    }
    /// Helper function for MutateFunction::EqualDistFlipImproved
    /// Returns the position of the next mutation site or -1 if it's outside of the bitstring. Updates 'self.next_pos' accordingly
    /// Computes the next mutation site if necessary
    pub fn get_calc_next_pos(&mut self, length: isize) -> isize {
        // If no position is available, create one
        if self.next_pos < 0 {
            let r: f64 = thread_rng().gen_range(0.0..1.0);
            let num: f64 = (r.log10() / self.l).floor();
            self.next_pos = num as isize;
        }
        // The position is outside of the current solution, so save it for next one and return '-1'
        if self.next_pos > length {
            self.next_pos = self.next_pos - length - 1;
            return -1;
        // The position is in the current solution, so return the position and set the value of 'self.next_pos' to '-1' indicating a new value should be generated next time
        } else {
            let pos: isize = self.next_pos;
            self.next_pos = -1;
            return pos;
        }
    }

    /// Creates a new TSPSolution object with a bitstring of given size. The fitness value will default to 0.
    pub fn new(
        size: usize,
        fitness_func: FitnessFunction,
        mutate_func: MutateFunction,
        problem_instance: ProblemInstances,
    ) -> Self {
        let mut solution = BitVec::from_elem(size, false);
        for i in 0..solution.len() {
            let r: f64 = thread_rng().gen_range(0.0..1.0);
            if r <= 0.5 && !solution.get(i).unwrap() {
                solution.set(i, !solution[i]);
            }
        }

        Self {
            solution,
            fitness: 0,
            fitness_func,
            mutate_func,
            next_pos: -1,
            l: (1. - 1. / size as f64).log10(), // which logarithm should be used here or does it not matter?
            problem_instance,
        }
    }

    /// Creates a new TSPSolution object with specific attribute values.
    pub fn new_raw(
        solution: BitVec,
        fitness: usize,
        fitness_func: FitnessFunction,
        mutate_func: MutateFunction,
    ) -> Self {
        let solution_clone = solution.clone();
        Self {
            solution,
            fitness,
            fitness_func,
            mutate_func,
            next_pos: -1,
            l: (1. - 1. / solution_clone.len() as f64).log10(),
            problem_instance: ProblemInstances::Benchmark,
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
            let r: f64 = thread_rng().gen_range(0.0..1.0);
            if r <= probs.get(i).unwrap().clone() {
                solution.set(i, true);
            }
        }
        Self {
            solution,
            fitness: 0,
            fitness_func,
            mutate_func,
            next_pos: -1,
            l: 5.,
            problem_instance: ProblemInstances::Benchmark,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new() {
        let tsp_sol_1: BitsSolution = BitsSolution::new(
            8,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            ProblemInstances::Benchmark,
        );
        assert_eq!(tsp_sol_1.solution.len(), 8);

        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_2: BitsSolution = BitsSolution {
            solution,
            fitness: 0,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
            next_pos: -1,
            l: 5.,
            problem_instance: ProblemInstances::Benchmark,
        };
        assert!(tsp_sol_2
            .solution
            .eq_vec(&[true, true, false, true, true, false, true, false]));
        assert_eq!(tsp_sol_2.fitness, 0);
    }

    #[test]
    fn test_new_probs() {
        let tsp_sol: BitsSolution = BitsSolution::new_probs(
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
        let tsp_sol: BitsSolution = BitsSolution {
            solution: solution.clone(),
            fitness: 0,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
            next_pos: -1,
            l: 5.,
            problem_instance: ProblemInstances::Benchmark,
        };
        assert_eq!(tsp_sol.get_solution(), &solution);
    }

    #[test]
    fn test_get_fitness() {
        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol: BitsSolution = BitsSolution {
            solution,
            fitness: 0,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
            next_pos: -1,
            l: 5.,
            problem_instance: ProblemInstances::Benchmark,
        };
        assert_eq!(tsp_sol.get_fitness(), 0);
    }

    #[test]
    fn test_calculate_fitness() {
        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let mut tsp_sol_1: BitsSolution = BitsSolution {
            solution: solution.clone(),
            fitness: 0,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
            next_pos: -1,
            l: 5.,
            problem_instance: ProblemInstances::Benchmark,
        };
        tsp_sol_1.calculate_fitness();
        assert_eq!(tsp_sol_1.fitness, 5);
        let mut tsp_sol_2: BitsSolution = BitsSolution {
            solution,
            fitness: 0,
            fitness_func: FitnessFunction::LeadingOnes,
            mutate_func: MutateFunction::EqualDistFlip,
            next_pos: -1,
            l: 5.,
            problem_instance: ProblemInstances::Benchmark,
        };
        tsp_sol_2.calculate_fitness();
        assert_eq!(tsp_sol_2.fitness, 2);
    }
}
