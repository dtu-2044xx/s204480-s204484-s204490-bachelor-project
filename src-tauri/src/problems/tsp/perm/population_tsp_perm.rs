use crate::{
    enumerators::MutateFunction,
    helper_functions::HelperFunctions,
    problems::{Population, TSPSolution, tsp::tsp_instance::TSPInstance},
};

use super::tsp_solution_perm::TSPSolutionPerm;

pub struct PopulationTSPPerm {
    population: Vec<TSPSolutionPerm>,
    fittest: TSPSolutionPerm,
    minimize: bool,
}

impl Population<TSPSolutionPerm> for PopulationTSPPerm {
    fn get_population(&self) -> &Vec<TSPSolutionPerm> {
        &self.population
    }
    fn get_mut_population(&mut self) -> &mut Vec<TSPSolutionPerm> {
        &mut self.population
    }
    fn set_population(&mut self, new_pop: Vec<TSPSolutionPerm>) {
        self.population = new_pop;
    }
    fn get_fittest(&self) -> TSPSolutionPerm {
        self.fittest.clone()
    }
    /// Calculates the fitness for all individuals in the population.
    /// Takes no arguments.
    /// Saves the index of the fittest solution.
    /// Is automatically called by the create_population() method.
    fn calculate_fitness(&mut self) {
        self.get_mut_population()[0].calculate_fitness();
        let mut fittest: TSPSolutionPerm = self.get_population()[0].clone();
        for i in 1..self.population.len() {
            self.get_mut_population()[i].calculate_fitness();
            if self.minimize ^ (self.get_population()[i].get_fitness() >= fittest.get_fitness()) {
                fittest = self.get_population()[i].clone();
            }
        }
        self.fittest = fittest;
    }
    /// Used for getting an amount of randomly selected individuals.
    /// Takes one argument: an integer for the amount of random solutions to return.
    /// Does not return the same individual more than once. It is still possible, however, to get two identical individuals if two such individuals exist in the population.
    /// If amount is larger than the amount of individuals, one individual will be returned.
    fn select(&self, amount: usize) -> Vec<TSPSolutionPerm> {
        if amount > self.population.len() {
            let number: Vec<usize> =
                HelperFunctions::generate_numbers(1, self.get_population().len());
            return vec![self.get_population()[number[0]].clone()];
        }
        let mut individuals_to_return: Vec<TSPSolutionPerm> = vec![];
        let numbers: Vec<usize> =
            HelperFunctions::generate_numbers(amount, self.get_population().len());
        for i in 0..numbers.len() {
            individuals_to_return.insert(i, self.get_population()[numbers[i]].clone());
        }
        individuals_to_return
    }
    /// Sorts the individuals in the population by their fitness.
    /// Places the fittest solution first.
    fn sort_by_fitness(&mut self) {
        self.population.sort_unstable_by_key(|k| k.get_fitness());
        if !self.minimize {
            self.population.reverse();
        }
    }
}

impl PopulationTSPPerm {
    /// Creates a population consisting of individuals created at random.
    /// Takes two arguments: An integer being the amount individuals to create and a boolean.
    /// True means it is better to have a low fitness and false means that a higher fitness is better.
    /// Automatically calls its calculate_fitness() method.
    pub fn new(mu: usize, minimize: bool, tsp_instance: TSPInstance, mutate_func: MutateFunction) -> Self {
        let mut population: Vec<TSPSolutionPerm> = vec![];
        for i in 0..mu {
            let individual = TSPSolutionPerm::new(tsp_instance.clone(), mutate_func.clone());
            population.insert(i, individual);
        }
        let fittest = population[0].clone();
        let mut population_object: PopulationTSPPerm = Self {
            population,
            fittest,
            minimize,
        };
        population_object.calculate_fitness();
        population_object
    }
    pub fn new_raw(
        population: Vec<TSPSolutionPerm>,
        fittest: TSPSolutionPerm,
        minimize: bool,
    ) -> Self {
        Self {
            population,
            fittest,
            minimize,
        }
    }
}

#[cfg(test)]
mod tests {
    use crate::problems::tsp::tsp_instance::{tsp_parser, TSPInstance};

    use super::*;

    #[test]
    fn test_create_population() {
        let population: PopulationTSPPerm = PopulationTSPPerm::new(
            5,
            true,
            tsp_parser("tsp_test.txt"),
            MutateFunction::TwoOptCheats,
        );
        assert_eq!(population.get_population().len(), 5);
        assert_eq!(population.minimize, true);
    }
    #[test]
    fn test_select() {
        let tsp_instance: TSPInstance = tsp_parser("tsp_test.txt");
        let mut population: PopulationTSPPerm = PopulationTSPPerm::new(
            10,
            true,
            tsp_instance.clone(),
            MutateFunction::TwoOptCheats,
        );
        assert_eq!(population.select(3).len(), 3);
        assert_eq!(population.select(10).len(), 10);
        assert_eq!(population.select(20).len(), 1);

        let solution: TSPSolutionPerm = TSPSolutionPerm::new_raw(
            vec![0, 1, 2, 3],
            42,
            tsp_instance,
            MutateFunction::TwoOptCheats,
        );
        population.population = vec![solution.clone()];
        assert_eq!(population.select(1)[0].get_fitness(), 42);
        for i in 0..3 {
            assert_eq!(
                solution.get_solution()[i],
                population.select(1)[0].get_solution()[i]
            );
        }
    }

    #[test]
    fn test_calculate_fitness_and_get_fittest() {
        let tsp_instance_1: TSPInstance = tsp_parser(r"tsp_test.txt");
        let tsp_instance_2: TSPInstance = tsp_parser(r"tsp_test.txt");
        let solution_1: TSPSolutionPerm = TSPSolutionPerm::new_raw(
            vec![0, 1, 2, 3],
            0,
            tsp_instance_1.clone(),
            MutateFunction::TwoOptCheats,
        );
        let solution_2: TSPSolutionPerm = TSPSolutionPerm::new_raw(
            vec![0, 2, 1, 3],
            0,
            tsp_instance_2,
            MutateFunction::TwoOptCheats,
        );
        let mut population: PopulationTSPPerm = PopulationTSPPerm {
            population: vec![solution_1, solution_2.clone()],
            fittest: solution_2,
            minimize: true,
        };
        population.calculate_fitness();
        assert_eq!(population.get_population()[0].get_fitness(), 14);
        assert_eq!(population.get_population()[1].get_fitness(), 14);

        assert_eq!(
            population.get_population()[0].get_solution(),
            population.get_fittest().get_solution()
        );
        assert_eq!(
            population.get_population()[0].get_fitness(),
            population.get_fittest().get_fitness()
        );
    }
    #[test]
    fn test_sort_by_fitness() {
        let solution_1: TSPSolutionPerm =
            TSPSolutionPerm::new_raw(vec![], 10, TSPInstance::mock(), MutateFunction::None);
        let solution_2: TSPSolutionPerm =
            TSPSolutionPerm::new_raw(vec![], 5, TSPInstance::mock(), MutateFunction::None);
        let solution_3: TSPSolutionPerm =
            TSPSolutionPerm::new_raw(vec![], 6, TSPInstance::mock(), MutateFunction::None);
        let solution_4: TSPSolutionPerm =
            TSPSolutionPerm::new_raw(vec![], 6, TSPInstance::mock(), MutateFunction::None);
        let mut population_1: PopulationTSPPerm = PopulationTSPPerm::new_raw(
            vec![
                solution_1.clone(),
                solution_2.clone(),
                solution_3.clone(),
                solution_4.clone(),
            ],
            solution_1.clone(),
            true,
        );
        population_1.sort_by_fitness();
        for i in 0..population_1.get_population().len() - 1 {
            assert!(
                population_1.get_population()[i].get_fitness()
                    <= population_1.get_population()[i + 1].get_fitness()
            )
        }
        let mut population_2: PopulationTSPPerm = PopulationTSPPerm::new_raw(
            vec![solution_1.clone(), solution_2, solution_3, solution_4],
            solution_1,
            false,
        );
        population_2.sort_by_fitness();
        for i in 0..population_2.get_population().len() - 1 {
            assert!(
                population_2.get_population()[i].get_fitness()
                    >= population_2.get_population()[i + 1].get_fitness()
            )
        }
    }
}
