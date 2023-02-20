use crate::tsp_solution::*;
use rand::Rng;

#[derive(Debug)]
pub struct Population {
    pub population: Vec<TSPSolution>,
    pub index_of_fittest_solution: usize,
    pub min_or_max: bool,
}
impl Population {
    /// Creates a population consisting of individuals created at random.
    /// Takes two arguments: An integer being the amount individuals to create and a boolean.
    /// True means it is better to have a low fitness and false means that a higher fitness is better.
    /// IMPORTANT: Call calculate_fitness after creating a population
    pub fn create_population(mu: usize, min_or_max: bool) -> Self {
        let mut population: Vec<TSPSolution> = vec![];
        for i in 0..mu {
            let individual = TSPSolution::new_permutation(5); //TSPInstance.distance_matrix.len());
            population.insert(i, individual);
        }
        // Population::calculate_fitness();
        Self {
            population,
            index_of_fittest_solution: 0,
            min_or_max,
        }
    }
    /// Used for getting an amount of randomly selected individuals.
    /// Takes one argument: an integer for the amount of random solutions to return.
    /// Does not return the same individual more than once. It is still possible, however, to get two identical individuals if two clones exists in the population.
    /// If amount is larger than the amount of individuals, all individuals will be returned.
    pub fn select(&self, amount: usize) -> Vec<&TSPSolution> {
        let mut individuals_in_population: Vec<&TSPSolution> = vec![];
        for i in 0..self.population.len() {
            individuals_in_population.insert(i, self.population.get(i).unwrap());
        }
        if amount > self.population.len() {
            return individuals_in_population;
        }

        let mut individuals_to_return: Vec<&TSPSolution> = vec![];
        for i in 0..amount {
            let random_index: usize =
                rand::thread_rng().gen_range(0..individuals_in_population.len());
            individuals_to_return.insert(i, individuals_in_population.remove(random_index));
        }
        individuals_to_return
    }
    /// Calculates fitness for all individuals in the population.
    /// Takes no arguments.
    /// Saves the index of the fittest solution.
    pub fn calculate_fitness(&mut self) {
        let first_solution = self.population.get_mut(0).unwrap();
        first_solution.calc_fitness();
        let mut best_fitness_index: usize = 0;
        let mut best_fitness_value: usize = self.population.get(0).unwrap().fitness;
        for i in 1..self.population.len() {
            let solution = self.population.get_mut(i).unwrap();
            solution.calc_fitness();
            if (self.min_or_max && self.population.get(i).unwrap().fitness < best_fitness_value)
                || (!self.min_or_max
                    && self.population.get(i).unwrap().fitness > best_fitness_value)
            {
                best_fitness_index = i;
                best_fitness_value = self.population.get(i).unwrap().fitness;
            }
        }
        self.index_of_fittest_solution = best_fitness_index;
    }
    // Takes no arguments and returns the fittest solution
    pub fn get_fittest(&self) -> &TSPSolution {
        self.population.get(self.index_of_fittest_solution).unwrap()
    }
}

mod tests {
    use super::*;

    #[test]
    fn test_create_population() {
        let mut population: Population = Population::create_population(5, true);
        population.calculate_fitness();
        assert_eq!(population.population.len(), 5);
    }
    #[test]
    fn test_select() {
        let mut population: Population = Population::create_population(10, true);
        assert_eq!(population.select(3).len(), 3);
        assert_eq!(population.select(10).len(), 10);
        assert_eq!(population.select(20).len(), 10);

        let mut solution: TSPSolution = TSPSolution {
            solution: vec![0, 1, 2, 3],
            fitness: 0,
        };
        solution.fitness = 42;
        let original_solution = solution.clone();
        population.population = vec![solution.clone()];
        assert_eq!(population.select(1).get(0).unwrap().fitness, 42);
        for i in 0..3 {
            assert_eq!(
                original_solution.solution.get(i).unwrap(),
                solution.solution.get(i).unwrap()
            );
        }
    }
}
// #[test]
// fn test_select() {
//     let ea_computation: EAComputation = EAComputation::init_ea_computation(1, 1);
//     let mut sol: TSPSolution = TSPSolution {
//         solution: vec![
//             City { x: 3.0, y: 6.0 },
//             City { x: 2.0, y: 2.0 },
//             City { x: 4.0, y: 8.0 },
//         ],
//         fitness: 0,
//     };
//     sol.calc_fitness();
//     assert_eq!(sol.fitness, 62);
//     let original_solution = sol.clone();
//     ea_computation.mutate_exchange(&mut sol);
//     let mut amount_of_elements_in_the_same_position = 0;
//     let mut amount_of_elements_in_a_different_position = 0;
//     for i in 0..3 {
//         if original_solution.solution.get(i).unwrap().x == sol.solution.get(i).unwrap().x && original_solution.solution.get(i).unwrap().y == sol.solution.get(i).unwrap().y {
//             amount_of_elements_in_the_same_position += 1;
//         } else {
//             amount_of_elements_in_a_different_position += 1;
//         }
//     }
//     assert_eq!(amount_of_elements_in_the_same_position, original_solution.solution.len() - 2);
//     assert_eq!(amount_of_elements_in_a_different_position, 2);

// }
