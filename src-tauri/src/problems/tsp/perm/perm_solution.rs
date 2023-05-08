use rand::Rng;
use serde::{Deserialize, Serialize};

use crate::{
    algorithms::aco::{mmas::pheromones_perm::PheromonesPerm, Pheromones},
    enumerators::{MutateFunction, FitnessFunction},
    helper_functions::HelperFunctions,
    problems::{
        tsp::tsp_instance::{Node, TSPInstance},
        Solution,
    },
};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PermSolution {
    solution: Vec<usize>,
    fitness: usize,
    tsp_instance: TSPInstance,
    mutate_func: MutateFunction,
}

impl Solution<Vec<usize>> for PermSolution {
    fn get_solution(&self) -> &Vec<usize> {
        &self.solution
    }
    fn get_mut_solution(&mut self) -> &mut Vec<usize> {
        &mut self.solution
    }
    fn get_fitness(&self) -> usize {
        self.fitness
    }
    /// Calculates the fitness value of the caller based on its solution value.
    /// Takes no arguments.
    fn calculate_fitness(&mut self) {
        let fit = FitnessFunction::TSP;

        match fit {
            FitnessFunction::TSP => {
                self.fitness = self
                    .tsp_instance
                    .get_distance(self.solution[self.solution.len() - 1], self.solution[0]);
                for index in 0..self.solution.len() - 1 {
                    self.fitness += self
                        .tsp_instance
                        .get_distance(self.solution[index], self.solution[index + 1]);
                }
            }
            FitnessFunction::KS => panic!("Knapsack problem is not supported in the permutation searchspace"),
            FitnessFunction::LeadingOnes => panic!("LeadingOnes is not supported in the permutation searchspace"),
            FitnessFunction::OneMax => panic!("OneMax is not supported in the permutation searchspace"),
        }
    }
    /// Mutates the TSPSolutionPerm it is called upon.
    /// Does not return anything.
    /// IMPORTANT: Probably leaves and incorrect fitness, so call its calculate_fitness method afterwards.
    fn mutate(&mut self) {
        match self.mutate_func {
            MutateFunction::Exchange => {
                let numbers: Vec<usize> = HelperFunctions::generate_numbers(2, self.solution.len());
                let index_1: usize = numbers[0];
                let index_2: usize = numbers[1];

                let city_2: usize = self.solution.remove(index_2);
                self.solution.insert(index_1, city_2);
                let city_1: usize = self.solution.remove(index_1 + 1);
                self.solution.insert(index_2, city_1);
            }
            MutateFunction::Jump => {
                let numbers: Vec<usize> = HelperFunctions::generate_numbers(2, self.solution.len());
                let index_1: usize = numbers[0];
                let index_2: usize = numbers[1];

                let city: usize = self.solution.remove(index_1);
                self.solution.insert(index_2, city);
            }
            MutateFunction::TwoOptCheats => {
                for index_1 in 0..self.solution.len() {
                    for index_2 in (index_1 + 1)..self.solution.len() {
                        let old_distance: usize = self.tsp_instance.get_distance(
                            self.solution[index_1],
                            self.solution[(index_1 + 1) % self.solution.len()],
                        ) + self.tsp_instance.get_distance(
                            self.solution[index_2],
                            self.solution[(index_2 + 1) % self.solution.len()],
                        );
                        let new_distance: usize = self
                            .tsp_instance
                            .get_distance(self.solution[index_1], self.solution[index_2])
                            + self.tsp_instance.get_distance(
                                self.solution[(index_1 + 1) % self.solution.len()],
                                self.solution[(index_2 + 1) % self.solution.len()],
                            );
                        if new_distance < old_distance {
                            self.two_opt_swap(index_1, index_2);
                            let difference = old_distance - new_distance;
                            self.fitness -= difference;
                            return;
                        }
                    }
                }
            }
            MutateFunction::TwoOptNormal => {
                let numbers: Vec<usize> = HelperFunctions::generate_numbers(2, self.solution.len());
                let index_1: usize = numbers[0];
                let index_2: usize = numbers[1];
                let old_distance: usize = self.tsp_instance.get_distance(
                    self.solution[index_1],
                    self.solution[(index_1 + 1) % self.solution.len()],
                ) + self.tsp_instance.get_distance(
                    self.solution[index_2],
                    self.solution[(index_2 + 1) % self.solution.len()],
                );
                let new_distance: usize = self
                    .tsp_instance
                    .get_distance(self.solution[index_1], self.solution[index_2])
                    + self.tsp_instance.get_distance(
                        self.solution[(index_1 + 1) % self.solution.len()],
                        self.solution[(index_2 + 1) % self.solution.len()],
                    );
                self.two_opt_swap(index_1, index_2);
                let difference: isize = old_distance as isize - new_distance as isize;
                let new_fitness: isize = self.fitness as isize - difference;
                self.fitness = new_fitness as usize;
                return;
            }
            _ => {}
        }
    }
}

impl PermSolution {
    /// Returns a TSPSolution with its solution being a random order of cities.
    /// Takes one argument: The path for the TSPInstance file.
    /// Does not automatically call its calculate_fitness method.
    pub fn new(tsp_instance: TSPInstance, mutate_func: MutateFunction) -> Self {
        let mut solution: Vec<usize> = vec![];
        let mut missing_numbers_in_solution: Vec<usize> = (0..tsp_instance.matrix_dim).collect();
        while missing_numbers_in_solution.len() != 0 {
            let index: usize = rand::thread_rng().gen_range(0..missing_numbers_in_solution.len());
            solution.append(&mut vec![missing_numbers_in_solution.remove(index)]);
        }
        Self {
            solution,
            fitness: 0,
            tsp_instance,
            mutate_func,
        }
    }

    pub fn new_raw(
        solution: Vec<usize>,
        fitness: usize,
        tsp_instance: TSPInstance,
        mutate_func: MutateFunction,
    ) -> Self {
        Self {
            solution,
            fitness,
            tsp_instance,
            mutate_func,
        }
    }

    pub fn new_probs(
        tsp_instance: &TSPInstance,
        alpha: f64,
        beta: f64,
        pheromones: &PheromonesPerm,
    ) -> Self {
        let mut solution: Vec<usize> = vec![0]; // Gene_0 is always the starting gene
        let size = tsp_instance.matrix_dim;
        let mut genes_left: Vec<usize> = (1..tsp_instance.matrix_dim).collect();

        while genes_left.len() != 1 {
            // Calculate R
            let src = solution.last().unwrap().clone();
            let mut r = 0.;
            let mut edge_probs: Vec<(usize, f64)> = vec![];
            for dest in 0..size {
                // Check if destination node is already in the solution
                let mut visited = solution.iter();
                match visited.find(|&&n| n == dest) {
                    // If visited then try next edge
                    Some(_) => {
                        continue;
                    }
                    None => {
                        let tau = pheromones.lookup(src, dest);
                        let eta = 1. / (tsp_instance.get_distance(src, dest)) as f64;
                        r += tau.powf(alpha) * eta.powf(beta);
                        edge_probs.push((dest, tau.powf(alpha) * eta.powf(beta)));
                    }
                }
            }

            // Calculate probability for each edge and sort in ascending order
            for prob in &mut edge_probs {
                prob.1 = prob.1 / r;
            }
            edge_probs.sort_by(|(_, a), (_, b)| a.partial_cmp(b).unwrap());

            // Create cumulitative sum
            let mut cumul_sum: Vec<(usize, f64)> = vec![];
            for i in (0..edge_probs.len()).rev() {
                let mut sum = 0.;
                let mut idx = 0;
                for j in 0..i + 1 {
                    sum += edge_probs[j].1;
                    idx = j;
                }
                cumul_sum.push((edge_probs[idx].0, sum));
            }
            cumul_sum.push((0, 0.));

            // Choose an edge based on probabilities
            let r: f64 = rand::thread_rng().gen_range(0.0..1.0);
            let mut chosen_gene = 0;
            for i in 0..cumul_sum.len() - 1 {
                if cumul_sum[(i + 1) % cumul_sum.len()].1 == 0. {
                    if cumul_sum[i].1 >= r && r >= cumul_sum[(i + 1) % cumul_sum.len()].1 {
                        chosen_gene = cumul_sum[i].0;
                    }
                } else {
                    if cumul_sum[i].1 >= r && r > cumul_sum[(i + 1) % cumul_sum.len()].1 {
                        chosen_gene = cumul_sum[i].0;
                    }
                }
            }

            let chosen_gene_idx = genes_left.iter().position(|&x| x == chosen_gene).unwrap();

            solution.append(&mut vec![genes_left.remove(chosen_gene_idx)]);
        }

        // Complete the solution
        solution.append(&mut vec![genes_left.pop().unwrap()]);

        Self {
            solution,
            fitness: 0,
            tsp_instance: tsp_instance.to_owned(),
            mutate_func: MutateFunction::None,
        }
    }

    /// Reverses the order of the cities from index_1 + 1 to index_2 (including both), effectively doing two_opt_swap
    /// Takes three arguments: A TSPSolution and two integers: index_1 and index_2
    /// index_1 has to be smaller than index_2
    fn two_opt_swap(&mut self, index_1: usize, index_2: usize) {
        let solution_part_1: Vec<usize> = self.solution[0..=index_1].to_vec();
        let mut solution_part_2: Vec<usize> = self.solution[(index_1 + 1)..=index_2].to_vec();
        solution_part_2.reverse();

        let mut solution_part_3: Vec<usize> =
            self.solution[(index_2 + 1)..self.solution.len()].to_vec();
        self.solution = solution_part_1;
        self.solution.append(&mut solution_part_2);
        self.solution.append(&mut solution_part_3);
    }

    pub fn set_solution_index(&mut self, index: usize, elem: usize) {
        self.solution[index] = elem;
    }
    pub fn get_tsp_instance(&self) -> &TSPInstance {
        &self.tsp_instance
    }
    pub fn get_tsp_instance_nodes(&self) -> Vec<Node> {
        self.tsp_instance.nodes.clone()
    }
}

#[cfg(test)]
mod tests {
    use crate::problems::tsp::tsp_instance::tsp_parser;

    use super::*;

    #[test]
    fn test_new() {
        let tsp_instance: TSPInstance = tsp_parser("tsp_test.txt");
        let sol: PermSolution = PermSolution::new(tsp_instance, MutateFunction::TwoOptCheats);
        assert_eq!(sol.solution.len(), 4);
    }

    #[test]
    fn test_new_probs() {
        let tsp_instance = tsp_parser("tsp_test.txt");
        let mut phero = PheromonesPerm::new(4, 0.5, 0., 0.);
        let phero_before = phero.clone();
        let mut sol: PermSolution = PermSolution::new_probs(&tsp_instance, 1., 1., &phero);
        sol.calculate_fitness();
        phero.update(sol.get_solution().clone());
        assert_ne!(phero, phero_before);
    }

    #[test]
    fn test_calculate_fitness() {
        let tsp_instance: TSPInstance = tsp_parser(r"tsp_test.txt");
        let mut solution: PermSolution = PermSolution {
            solution: vec![0, 1, 2, 3],
            fitness: 0,
            tsp_instance,
            mutate_func: MutateFunction::TwoOptCheats,
        };
        solution.calculate_fitness();
        assert_eq!(solution.fitness, 14);

        let tsp_instance_2: TSPInstance = tsp_parser(r"tsp_test.txt");
        let mut solution_2: PermSolution = PermSolution {
            solution: vec![0, 2, 1, 3],
            fitness: 0,
            tsp_instance: tsp_instance_2,
            mutate_func: MutateFunction::TwoOptCheats,
        };
        solution_2.calculate_fitness();
        assert_eq!(solution_2.fitness, 14);
    }

    #[test]
    fn test_mutate_exchange() {
        let tsp_instance: TSPInstance = tsp_parser("tsp_test.txt");
        let mut solution: PermSolution = PermSolution {
            solution: vec![0, 1, 2, 3],
            fitness: 0,
            tsp_instance,
            mutate_func: MutateFunction::Exchange,
        };

        let original_solution = solution.clone();
        solution.mutate();
        let mut amount_of_elements_in_the_same_position = 0;
        let mut amount_of_elements_in_a_different_position = 0;
        for i in 0..solution.solution.len() {
            if original_solution.solution.get(i).unwrap() == solution.solution.get(i).unwrap() {
                amount_of_elements_in_the_same_position += 1;
            } else {
                amount_of_elements_in_a_different_position += 1;
            }
        }
        assert_eq!(
            amount_of_elements_in_the_same_position,
            original_solution.solution.len() - 2
        );
        assert_eq!(amount_of_elements_in_a_different_position, 2);
    }

    #[test]
    fn test_two_opt_swap() {
        let tsp_instance: TSPInstance = tsp_parser("tsp_test.txt");
        let mut solution: PermSolution = PermSolution {
            solution: vec![0, 1, 2, 3],
            fitness: 0,
            tsp_instance,
            mutate_func: MutateFunction::TwoOptCheats,
        };
        solution.two_opt_swap(1, 3);
        let expected_solution: Vec<usize> = vec![0, 1, 3, 2];
        assert_eq!(solution.solution, expected_solution);
    }

    #[test]
    fn test_two_opt() {
        let tsp_instance: TSPInstance = tsp_parser("test_two_opt.txt");
        let mut solution: PermSolution = PermSolution {
            solution: vec![0, 1, 2, 4, 3],
            fitness: 0,
            tsp_instance,
            mutate_func: MutateFunction::TwoOptCheats,
        };
        solution.calculate_fitness();
        let original_fitness: usize = solution.fitness;
        let expected_solution: Vec<usize> = vec![0, 1, 4, 2, 3];
        solution.mutate();
        let fitness: usize = solution.fitness;
        solution.calculate_fitness();
        assert_eq!(fitness, solution.fitness);
        assert!(solution.fitness < original_fitness);
        assert_eq!(solution.solution, expected_solution);
    }
}
