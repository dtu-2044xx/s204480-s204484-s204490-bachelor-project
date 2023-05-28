// File written by Gustav (s204490)
use super::Population;
use crate::{
    enumerators::{FitnessFunction, MutateFunction},
    problems::ProblemInstances,
    searchspace::{bits_solution::BitsSolution, Solution},
};
use rand::seq::SliceRandom;

/// Struct for representing a population containing bitstring solutions
#[derive(Debug)]
pub struct BitsPopulation {
    /// The population as a vector of `BitsSolution` objects
    population: Vec<BitsSolution>,
    /// The fittest solution in the population
    fittest: BitsSolution,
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

    fn select(&self, amount: usize) -> Vec<BitsSolution> {
        let mut rng = &mut rand::thread_rng();
        self.population
            .choose_multiple(&mut rng, amount)
            .cloned()
            .collect()
    }

    fn calculate_fitness(&mut self) {
        let mut best_fitness = -1.;
        for sol in &mut self.population {
            sol.calculate_fitness();
            if sol.get_fitness() > best_fitness {
                self.fittest = sol.clone();
                best_fitness = self.fittest.get_fitness();
            }
        }
    }

    fn sort_by_fitness(&mut self) {
        self.population
            .sort_by(|a, b| b.get_fitness().partial_cmp(&a.get_fitness()).unwrap());
    }
}

impl BitsPopulation {
    /// Creates a new `BitsPopulation` based on the given arguments
    ///
    /// The fitness of the entire population is calculated by the constructor
    /// # Arguments
    /// * `population_size` - the total amount of solutions in the population
    /// * `bits_size` - the size of the solutions' bitstring
    /// * `fitness_func` - the fitness function the entire population has to use
    /// * `mutate_func` - the mutation function the entire population has to use
    /// * `mutation_probaility` - a constant some mutation functions use
    /// * `problem_instance` - the problem the population is used for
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
        let mut population_obj = Self {
            fittest: population.clone()[0].clone(),
            population,
        };
        population_obj.calculate_fitness();
        population_obj
    }

    /// Create a `BitsPopulation` objects with specific value for each attribute
    pub fn new_raw(population: Vec<BitsSolution>, fittest: BitsSolution) -> Self {
        Self {
            population,
            fittest,
        }
    }

    /// Sets the population's fittest solution to the given `solution`
    pub fn set_fittest(&mut self, solution: BitsSolution) {
        self.fittest = solution;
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
