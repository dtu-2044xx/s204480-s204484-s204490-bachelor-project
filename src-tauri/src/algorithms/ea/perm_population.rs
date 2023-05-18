use crate::{
    enumerators::MutateFunction,
    helper_functions::HelperFunctions,
    problems::ProblemInstances,
    searchspace::{perm_solution::PermSolution, Solution},
};

use super::Population;

pub struct PermPopulation {
    population: Vec<PermSolution>,
    fittest: PermSolution,
    minimize: bool,
}

impl Population<PermSolution> for PermPopulation {
    fn get_population(&self) -> &Vec<PermSolution> {
        &self.population
    }
    fn get_mut_population(&mut self) -> &mut Vec<PermSolution> {
        &mut self.population
    }
    fn set_population(&mut self, new_pop: Vec<PermSolution>) {
        self.population = new_pop;
    }
    fn get_fittest(&self) -> PermSolution {
        self.fittest.clone()
    }
    /// Calculates the fitness for all individuals in the population.
    /// Takes no arguments.
    /// Saves the index of the fittest solution.
    /// Is automatically called by the create_population() method.
    fn calculate_fitness(&mut self) {
        self.get_mut_population()[0].calculate_fitness();
        let mut fittest: PermSolution = self.get_population()[0].clone();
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
    fn select(&self, amount: usize) -> Vec<PermSolution> {
        if amount > self.population.len() {
            let number: Vec<usize> =
                HelperFunctions::generate_numbers(1, self.get_population().len());
            return vec![self.get_population()[number[0]].clone()];
        }
        let mut individuals_to_return: Vec<PermSolution> = vec![];
        let numbers: Vec<usize> =
            HelperFunctions::generate_numbers(amount, self.get_population().len());
        for (i, number) in numbers.iter().enumerate() {
            individuals_to_return.insert(i, self.get_population()[*number].clone());
        }
        individuals_to_return
    }
    /// Sorts the individuals in the population by their fitness.
    /// Places the fittest solution first.
    fn sort_by_fitness(&mut self) {
        self.population
            .sort_by(|a, b| a.get_fitness().partial_cmp(&b.get_fitness()).unwrap());
        if !self.minimize {
            self.population.reverse();
        }
    }
}

impl PermPopulation {
    /// Creates a population consisting of individuals created at random.
    /// Takes two arguments: An integer being the amount individuals to create and a boolean.
    /// True means it is better to have a low fitness and false means that a higher fitness is better.
    /// Automatically calls its calculate_fitness() method.
    pub fn new(
        mu: usize,
        minimize: bool,
        problem_instance: ProblemInstances,
        mutate_func: MutateFunction,
    ) -> Self {
        let mut population: Vec<PermSolution> = vec![];
        for i in 0..mu {
            let individual = PermSolution::new(problem_instance.clone(), mutate_func.clone());
            population.insert(i, individual);
        }
        let fittest = population[0].clone();
        let mut population_object: PermPopulation = Self {
            population,
            fittest,
            minimize,
        };
        population_object.calculate_fitness();
        population_object
    }
    pub fn new_raw(population: Vec<PermSolution>, fittest: PermSolution, minimize: bool) -> Self {
        Self {
            population,
            fittest,
            minimize,
        }
    }
    pub fn set_fittest(&mut self, solution: PermSolution) {
        self.fittest = solution;
    }
}

#[cfg(test)]
mod tests {

    use crate::problems::tsp_instance::{tsp_parser, TSPInstance};

    use super::*;

    #[test]
    fn test_create_population() {
        let population: PermPopulation = PermPopulation::new(
            5,
            true,
            ProblemInstances::TSP(tsp_parser("tsp_test.txt")),
            MutateFunction::DeterministicLocalSearch,
        );
        assert_eq!(population.get_population().len(), 5);
        assert!(population.minimize);
    }
    #[test]
    fn test_select() {
        let tsp_instance: TSPInstance = tsp_parser("tsp_test.txt");
        let mut population: PermPopulation = PermPopulation::new(
            10,
            true,
            ProblemInstances::TSP(tsp_instance.clone()),
            MutateFunction::DeterministicLocalSearch,
        );
        assert_eq!(population.select(3).len(), 3);
        assert_eq!(population.select(10).len(), 10);
        assert_eq!(population.select(20).len(), 1);

        let solution: PermSolution = PermSolution::new_raw(
            vec![0., 1., 2., 3.],
            42.,
            ProblemInstances::TSP(tsp_instance),
            MutateFunction::DeterministicLocalSearch,
        );
        population.population = vec![solution.clone()];
        assert_eq!(population.select(1)[0].get_fitness(), 42.);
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
        let solution_1: PermSolution = PermSolution::new_raw(
            vec![0., 1., 2., 3.],
            0.,
            ProblemInstances::TSP(tsp_instance_1),
            MutateFunction::DeterministicLocalSearch,
        );
        let solution_2: PermSolution = PermSolution::new_raw(
            vec![0., 2., 1., 3.],
            0.,
            ProblemInstances::TSP(tsp_instance_2),
            MutateFunction::DeterministicLocalSearch,
        );
        let mut population: PermPopulation = PermPopulation {
            population: vec![solution_1, solution_2.clone()],
            fittest: solution_2,
            minimize: true,
        };
        population.calculate_fitness();
        assert_eq!(population.get_population()[0].get_fitness(), 14.);
        assert_eq!(population.get_population()[1].get_fitness(), 14.);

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
        let solution_1: PermSolution = PermSolution::new_raw(
            vec![],
            10.,
            ProblemInstances::TSP(TSPInstance::mock()),
            MutateFunction::None,
        );
        let solution_2: PermSolution = PermSolution::new_raw(
            vec![],
            5.,
            ProblemInstances::TSP(TSPInstance::mock()),
            MutateFunction::None,
        );
        let solution_3: PermSolution = PermSolution::new_raw(
            vec![],
            6.,
            ProblemInstances::TSP(TSPInstance::mock()),
            MutateFunction::None,
        );
        let solution_4: PermSolution = PermSolution::new_raw(
            vec![],
            6.,
            ProblemInstances::TSP(TSPInstance::mock()),
            MutateFunction::None,
        );
        let mut population_1: PermPopulation = PermPopulation::new_raw(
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
        let mut population_2: PermPopulation = PermPopulation::new_raw(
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
