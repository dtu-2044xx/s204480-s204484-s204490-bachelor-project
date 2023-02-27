use std::vec;

use rand::seq::SliceRandom;

use super::tsp_solution::*;

/// Represents a set of solutions
#[derive(Debug, PartialEq, Clone)]
pub struct Population {
    population: Vec<TSPSolution>,
    fittest: Option<TSPSolution>,
}

impl Population {
    /// Creates a new Population object with a given size. The bitstring size is given.
    pub fn new(pop_size: usize, bitstr_size: usize) -> Self {
        let mut population: Vec<TSPSolution> = vec![];
        for i in 0..pop_size {
            population.insert(i, TSPSolution::new(bitstr_size));
        }
        Self {
            population,
            fittest: None,
        }
    }

    pub fn get_population(&self) -> &Vec<TSPSolution> {
        &self.population
    }

    pub fn get_mut_population(&mut self) -> &mut Vec<TSPSolution> {
        &mut self.population
    }

    pub fn set_population(&mut self, new_pop: Vec<TSPSolution>) {
        self.population = new_pop;
    }

    pub fn get_fittest(&self) -> Option<&TSPSolution> {
        self.fittest.as_ref()
    }

    /// Calls `TSPSolution::calculate_fitness()` for each solution, and updates the `self.fittest` attribute.
    pub fn calculate_fitness(&mut self, fitness_func: FitnessFunctions) {
        let mut best_fitness: isize = -1;
        for sol in &mut self.population {
            sol.calculate_fitness(fitness_func.clone());
            if sol.get_fitness() as isize > best_fitness {
                self.fittest = Some(sol.clone());
                best_fitness = self.fittest.as_ref().unwrap().get_fitness() as isize;
            }
        }
    }

    /// Returns a given amount of randomly selected solutions from the population.
    pub fn select(&self, amount: usize) -> Vec<TSPSolution> {
        let mut rng = &mut rand::thread_rng();
        self.population
            .choose_multiple(&mut rng, amount)
            .cloned()
            .collect()
    }
}

#[cfg(test)]
mod test {
    use bit_vec::BitVec;

    use super::*;

    #[test]
    fn test_new() {
        let population: Population = Population::new(5, 8);
        assert_eq!(population.population.len(), 5);
        assert_eq!(
            population.population.get(0).unwrap().get_solution().len(),
            8
        );
    }

    #[test]
    fn test_get_population() {
        let solution_1: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_1: TSPSolution = TSPSolution::new_raw(solution_1, 0);
        let solution_2: BitVec = BitVec::from_bytes(&[0b01110110]);
        let tsp_sol_2: TSPSolution = TSPSolution::new_raw(solution_2, 0);
        let solution_3: BitVec = BitVec::from_bytes(&[0b00010110]);
        let tsp_sol_3: TSPSolution = TSPSolution::new_raw(solution_3, 0);
        let population: Population = Population {
            population: vec![tsp_sol_1.clone(), tsp_sol_2.clone(), tsp_sol_3.clone()],
            fittest: None,
        };
        assert_eq!(
            population.get_population(),
            &vec![tsp_sol_1, tsp_sol_2, tsp_sol_3]
        );
    }

    #[test]
    fn test_get_fitness() {
        let solution_1: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_1: TSPSolution = TSPSolution::new_raw(solution_1, 5);
        let solution_2: BitVec = BitVec::from_bytes(&[0b01110110]);
        let tsp_sol_2: TSPSolution = TSPSolution::new_raw(solution_2, 5);
        let solution_3: BitVec = BitVec::from_bytes(&[0b00010110]);
        let tsp_sol_3: TSPSolution = TSPSolution::new_raw(solution_3, 3);
        let population: Population = Population {
            population: vec![tsp_sol_1.clone(), tsp_sol_2, tsp_sol_3],
            fittest: Some(tsp_sol_1.clone()),
        };
        assert_eq!(population.get_fittest(), Some(&tsp_sol_1));
    }

    #[test]
    fn test_calculate_fitness() {
        let solution_1: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_1: TSPSolution = TSPSolution::new_raw(solution_1, 0);
        let solution_2: BitVec = BitVec::from_bytes(&[0b01110110]);
        let tsp_sol_2: TSPSolution = TSPSolution::new_raw(solution_2, 0);
        let solution_3: BitVec = BitVec::from_bytes(&[0b00010110]);
        let tsp_sol_3: TSPSolution = TSPSolution::new_raw(solution_3, 0);
        let mut population: Population = Population {
            population: vec![tsp_sol_1.clone(), tsp_sol_2, tsp_sol_3],
            fittest: None,
        };
        population.calculate_fitness(FitnessFunctions::OneMax);
        assert_eq!(population.population.get(0).unwrap().get_fitness(), 5);
        assert_eq!(population.population.get(1).unwrap().get_fitness(), 5);
        assert_eq!(population.population.get(2).unwrap().get_fitness(), 3);
        assert_eq!(population.get_fittest(), population.population.get(0));
    }

    #[test]
    fn test_select() {
        let solution_1: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_1: TSPSolution = TSPSolution::new_raw(solution_1, 0);
        let solution_2: BitVec = BitVec::from_bytes(&[0b01110110]);
        let tsp_sol_2: TSPSolution = TSPSolution::new_raw(solution_2, 0);
        let solution_3: BitVec = BitVec::from_bytes(&[0b00010110]);
        let tsp_sol_3: TSPSolution = TSPSolution::new_raw(solution_3, 0);
        let population: Population = Population {
            population: vec![tsp_sol_1.clone(), tsp_sol_2.clone(), tsp_sol_3.clone()],
            fittest: None,
        };
        let selection: Vec<TSPSolution> = population.select(2);
        assert_eq!(selection.len(), 2);
    }
}
