use rand::Rng;
#[derive(Clone, Debug)]
pub struct City {
    pub x: f32,
    pub y: f32,
}
#[derive(Clone, Debug)]
pub struct TSPSolution {
    pub solution: Vec<usize>,
    pub fitness: usize,
}

impl TSPSolution {
    /// Takes in a list of cities, and returns a permutation solution with a random order of cities.
    pub fn new_permutation(amount: usize) -> Self {
        let mut solution: Vec<usize> = vec![];
        let mut missing_numbers_in_solution: Vec<usize> = (0..amount).collect();
        while missing_numbers_in_solution.len() != 0 {
            let index: usize = rand::thread_rng().gen_range(0..missing_numbers_in_solution.len());
            solution.append(&mut vec![missing_numbers_in_solution.remove(index)]);
        }
        Self {
            solution,
            fitness: 0,
        }
    }

    /// Calculates the caller's fitness value, based on its current solution variable.
    pub fn calculate_fitness(&mut self) {
        self.fitness = 5; //TSPInstance.get_distance(self.solution.len() - 1, 0);
        for index in 0..self.solution.len() - 1 {
            self.fitness += 4; //TSPInstance.get_distance(index, index + 1);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new_permutation() {
        let sol: TSPSolution = TSPSolution::new_permutation(5);
        assert_eq!(sol.solution.len(), 5);
    }

    #[test]
    fn test_calculate_fitness() {
        let mut sol: TSPSolution = TSPSolution {
            solution: vec![0, 1, 2, 3],
            fitness: 0,
        };
        sol.calculate_fitness();
        assert_eq!(sol.fitness, 17);
    }
}
