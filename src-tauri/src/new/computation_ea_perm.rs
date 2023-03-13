use std::sync::{Arc, Mutex};

use super::{
    computation::Computation,
    end_conditions_ea::EndConditions,
    enumerators::{CrossOverFunction, MutateFunction},
    helper_functions::HelperFunctions,
    population_tsp_perm::PopulationTSPPerm,
    tsp_solution_perm::TSPSolutionPerm,
};
use crate::new::population::Population;
use crate::new::tsp_solution::TSPSolution;
use crate::tsp_parser::Node;
use ts_rs::TS;

#[derive(Clone, serde::Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct EAPermData {
    pub fitnesses: Vec<usize>,
    pub generations: Vec<usize>,
    pub done: bool,
    pub genes: Vec<Node>,
    pub solution: Vec<usize>,
}

pub struct ComputationEAPerm {
    generation_count: usize,
    mu: usize,
    lambda: usize,
    mutate_method: MutateFunction,
    crossover_method: CrossOverFunction,
    minimize: bool,
    end_conditions: EndConditions,
    path: String,
}

impl Computation<EAPermData> for ComputationEAPerm {
    /// Takes no arguments.
    /// Creates offspring and then picks the best solutions out of both the offspring and the current generation to make a new generation.
    /// Finishes when an end condition is reached.
    fn run(&mut self, output: &Arc<Mutex<EAPermData>>) {
        let path: String = String::from(&self.path);
        let mut population =
            PopulationTSPPerm::new(self.mu, self.minimize, path, self.mutate_method.clone());
        population.calculate_fitness();
        let mut generations: Vec<usize> = vec![self.generation_count];
        let mut fitnesses: Vec<usize> = vec![population.get_fittest().get_fitness()];
        while !self.end_conditions.end_condition_reached(
            self.generation_count,
            fitnesses[fitnesses.len() - 1],
            generations[generations.len() - 1],
        ) {
            self.generation_count += 1;
            let mut offspring: Vec<TSPSolutionPerm> = vec![];
            for i in 0..self.lambda {
                let parents: Vec<TSPSolutionPerm> = population.select(2);
                let mut clone: TSPSolutionPerm = self.crossover(parents);
                clone.mutate();
                clone.calculate_fitness();
                offspring.insert(i, clone);
            }
            population.get_mut_population().append(&mut offspring);
            population.sort_by_fitness();
            let mut new_population: Vec<TSPSolutionPerm> = vec![];
            for i in 0..self.mu {
                new_population.insert(i, population.get_population()[i].clone());
            }
            population.set_population(new_population);
            population.calculate_fitness();

            if population.get_fittest().get_fitness() != fitnesses[fitnesses.len() - 1]
                && (self.minimize
                    ^ (population.get_fittest().get_fitness() > fitnesses[fitnesses.len() - 1]))
            {
                generations.insert(generations.len(), self.generation_count);
                fitnesses.insert(fitnesses.len(), population.get_fittest().get_fitness());
            }
            {
                let mut guard = output.lock().unwrap();
                if !self.end_conditions.end_condition_reached(
                    self.generation_count,
                    fitnesses[fitnesses.len() - 1],
                    generations[generations.len() - 1],
                ) {
                    guard.done = false;
                } else {
                    guard.done = true
                }
                guard.generations = generations.clone();
                guard.fitnesses = fitnesses.clone();
                guard.genes = population.get_fittest().get_tsp_instance_nodes();
                let mut sol = population.get_fittest().get_solution().clone();
                for gene in sol.iter_mut() {
                    *gene += 1
                }
                guard.solution = sol;
            }
        }
    }
}

impl ComputationEAPerm {
    /// Used to initialize an EA Computation.
    /// Takes five arguments: mu lambda, end_conditions, min_or_max and path
    /// mu: Amount of individuals in each generation
    /// lambda: Amount of offspring produced in each generation
    /// end_conditions: An EndCondition object specifying when computation should terminate
    /// min_or_max: True means lower fitness is better and false means higher fitness is better
    /// path: A string with a path to a TSPLib file
    pub fn new(
        mu: usize,
        lambda: usize,
        mutate_method_str: String,
        crossover_method_str: String,
        minimize: bool,
        end_conditions: EndConditions,
        path: String,
    ) -> Self {
        let mutate_method: MutateFunction;
        match mutate_method_str.as_str() {
            "EqualDistFlip" => mutate_method = MutateFunction::EqualDistFlip,
            "exchange" => mutate_method = MutateFunction::Exchange,
            "jump" => mutate_method = MutateFunction::Jump,
            "2-opt" => mutate_method = MutateFunction::TwoOpt,
            "none" => mutate_method = MutateFunction::None,
            _ => mutate_method = MutateFunction::None,
        };
        let crossover_method: CrossOverFunction;
        match crossover_method_str.as_str() {
            "order" => crossover_method = CrossOverFunction::Order,
            "none" => crossover_method = CrossOverFunction::None,
            _ => crossover_method = CrossOverFunction::None,
        }
        Self {
            generation_count: 0,
            mu,
            lambda,
            mutate_method,
            crossover_method,
            minimize,
            end_conditions,
            path,
        }
    }
    pub fn crossover(&self, parents: Vec<TSPSolutionPerm>) -> TSPSolutionPerm {
        match self.crossover_method {
            CrossOverFunction::Order => {
                let parent_1 = &parents[0];
                let parent_2 = &parents[1];
                let amount_of_cities = parent_1.get_solution().len();
                let mut missing_numbers: Vec<usize> = vec![];
                let numbers: Vec<usize> = HelperFunctions::generate_numbers(2, amount_of_cities);
                // Create vector with all numbers in the order of parent_2 starting from j as it's the first index not meant to be copied from parent_1
                for i in 0..amount_of_cities {
                    missing_numbers.insert(
                        i,
                        parent_2.get_solution()[(numbers[1] + i) % amount_of_cities],
                    );
                }
                let mut offspring: TSPSolutionPerm = parent_1.clone();
                for i in (numbers[0] + 1)..numbers[1] {
                    let index: usize =
                        HelperFunctions::index_of(offspring.get_solution()[i], &missing_numbers);
                    missing_numbers.remove(index);
                }
                let mut index: usize = numbers[1];
                while missing_numbers.len() > 0 {
                    offspring
                        .set_solution_index(index % amount_of_cities, missing_numbers.remove(0));
                    index += 1;
                }
                offspring
            }
            CrossOverFunction::None => {
                let index: Vec<usize> = HelperFunctions::generate_numbers(1, parents.len());
                parents[index[0]].clone()
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use bit_vec::BitVec;

    #[ignore]
    #[test]
    fn test_run_ea() {
        let mut bit_vec: BitVec = BitVec::from_elem(4, false);
        bit_vec.set(0, true);
        let end_conditions: EndConditions = EndConditions::new(bit_vec, 100000, 0, 0, 0, true);

        let mut _ea_computation: ComputationEAPerm = ComputationEAPerm::new(
            1,
            1,
            "exchange".to_string(),
            "".to_string(),
            true,
            end_conditions,
            "eil51.tsp".to_string(),
        );
        // ea_computation.run_ea();
    }
}
