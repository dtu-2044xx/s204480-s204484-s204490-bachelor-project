// File written by Gustav (s204490)
// EqualDistFlipImproved mutation function is written by Peter (s204484)
use super::Solution;
use crate::{
    enumerators::{FitnessFunction, MutateFunction},
    problems::ProblemInstances,
};
use bit_vec::BitVec;
use rand::{thread_rng, Rng};

/// Represents a solution in the bitstring search space.
#[derive(Debug, PartialEq, Clone)]
pub struct BitsSolution {
    /// The bitstring solution
    solution: BitVec,
    /// The solution's fitness value
    fitness: f64,
    /// The fitness function the solution needs to use
    fitness_func: FitnessFunction,
    /// The mutation function the solution needs to use
    mutate_func: MutateFunction,
    /// The probability of a bit flipping
    mutation_probability: f64,
    /// Used by the `EqualDistFlipImproved` mutation function
    mutation_site_constant: f64,
    /// The problem instance, e.g. a TSP instance
    problem_instance: ProblemInstances,
}

impl Solution<BitVec> for BitsSolution {
    fn get_solution(&self) -> &BitVec {
        &self.solution
    }

    fn get_mut_solution(&mut self) -> &mut BitVec {
        &mut self.solution
    }

    fn get_fitness(&self) -> f64 {
        self.fitness
    }

    fn calculate_fitness(&mut self) {
        self.fitness = 0.;
        match self.fitness_func {
            FitnessFunction::OneMax => {
                for i in 0..self.solution.len() {
                    if self.solution.get(i).unwrap() {
                        self.fitness += 1.;
                    }
                }
            }
            FitnessFunction::LeadingOnes => {
                for i in 0..self.solution.len() {
                    if self.solution.get(i).unwrap() {
                        self.fitness += 1.;
                    } else {
                        break;
                    }
                }
            }
            FitnessFunction::KS => {
                match self.problem_instance.clone() {
                    ProblemInstances::KS(ks_instance) => {
                        let mut used_capacity: f64 = 0.;
                        for item in 0..self.solution.len() {
                            if self.solution.get(item).unwrap() {
                                // If the item is in the solution, then add its value and weight
                                self.fitness += ks_instance.get_value_for(item);
                                used_capacity += ks_instance.get_weight_for(item);
                            }
                        }
                        // If the weight is exceeded then set fitness to 0
                        if used_capacity > ks_instance.get_capacity() {
                            self.fitness = 0.
                        }
                    }
                    ProblemInstances::Benchmark => {
                        panic!("Benchmark problems are not supported by knapsack")
                    }
                    ProblemInstances::TSP(_) => {
                        panic!("TSP problems are not supported by knapsack")
                    }
                }
            }
        }
    }

    fn mutate(&mut self) {
        match self.mutate_func {
            MutateFunction::EqualDistFlip => {
                for i in 0..self.solution.len() {
                    let r: f64 = thread_rng().gen_range(0.0..1.0);
                    if r <= self.mutation_probability {
                        let val = !self.solution[i];
                        self.solution.set(i, val);
                    }
                }
                self.calculate_fitness()
            }
            MutateFunction::EqualDistFlipImproved => {
                let mut start: isize = 0;
                let bitstring_size: isize = self.solution.len() as isize;
                let mut next: isize = self.get_calc_next_pos(bitstring_size - 1);
                // Keep computing mutation sites and flip this boolean value while still inside the bitstring
                while next != -1 {
                    let index: usize = (start + next) as usize;
                    self.solution.set(index, !self.solution[index]);
                    start += next + 1;
                    next = self.get_calc_next_pos(bitstring_size - start - 1);
                }
                self.calculate_fitness();
            }
            MutateFunction::RLS => {
                let index = thread_rng().gen_range(0..self.solution.len());
                self.solution.set(index, !self.solution[index]);
                self.calculate_fitness()
            }
            MutateFunction::None => self.calculate_fitness(),
            MutateFunction::DeterministicLocalSearch => {
                panic!("DLS is not supported in the bitstring searchspace")
            }
            MutateFunction::Exchange => {
                panic!("Exchange is not supported in the bitstring searchspace")
            }
            MutateFunction::Jump => panic!("Jump is not supported in the bitstring searchspace"),
            MutateFunction::TwoOpt => {
                panic!("Two-opt is not supported in the bitstring searchspace")
            }
        }
    }
}

impl BitsSolution {
    /// Helper function for MutateFunction::EqualDistFlipImproved.
    /// Computes the position of the next mutation site.
    /// Returns -1 if the position is outside of the bitstring. Otherwise returns the position.
    pub fn get_calc_next_pos(&mut self, length: isize) -> isize {
        let random_number: f64 = thread_rng().gen_range(0.0..1.0);
        let mut pos: isize = (random_number.ln() / self.mutation_site_constant).floor() as isize;
        if pos > length {
            pos = -1;
        }
        pos
    }

    /// Creates a new BitsSolution object with a bitstring of given size. The fitness value will default to 0.
    /// # Arguments
    /// * `size` - the size of the bitstring
    /// * `fitness_func` - the fitness function the solution should use
    /// * `mutate_func` - the mutation function the solution should use
    /// * `mutate_probability` - a constant used by some mutation functions
    /// * `problem_instance` - the problem the solution solves
    pub fn new(
        size: usize,
        fitness_func: FitnessFunction,
        mutate_func: MutateFunction,
        mutation_probability: f64,
        problem_instance: ProblemInstances,
    ) -> Self {
        let mut solution = BitVec::from_elem(size, false);
        for i in 0..solution.len() {
            let r: f64 = thread_rng().gen_range(0.0..1.0);
            if r < 0.5 {
                solution.set(i, !solution[i]);
            }
        }

        Self {
            solution,
            fitness: 0.,
            fitness_func,
            mutate_func,
            mutation_probability,
            mutation_site_constant: (1. - mutation_probability).ln(),
            problem_instance,
        }
    }

    /// Creates a new BitsSolution object with specific attribute values.
    pub fn new_raw(
        solution: BitVec,
        fitness: f64,
        fitness_func: FitnessFunction,
        mutate_func: MutateFunction,
        mutation_probability: f64,
    ) -> Self {
        Self {
            solution,
            fitness,
            fitness_func,
            mutate_func,
            mutation_probability,
            mutation_site_constant: (1. - mutation_probability).ln(),
            problem_instance: ProblemInstances::Benchmark,
        }
    }

    /// Creates a new BitsSolution object with specific flip probabilities for each bit.
    ///
    /// The fitness value will default to 0.
    ///
    /// Used by MMAS
    /// # Arguments
    /// * `probs` - contains the probability of choosing the 1-bit value for each bit
    /// * `fitness_func` - the fitness function the solution should use
    /// * `mutate_func` - the mutation function the solution should use
    pub fn new_probs(
        probs: Vec<f64>,
        fitness_func: FitnessFunction,
        mutate_func: MutateFunction,
    ) -> Self {
        let mut solution = BitVec::from_elem(probs.len(), false);
        for i in 0..solution.len() {
            let r: f64 = thread_rng().gen_range(0.0..1.0);
            if r <= *probs.get(i).unwrap() {
                solution.set(i, true);
            }
        }
        Self {
            solution,
            fitness: 0.,
            fitness_func,
            mutate_func,
            mutation_probability: 0.,
            mutation_site_constant: 5.,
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
            0.125,
            ProblemInstances::Benchmark,
        );
        assert_eq!(tsp_sol_1.solution.len(), 8);

        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_2: BitsSolution = BitsSolution {
            solution: solution.clone(),
            fitness: 0.,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
            mutation_probability: 1. / solution.len() as f64,
            mutation_site_constant: 5.,
            problem_instance: ProblemInstances::Benchmark,
        };
        assert!(tsp_sol_2
            .solution
            .eq_vec(&[true, true, false, true, true, false, true, false]));
        assert_eq!(tsp_sol_2.fitness, 0.);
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
            fitness: 0.,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
            mutation_probability: 1. / solution.len() as f64,
            mutation_site_constant: 5.,
            problem_instance: ProblemInstances::Benchmark,
        };
        assert_eq!(tsp_sol.get_solution(), &solution);
    }

    #[test]
    fn test_get_fitness() {
        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol: BitsSolution = BitsSolution {
            solution: solution.clone(),
            fitness: 0.,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
            mutation_probability: 1. / solution.len() as f64,
            mutation_site_constant: 5.,
            problem_instance: ProblemInstances::Benchmark,
        };
        assert_eq!(tsp_sol.get_fitness(), 0.);
    }

    #[test]
    fn test_calculate_fitness() {
        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let mut tsp_sol_1: BitsSolution = BitsSolution {
            solution: solution.clone(),
            fitness: 0.,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
            mutation_probability: 1. / solution.len() as f64,
            mutation_site_constant: 5.,
            problem_instance: ProblemInstances::Benchmark,
        };
        tsp_sol_1.calculate_fitness();
        assert_eq!(tsp_sol_1.fitness, 5.);
        let mut tsp_sol_2: BitsSolution = BitsSolution {
            solution: solution.clone(),
            fitness: 0.,
            fitness_func: FitnessFunction::LeadingOnes,
            mutate_func: MutateFunction::EqualDistFlip,
            mutation_probability: 1. / solution.len() as f64,
            mutation_site_constant: 5.,
            problem_instance: ProblemInstances::Benchmark,
        };
        tsp_sol_2.calculate_fitness();
        assert_eq!(tsp_sol_2.fitness, 2.);
    }
}
