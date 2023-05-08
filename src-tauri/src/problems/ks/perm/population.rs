use crate::{
    helper_functions::HelperFunctions,
    problems::{ks::ks_instance::KSInstance, Population, Solution},
};

use super::solution::KSSolution;

pub struct KSPopulation {
    population: Vec<KSSolution>,
    fittest: KSSolution,
    minimize: bool,
}

impl Population<KSSolution> for KSPopulation {

    fn get_population(&self) -> &Vec<KSSolution> {
        &self.population
    }

    fn get_mut_population(&mut self) -> &mut Vec<KSSolution> {
        &mut self.population
    }

    fn set_population(&mut self, new_pop: Vec<KSSolution>) {
        self.population = new_pop
    }

    fn get_fittest(&self) -> KSSolution {
        self.fittest.clone()
    }

    fn calculate_fitness(&mut self) {
        self.get_mut_population()[0].calculate_fitness();
        let mut fittest = self.get_population()[0].clone();
        for i in 1..self.population.len() {
            self.get_mut_population()[i].calculate_fitness();
            if self.minimize ^ (self.get_population()[i].get_fitness() >= fittest.get_fitness()) {
                fittest = self.get_population()[i].clone();
            }
        }
        self.fittest = fittest
    }

    fn select(&self, amount: usize) -> Vec<KSSolution> {
        if amount > self.population.len() {
            let number: Vec<usize> =
                HelperFunctions::generate_numbers(1, self.get_population().len());
            return vec![self.get_population()[number[0]].clone()];
        }
        let mut individuals_to_return = vec![];
        let numbers: Vec<usize> =
            HelperFunctions::generate_numbers(amount, self.get_population().len());
        for i in 0..numbers.len() {
            individuals_to_return.insert(i, self.get_population()[numbers[i]].clone());
        }
        individuals_to_return
    }

    fn sort_by_fitness(&mut self) {
        self.population.sort_unstable_by_key(|k| k.get_fitness());
        if !self.minimize {
            self.population.reverse();
        }
    }
}

impl KSPopulation {
    pub fn new(mu: usize, minimize: bool, ks_instace: KSInstance) -> Self {
        let mut population = vec![];
        for _ in 0..mu {
            population.push(KSSolution::new(ks_instace.clone()));
        }
        let fittest = population[0].clone();
        let mut population_object = Self {
            population,
            fittest,
            minimize,
        };
        population_object.calculate_fitness();
        population_object
    }

    pub fn new_raw(population: Vec<KSSolution>, fittest: KSSolution, minimize: bool) -> Self {
        Self {
            population,
            fittest,
            minimize,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new() {
        let population = KSPopulation::new(5, false, KSInstance::parse(""));
        assert_eq!(population.get_population().len(), 5);
        assert_eq!(population.minimize, false);
    }

    #[test]
    fn test_select() {
        let ks_instace = KSInstance::parse("");
        let mut population =
            KSPopulation::new(10, true, ks_instace.clone());
        assert_eq!(population.select(3).len(), 3);
        assert_eq!(population.select(10).len(), 10);
        assert_eq!(population.select(20).len(), 1);

        let solution = KSSolution::new_raw(
            vec![1, 0, 0, 1, 0, 1],
            7,
            ks_instace,
        );
        population.population = vec![solution.clone()];
        assert_eq!(population.select(1)[0].get_fitness(), 7);
        for i in 0..3 {
            assert_eq!(
                solution.get_solution()[i],
                population.select(1)[0].get_solution()[i]
            );
        }
    }

    #[test]
    fn test_calculate_fitness_and_get_fittest() {
        let ks_instance_1 = KSInstance::parse("");
        let ks_instance_2 = KSInstance::parse("");
        let solution_1 = KSSolution::new_raw(
            vec![1, 0, 0, 1, 0, 1],
            0,
            ks_instance_1,
        );
        let solution_2 = KSSolution::new_raw(
            vec![0,0,1,0,1,1],
            0,
            ks_instance_2,
        );
        let mut population = KSPopulation {
            population: vec![solution_1, solution_2.clone()],
            fittest: solution_2,
            minimize: true,
        };
        population.calculate_fitness();
        assert_eq!(population.get_population()[0].get_fitness(), 7);
        assert_eq!(population.get_population()[1].get_fitness(), 13);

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
        let ks_instance = KSInstance::parse("");
        let solution_1 = KSSolution::new_raw(
            vec![],
            10,
            ks_instance.clone(),
        );
        let solution_2 = KSSolution::new_raw(
            vec![],
            16,
            ks_instance.clone(),
        );
        let solution_3 = KSSolution::new_raw(
            vec![],
            36,
            ks_instance.clone(),
        );
        let solution_4 = KSSolution::new_raw(
            vec![],
            28,
            ks_instance,
        );
        let mut population_1 = KSPopulation::new_raw(
            vec![
                solution_1.clone(),
                solution_2.clone(),
                solution_3.clone(),
                solution_4.clone(),
            ],
            solution_3.clone(),
            false,
        );
        population_1.sort_by_fitness();
        for i in 0..population_1.get_population().len() - 1 {
            assert!(
                population_1.get_population()[i].get_fitness()
                    >= population_1.get_population()[i + 1].get_fitness()
            )
        }
        let mut population_2 = KSPopulation::new_raw(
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