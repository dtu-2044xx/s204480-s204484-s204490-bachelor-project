use crate::tsp_parser::*;
use rand::Rng;

#[derive(Clone, Debug)]
pub struct TSPSolution {
    pub solution: Vec<usize>,
    pub fitness: usize,
    pub tsp_instance: TSPInstance,
}

impl TSPSolution {
    /// Returns a TSPSolution with its solution being a random order of cities.
    /// Takes one argument: The path for the TSPInstance file.
    /// Does not automatically call its calculate_fitness method.
    pub fn new_permutation(path: &str) -> Self {
        let tsp_instance: TSPInstance = tsp_parser(path);
        let mut solution: Vec<usize> = vec![];
        let mut missing_numbers_in_solution: Vec<usize> = (0..tsp_instance.matrix_dim).collect();
        while missing_numbers_in_solution.len() != 0 {
            let index: usize = rand::thread_rng().gen_range(0..missing_numbers_in_solution.len());
            solution.append(&mut vec![missing_numbers_in_solution.remove(index)]);
        }
        Self {
            solution,
            fitness: 0,
            tsp_instance,
        }
    }

    /// Calculates the fitness value of the caller based on its solution value.
    /// Takes no arguments.
    pub fn calculate_fitness(&mut self) {
        self.fitness = self
            .tsp_instance
            .get_distance(self.solution[self.solution.len() - 1], self.solution[0]);
        for index in 0..self.solution.len() - 1 {
            self.fitness += self
                .tsp_instance
                .get_distance(self.solution[index], self.solution[index + 1]);
        }
    }
}

#[cfg(test)]
mod tests {
    use crate::tsp_parser::tsp_parser;

    use super::*;

    #[test]
    fn test_new_permutation() {
        let sol: TSPSolution = TSPSolution::new_permutation("tsp_test.txt");
        assert_eq!(sol.solution.len(), 4);
    }

    #[test]
    fn test_calculate_fitness() {
        let tsp_instance: TSPInstance = tsp_parser(r"tsp_test.txt");
        let mut solution: TSPSolution = TSPSolution {
            solution: vec![0, 1, 2, 3],
            fitness: 0,
            tsp_instance,
        };
        solution.calculate_fitness();
        assert_eq!(solution.fitness, 14);

        let tsp_instance_2: TSPInstance = tsp_parser(r"tsp_test.txt");
        let mut solution_2: TSPSolution = TSPSolution {
            solution: vec![0, 2, 1, 3],
            fitness: 0,
            tsp_instance: tsp_instance_2,
        };
        solution_2.calculate_fitness();
        assert_eq!(solution_2.fitness, 14);
    }
}
