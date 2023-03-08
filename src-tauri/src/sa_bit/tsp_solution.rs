use bit_vec::BitVec;
use rand::Rng;

/// Represents the different bitstring fitness functions.
#[derive(Debug, PartialEq, Clone)]
pub enum FitnessFunctions {
    OneMax,
    LeadingOnes,
}

/// Represents a TSP Solution in a bitstring search space.
#[derive(Debug, PartialEq, Clone)]
pub struct TSPSolution {
    solution: BitVec,
    fitness: usize,
    fitness_function: FitnessFunctions,
}

impl TSPSolution {
    /// Creates a new TSPSolution object with a bitstring of given size. The fitness value will default to 0.
    pub fn new(size: usize, fitness_function: FitnessFunctions) -> Self {
        let mut solution = BitVec::from_elem(size, false);
        let n = solution.len() as f64;
        let p = 1.0 / n;
        for i in 0..solution.len() {
            let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
            if r <= p && !solution.get(i).unwrap() {
                solution.set(i, !solution[i]);
            }
        }
        let mut obj: TSPSolution = Self {
            solution,
            fitness: 0,
            fitness_function,
        };
        obj.calculate_fitness();
        obj
    }

    /// Creates a new TSPSolution object with specific attribute values.
    pub fn new_raw(solution: BitVec, fitness: usize, fitness_function: FitnessFunctions) -> Self {
        Self {
            solution,
            fitness,
            fitness_function,
        }
    }

    pub fn get_solution(&self) -> &BitVec {
        &self.solution
    }

    pub fn get_mut_solution(&mut self) -> &mut BitVec {
        &mut self.solution
    }

    pub fn get_fitness(&self) -> usize {
        self.fitness
    }

    /// Given a bitstring, its fitness value is returned.
    pub fn calculate_fitness(&mut self) {
        self.fitness = 0;
        match self.fitness_function {
            FitnessFunctions::OneMax => {
                for i in 0..self.solution.len() {
                    if self.solution.get(i).unwrap() {
                        self.fitness += 1;
                    }
                }
            }
            FitnessFunctions::LeadingOnes => {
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
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new() {
        let tsp_sol_1: TSPSolution = TSPSolution::new(8, FitnessFunctions::OneMax);
        assert_eq!(tsp_sol_1.solution.len(), 8);

        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_2: TSPSolution = TSPSolution {
            solution,
            fitness: 0,
            fitness_function: FitnessFunctions::LeadingOnes,
        };
        assert!(tsp_sol_2
            .solution
            .eq_vec(&[true, true, false, true, true, false, true, false]));
        assert_eq!(tsp_sol_2.fitness, 0);
    }

    #[test]
    fn test_get_solution() {
        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol: TSPSolution = TSPSolution {
            solution: solution.clone(),
            fitness: 0,
            fitness_function: FitnessFunctions::LeadingOnes,
        };
        assert_eq!(tsp_sol.get_solution(), &solution);
    }

    #[test]
    fn test_get_fitness() {
        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol: TSPSolution = TSPSolution {
            solution,
            fitness: 0,
            fitness_function: FitnessFunctions::OneMax,
        };
        assert_eq!(tsp_sol.get_fitness(), 0);
    }

    #[test]
    fn test_calculate_fitness() {
        let solution: BitVec = BitVec::from_bytes(&[0b11011010]);
        let mut tsp_sol: TSPSolution = TSPSolution {
            solution,
            fitness: 0,
            fitness_function: FitnessFunctions::OneMax,
        };
        tsp_sol.calculate_fitness();
        assert_eq!(tsp_sol.fitness, 5);
        tsp_sol.fitness_function = FitnessFunctions::LeadingOnes;
        tsp_sol.calculate_fitness();
        assert_eq!(tsp_sol.fitness, 2);
    }
}
