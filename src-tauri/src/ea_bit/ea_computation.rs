use std::vec;

use bit_vec::BitVec;
use rand::Rng;
use tauri::Window;

use super::{
    population::Population,
    tsp_solution::{FitnessFunctions, TSPSolution},
};

#[derive(Clone, serde::Serialize)]
struct Payload {
    population: Vec<Vec<u8>>,
    optimal_solution: Vec<u8>,
    optimal_fitness: usize,
    done: bool,
    bitstr_size: usize,
}

#[derive(Debug, PartialEq, Clone)]
pub enum MutateFunctions {
    EqualDistFlip,
}

#[derive(Debug, PartialEq, Clone)]
pub enum EATypes {
    Plus,
}

#[derive(Debug, PartialEq, Clone)]
pub struct EAComputation {
    current_generation: usize,
    mu: usize,
    lambda: usize,
    mutation: MutateFunctions,
    mut_prob: f64,
    ea_type: EATypes,
    population: Population,
    fitness_func: FitnessFunctions,
    optimal_fitness: usize,
    optimal_solution: BitVec,
}

impl EAComputation {
    /// Creates a new EAComputation object based on parameters that will be sent from the frontend.
    pub fn new(
        mu: usize,
        lambda: usize,
        mutation_str: String,
        mut_prob: f64,
        ea_type_str: String,
        bitstr_size: usize,
        fitness_func_str: String,
    ) -> Self {
        let mutation: MutateFunctions;
        let ea_type: EATypes;
        let fitness_func: FitnessFunctions;
        let optimal_fitness: usize;
        let optimal_solution: BitVec;

        match mutation_str.as_str() {
            "EqualDistFlip" => {
                mutation = MutateFunctions::EqualDistFlip;
            }
            _ => {
                mutation = MutateFunctions::EqualDistFlip;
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
                fitness_func = FitnessFunctions::OneMax;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
            "LeadingOnes" => {
                fitness_func = FitnessFunctions::LeadingOnes;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
            _ => {
                fitness_func = FitnessFunctions::OneMax;
                optimal_fitness = bitstr_size;
                optimal_solution = BitVec::from_elem(bitstr_size, true);
            }
        }

        Self {
            current_generation: 0,
            mu,
            lambda,
            mutation,
            mut_prob,
            ea_type,
            population: Population::new(mu, bitstr_size),
            fitness_func,
            optimal_fitness,
            optimal_solution,
        }
    }

    fn mutate(&self, solution: &mut TSPSolution) {
        match self.mutation {
            MutateFunctions::EqualDistFlip => {
                for i in 0..solution.get_solution().len() {
                    let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
                    if r <= self.mut_prob as f64
                    /*&& !solution.get_solution().get(i).unwrap()*/
                    {
                        let val = !solution.get_solution()[i].clone();
                        solution.get_mut_solution().set(i, val);
                    }
                }
            }
        }
    }

    pub fn run(&mut self, window: Window) {
        let fitness_func = self.fitness_func.clone();
        self.population.calculate_fitness(fitness_func.clone());
        let mut best_fitness = self.population.get_fittest().unwrap().get_fitness();
        while best_fitness != self.optimal_fitness {
            let mut offsprings = self.population.select(self.lambda);
            for offspring in &mut offsprings {
                self.mutate(offspring);
            }
            self.population.get_mut_population().append(&mut offsprings);
            let mut next_generation: Vec<TSPSolution> = vec![];
            for i in 0..self.mu {
                self.population.calculate_fitness(fitness_func.clone());
                next_generation.insert(i, self.population.get_fittest().unwrap().clone());
            }
            self.population.set_population(next_generation);
            self.population.calculate_fitness(fitness_func.clone());
            self.current_generation += 1;
            best_fitness = self.population.get_fittest().unwrap().get_fitness();
            let mut solutions: Vec<Vec<u8>> = vec![];
            for sol in self.population.get_population().into_iter() {
                solutions.insert(solutions.len(), sol.get_solution().to_bytes());
            }
            match window.emit(
                "eaBitData",
                Payload {
                    population: solutions,
                    optimal_solution: self.optimal_solution.to_bytes(),
                    optimal_fitness: self.optimal_fitness,
                    done: false,
                    bitstr_size: self.optimal_solution.len(),
                },
            ) {
                Ok(_) => (),
                Err(_) => (),
            }
        }
        let mut solutions: Vec<Vec<u8>> = vec![];
        for sol in self.population.get_population().into_iter() {
            solutions.insert(solutions.len(), sol.get_solution().to_bytes());
        }
        match window.emit(
            "eaBitData",
            Payload {
                population: solutions,
                optimal_solution: self.optimal_solution.to_bytes(),
                optimal_fitness: self.optimal_fitness,
                done: true,
                bitstr_size: self.optimal_solution.len(),
            },
        ) {
            Ok(_) => (),
            Err(_) => (),
        }
        println!("Done");
    }
}

#[cfg(test)]
mod test {
    use super::*;

    #[test]
    fn test_new() {
        let ea = EAComputation::new(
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
        assert_eq!(ea.mutation, MutateFunctions::EqualDistFlip);
        assert_eq!(ea.mut_prob, 0.5);
        assert_eq!(ea.ea_type, EATypes::Plus);
        assert_eq!(ea.population.get_population().len(), 1);
        assert_eq!(ea.fitness_func, FitnessFunctions::OneMax);
        assert_eq!(ea.optimal_fitness, 8);
    }
}
