use rand::seq::SliceRandom;

use crate::{
    enumerators::{FitnessFunction, MutateFunction},
    problems::ProblemInstances,
    searchspace::{bits_solution::BitsSolution, Solution},
};

use super::Population;

#[derive(Debug, PartialEq, Clone)]
pub struct BitsPopulation {
    population: Vec<BitsSolution>,
    fittest: BitsSolution,
    fitness_func: FitnessFunction,
    mutate_func: MutateFunction,
}

impl Population<BitsSolution> for BitsPopulation {
    fn get_population(&self) -> &Vec<BitsSolution> {
        &self.population
    }

    fn get_mut_population(&mut self) -> &mut Vec<BitsSolution> {
        &mut self.population
    }

    fn set_population(&mut self, new_pop: Vec<BitsSolution>) {
        self.population = new_pop;
    }

    fn get_fittest(&self) -> BitsSolution {
        self.fittest.clone()
    }

    /// Returns `amount` TSPSolutionBits from the population
    fn select(&self, amount: usize) -> Vec<BitsSolution> {
        let mut rng = &mut rand::thread_rng();
        self.population
            .choose_multiple(&mut rng, amount)
            .cloned()
            .collect()
    }

    /// Calculates the fitness for each `TSPSolutionBits` in the population
    fn calculate_fitness(&mut self) {
        let mut best_fitness: isize = -1;
        for sol in &mut self.population {
            sol.calculate_fitness();
            if sol.get_fitness() as isize > best_fitness {
                self.fittest = sol.clone();
                best_fitness = self.fittest.get_fitness() as isize;
            }
        }
    }

    /// Sorts the individuals in the population by their fitness.
    /// Places the fittest solution first.
    fn sort_by_fitness(&mut self) {
        self.population
            .sort_by(|a, b| a.get_fitness().partial_cmp(&b.get_fitness()).unwrap());
        self.population.reverse();
    }
}

impl BitsPopulation {
    /// Creates a new Population object with a given size. The bitstring size, fitness- and mutation function is also given.
    pub fn new(
        population_size: usize,
        bits_size: usize,
        fitness_func: FitnessFunction,
        mutate_func: MutateFunction,
        mutation_probability: f64,
        problem_instance: ProblemInstances,
    ) -> Self {
        let mut population: Vec<BitsSolution> = vec![];
        for _ in 0..population_size {
            population.push(BitsSolution::new(
                bits_size,
                fitness_func.clone(),
                mutate_func.clone(),
                mutation_probability,
                problem_instance.clone(),
            ));
        }
        let mut res = Self {
            fittest: population.clone()[0].clone(),
            population,
            fitness_func,
            mutate_func,
        };
        res.calculate_fitness();
        res
    }

    /// Create a PopulationTSPBits objects with specific value for each attribute
    pub fn new_raw(
        population: Vec<BitsSolution>,
        fittest: BitsSolution,
        fitness_func: FitnessFunction,
        mutate_func: MutateFunction,
    ) -> Self {
        Self {
            population,
            fittest,
            fitness_func,
            mutate_func,
        }
    }
}

#[cfg(test)]
mod test {
    use bit_vec::BitVec;

    use super::*;

    #[test]
    fn test_new() {
        let population: BitsPopulation = BitsPopulation::new(
            5,
            8,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            0.2,
            ProblemInstances::Benchmark,
        );
        assert_eq!(population.population.len(), 5);
        assert_eq!(
            population.population.get(0).unwrap().get_solution().len(),
            8
        );
    }

    #[test]
    fn test_get_population() {
        let solution_1: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_1: BitsSolution = BitsSolution::new_raw(
            solution_1.clone(),
            0.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_1.len() as f64,
        );
        let solution_2: BitVec = BitVec::from_bytes(&[0b01110110]);
        let tsp_sol_2: BitsSolution = BitsSolution::new_raw(
            solution_2.clone(),
            0.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_2.len() as f64,
        );
        let solution_3: BitVec = BitVec::from_bytes(&[0b00010110]);
        let tsp_sol_3: BitsSolution = BitsSolution::new_raw(
            solution_3.clone(),
            0.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_3.len() as f64,
        );
        let population: BitsPopulation = BitsPopulation::new_raw(
            vec![tsp_sol_1.clone(), tsp_sol_2.clone(), tsp_sol_3.clone()],
            tsp_sol_1.clone(),
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
        );
        assert_eq!(
            population.get_population(),
            &vec![tsp_sol_1, tsp_sol_2, tsp_sol_3]
        );
    }

    #[test]
    fn test_get_fitness() {
        let solution_1: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_1: BitsSolution = BitsSolution::new_raw(
            solution_1.clone(),
            5.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_1.len() as f64,
        );
        let solution_2: BitVec = BitVec::from_bytes(&[0b01110110]);
        let tsp_sol_2: BitsSolution = BitsSolution::new_raw(
            solution_2.clone(),
            5.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_2.len() as f64,
        );
        let solution_3: BitVec = BitVec::from_bytes(&[0b00010110]);
        let tsp_sol_3: BitsSolution = BitsSolution::new_raw(
            solution_3.clone(),
            3.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_3.len() as f64,
        );
        let population: BitsPopulation = BitsPopulation::new_raw(
            vec![tsp_sol_1.clone(), tsp_sol_2, tsp_sol_3],
            tsp_sol_1.clone(),
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
        );
        assert_eq!(population.get_fittest(), tsp_sol_1);
    }

    #[test]
    fn test_calculate_fitness() {
        let solution_1: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_1: BitsSolution = BitsSolution::new_raw(
            solution_1.clone(),
            0.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_1.len() as f64,
        );
        let solution_2: BitVec = BitVec::from_bytes(&[0b01110110]);
        let tsp_sol_2: BitsSolution = BitsSolution::new_raw(
            solution_2.clone(),
            0.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_2.len() as f64,
        );
        let solution_3: BitVec = BitVec::from_bytes(&[0b00010110]);
        let tsp_sol_3: BitsSolution = BitsSolution::new_raw(
            solution_3.clone(),
            0.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_3.len() as f64,
        );
        let mut population: BitsPopulation = BitsPopulation {
            population: vec![tsp_sol_1.clone(), tsp_sol_2, tsp_sol_3],
            fittest: tsp_sol_1,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
        };
        population.calculate_fitness();
        assert_eq!(population.population.get(0).unwrap().get_fitness(), 5.);
        assert_eq!(population.population.get(1).unwrap().get_fitness(), 5.);
        assert_eq!(population.population.get(2).unwrap().get_fitness(), 3.);
        assert_eq!(
            population.get_fittest(),
            population.population.get(0).unwrap().clone()
        );
    }

    #[test]
    fn test_select() {
        let solution_1: BitVec = BitVec::from_bytes(&[0b11011010]);
        let tsp_sol_1: BitsSolution = BitsSolution::new_raw(
            solution_1.clone(),
            0.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_1.len() as f64,
        );
        let solution_2: BitVec = BitVec::from_bytes(&[0b01110110]);
        let tsp_sol_2: BitsSolution = BitsSolution::new_raw(
            solution_2.clone(),
            0.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_2.len() as f64,
        );
        let solution_3: BitVec = BitVec::from_bytes(&[0b00010110]);
        let tsp_sol_3: BitsSolution = BitsSolution::new_raw(
            solution_3.clone(),
            0.,
            FitnessFunction::OneMax,
            MutateFunction::EqualDistFlip,
            1. / solution_3.len() as f64,
        );
        let population: BitsPopulation = BitsPopulation {
            population: vec![tsp_sol_1.clone(), tsp_sol_2, tsp_sol_3],
            fittest: tsp_sol_1,
            fitness_func: FitnessFunction::OneMax,
            mutate_func: MutateFunction::EqualDistFlip,
        };
        let selection: Vec<BitsSolution> = population.select(2);
        assert_eq!(selection.len(), 2);
    }

    #[test]
    fn test_sort_by_fitness() {
        let solution_1: BitsSolution = BitsSolution::new_raw(
            BitVec::from_elem(5, false),
            10.,
            FitnessFunction::LeadingOnes,
            MutateFunction::None,
            0.,
        );
        let solution_2: BitsSolution = BitsSolution::new_raw(
            BitVec::from_elem(5, false),
            5.,
            FitnessFunction::LeadingOnes,
            MutateFunction::None,
            0.,
        );
        let solution_3: BitsSolution = BitsSolution::new_raw(
            BitVec::from_elem(5, false),
            6.,
            FitnessFunction::LeadingOnes,
            MutateFunction::None,
            0.,
        );
        let solution_4: BitsSolution = BitsSolution::new_raw(
            BitVec::from_elem(5, false),
            6.,
            FitnessFunction::LeadingOnes,
            MutateFunction::None,
            0.,
        );
        let mut population_1: BitsPopulation = BitsPopulation::new_raw(
            vec![solution_1.clone(), solution_2, solution_3, solution_4],
            solution_1,
            FitnessFunction::LeadingOnes,
            MutateFunction::None,
        );
        population_1.sort_by_fitness();
        for i in 0..population_1.get_population().len() - 1 {
            assert!(
                population_1.get_population()[i].get_fitness()
                    >= population_1.get_population()[i + 1].get_fitness()
            )
        }
    }
}
