use std::sync::{Arc, Mutex};

use bit_vec::BitVec;
use ts_rs::TS;

use super::{
    computation::Computation,
    enumerators::{EATypes, FitnessFunction, MutateFunction},
    population::Population,
    population_tsp_bits::PopulationTSPBits,
    tsp_solution::TSPSolution,
    tsp_solution_bits::TSPSolutionBits,
};

/// Data payload sent from backend to frontend
#[derive(Debug, Clone, serde::Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct EABitData {
    pub bitstr_size: usize,
    pub solutions: Vec<Vec<u8>>,
    pub optimal_sol: Vec<u8>,
    pub optimal_fit: usize,
    pub fitnesses: Vec<usize>,
    pub done: bool,
}

/// Represents an object that computes EA with bitstrings
#[derive(Debug, PartialEq, Clone)]
pub struct ComputationEABits {
    current_generation: usize,
    mu: usize,
    lambda: usize,
    mutate_func: MutateFunction,
    mut_prob: f64,
    ea_type: EATypes,
    population: PopulationTSPBits,
    fitness_func: FitnessFunction,
    optimal_fitness: usize,
    optimal_solution: BitVec,
}

/// ComputationEABits derives from the Computation interface
impl Computation<EABitData> for ComputationEABits {
    fn run(&mut self, output: &Arc<Mutex<EABitData>>) {
        self.population.calculate_fitness();
        let mut best_fitness = self.population.get_fittest().get_fitness();
        while best_fitness != self.optimal_fitness {
            let mut offsprings = self.population.select(self.lambda);
            for offspring in &mut offsprings {
                offspring.mutate();
                offspring.calculate_fitness()
            }
            self.population.get_mut_population().append(&mut offsprings);
            self.population.sort_by_fitness();
            let mut next_generation: Vec<TSPSolutionBits> = vec![];
            for i in 0..self.mu {
                next_generation.insert(i, self.population.get_population()[i].clone());
            }
            self.population.set_population(next_generation);
            self.population.calculate_fitness();
            self.current_generation += 1;
            best_fitness = self.population.get_fittest().get_fitness();
            {
                let mut guard = output.lock().unwrap();
                guard.bitstr_size = self.optimal_solution.len();
                if best_fitness != self.optimal_fitness {
                    guard.done = false
                } else {
                    guard.done = true;
                }
                guard.optimal_fit = self.optimal_fitness;
                let mut solutions: Vec<Vec<u8>> = vec![];
                let mut fitnesses: Vec<usize> = vec![];
                for sol in self.population.get_population().into_iter() {
                    solutions.insert(solutions.len(), sol.get_solution().to_bytes());
                    fitnesses.insert(fitnesses.len(), sol.get_fitness());
                }
                guard.solutions.append(&mut solutions);
                guard.fitnesses.append(&mut fitnesses);
                guard.optimal_sol = self.optimal_solution.to_bytes();
            }
        }
    }
}

impl ComputationEABits {
    /// Creates a new ComputationEABits object based on parameters that will be sent from the frontend.
    pub fn new(
        mu: usize,
        lambda: usize,
        mutation_str: String,
        mut_prob: f64,
        ea_type_str: String,
        bitstr_size: usize,
        fitness_func_str: String,
    ) -> Self {
        let mutate_func: MutateFunction;
        let ea_type: EATypes;
        let fitness_func: FitnessFunction;
        let optimal_fitness: usize;
        let optimal_solution: BitVec;

        match mutation_str.as_str() {
            "EqualDistFlip" => {
                mutate_func = MutateFunction::EqualDistFlip;
            }
            _ => {
                mutate_func = MutateFunction::EqualDistFlip;
            }
        }
        match ea_type_str.as_str() {
            "Plus" => {
                ea_type = EATypes::Plus;
            }
            _ => {
                ea_type = EATypes::Plus;
            }
        }
        match fitness_func_str.as_str() {
            "OneMax" => {
                fitness_func = FitnessFunction::OneMax;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
            "LeadingOnes" => {
                fitness_func = FitnessFunction::LeadingOnes;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
            _ => {
                fitness_func = FitnessFunction::OneMax;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
        }

        Self {
            current_generation: 0,
            mu,
            lambda,
            mutate_func: mutate_func.clone(),
            fitness_func: fitness_func.clone(),
            mut_prob,
            ea_type,
            population: PopulationTSPBits::new(mu, bitstr_size, fitness_func, mutate_func),
            optimal_fitness,
            optimal_solution,
        }
    }
}

#[cfg(test)]
mod test {
    use super::*;

    #[test]
    fn test_new() {
        let ea = ComputationEABits::new(
            1,
            1,
            "EqualDistFlip".to_string(),
            0.5,
            "Plus".to_string(),
            8,
            "OneMax".to_string(),
        );
        assert_eq!(ea.current_generation, 0);
        assert_eq!(ea.mu, 1);
        assert_eq!(ea.lambda, 1);
        assert_eq!(ea.mutate_func, MutateFunction::EqualDistFlip);
        assert_eq!(ea.mut_prob, 0.5);
        assert_eq!(ea.ea_type, EATypes::Plus);
        assert_eq!(ea.population.get_population().len(), 1);
        assert_eq!(ea.fitness_func, FitnessFunction::OneMax);
        assert_eq!(ea.optimal_fitness, 8);
    }
}
