use crate::{tsp_parser::TSPInstance, tsp_solution::*};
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
    /// Automatically calls its calculate_fitness() method.
    pub fn create_population(mu: usize, min_or_max: bool, path: String) -> Self {
        let mut population: Vec<TSPSolution> = vec![];
        for i in 0..mu {
            let individual = TSPSolution::new_permutation(&path);
            population.insert(i, individual);
        }
        let mut population_object: Population = Self {
            population,
            index_of_fittest_solution: 0,
            min_or_max,
        };
        population_object.calculate_fitness();
        population_object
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
    /// Calculates the fitness for all individuals in the population.
    /// Takes no arguments.
    /// Saves the index of the fittest solution.
    /// Is automatically called by the create_population() method.
    pub fn calculate_fitness(&mut self) {
        let first_solution = self.population.get_mut(0).unwrap();
        first_solution.calculate_fitness();
        let mut best_fitness_index: usize = 0;
        let mut best_fitness_value: usize = self.population.get(0).unwrap().fitness;
        for i in 1..self.population.len() {
            let solution = self.population.get_mut(i).unwrap();
            solution.calculate_fitness();
            if self.min_or_max ^ (self.population.get(i).unwrap().fitness >= best_fitness_value) {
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
    use crate::tsp_parser::tsp_parser;

    use super::*;

    #[test]
    fn test_create_population() {
        let mut population: Population =
            Population::create_population(5, true, "tsp_test.txt".to_string());
        assert_eq!(population.population.len(), 5);
        assert_eq!(population.min_or_max, true);
    }
    #[test]
    fn test_select() {
        let tsp_instance: TSPInstance = tsp_parser("tsp_test.txt");
        let mut population: Population =
            Population::create_population(10, true, "tsp_test.txt".to_string());
        assert_eq!(population.select(3).len(), 3);
        assert_eq!(population.select(10).len(), 10);
        assert_eq!(population.select(20).len(), 10);

        let mut solution: TSPSolution = TSPSolution {
            solution: vec![0, 1, 2, 3],
            fitness: 0,
            tsp_instance,
        };
        solution.fitness = 42;
        population.population = vec![solution.clone()];
        assert_eq!(population.select(1).get(0).unwrap().fitness, 42);
        for i in 0..3 {
            assert_eq!(
                solution.solution.get(i).unwrap(),
                (*population.select(1).get(0).unwrap())
                    .solution
                    .get(i)
                    .unwrap()
            );
        }
    }

    #[test]
    fn test_calculate_fitness_and_get_fittest() {
        let tsp_instance_1: TSPInstance = tsp_parser(r"tsp_test.txt");
        let tsp_instance_2: TSPInstance = tsp_parser(r"tsp_test.txt");
        let solution_1: TSPSolution = TSPSolution {
            solution: vec![0, 1, 2, 3],
            fitness: 0,
            tsp_instance: tsp_instance_1,
        };
        let solution_2: TSPSolution = TSPSolution {
            solution: vec![0, 2, 1, 3],
            fitness: 0,
            tsp_instance: tsp_instance_2,
        };
        let mut population: Population = Population {
            population: vec![solution_1, solution_2],
            index_of_fittest_solution: 0,
            min_or_max: true,
        };
        population.calculate_fitness();
        assert_eq!((*population.population.get(0).unwrap()).fitness, 12);
        assert_eq!((*population.population.get(1).unwrap()).fitness, 11);
        assert_eq!(population.index_of_fittest_solution, 1);

        assert_eq!(
            (*population.population.get(1).unwrap()).solution,
            (*population.get_fittest()).solution
        );
        assert_eq!(
            (*population.population.get(1).unwrap()).fitness,
            (*population.get_fittest()).fitness
        );
    }
}
