// File written by Peter (s204484)
// new_props function is written by Gustav (s204490)
use super::{graph::Node, Solution};
use crate::{
    algorithms::aco::{mmas::pheromones_perm::PheromonesPerm, Pheromones},
    enumerators::MutateFunction,
    helper_functions::generate_numbers,
    problems::ProblemInstances,
};
use rand::Rng;
use serde::{Deserialize, Serialize};

/// Represents a solution in the permutation search space.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PermSolution {
    /// The permutation solution
    solution: Vec<f64>,
    /// The solution's fitness value
    fitness: f64,
    /// The problem instance, e.g. a TSP instance
    problem_instance: ProblemInstances,
    /// The mutation function the solution needs to use
    mutate_func: MutateFunction,
}

impl Solution<Vec<f64>> for PermSolution {
    fn get_solution(&self) -> &Vec<f64> {
        &self.solution
    }
    fn get_mut_solution(&mut self) -> &mut Vec<f64> {
        &mut self.solution
    }
    fn get_fitness(&self) -> f64 {
        self.fitness
    }

    fn calculate_fitness(&mut self) {
        match self.problem_instance.clone() {
            ProblemInstances::TSP(tsp_instance) => {
                self.fitness = tsp_instance
                    .get_distance(self.solution[self.solution.len() - 1], self.solution[0])
                    as f64;
                for index in 0..self.solution.len() - 1 {
                    self.fitness += tsp_instance
                        .get_distance(self.solution[index], self.solution[index + 1])
                        as f64;
                }
            }
            ProblemInstances::Benchmark => {
                panic!("Benchmark problems is not supported in the permutation searchspace")
            }
            ProblemInstances::KS(_) => {
                panic!("KS problems is not supported in the permutation searchspace")
            }
        }
    }

    fn mutate(&mut self) {
        match self.mutate_func {
            MutateFunction::Exchange => {
                let numbers: Vec<usize> = generate_numbers(2, self.solution.len());
                let index_1: usize = numbers[0];
                let index_2: usize = numbers[1];

                let city_2: f64 = self.solution.remove(index_2);
                self.solution.insert(index_1, city_2);
                let city_1: f64 = self.solution.remove(index_1 + 1);
                self.solution.insert(index_2, city_1);
                self.calculate_fitness()
            }
            MutateFunction::Jump => {
                let numbers: Vec<usize> = generate_numbers(2, self.solution.len());
                let index_1: usize = numbers[0];
                let index_2: usize = numbers[1];

                let city: f64 = self.solution.remove(index_1);
                self.solution.insert(index_2, city);
                self.calculate_fitness()
            }
            MutateFunction::DeterministicLocalSearch => match self.problem_instance.clone() {
                // Inspired by pseudocode at https://en.wikipedia.org/wiki/2-opt
                ProblemInstances::TSP(tsp_instance) => {
                    for index_1 in 0..self.solution.len() {
                        for index_2 in (index_1 + 1)..self.solution.len() {
                            let old_distance: usize = tsp_instance.get_distance(
                                self.solution[index_1],
                                self.solution[(index_1 + 1) % self.solution.len()],
                            ) + tsp_instance.get_distance(
                                self.solution[index_2],
                                self.solution[(index_2 + 1) % self.solution.len()],
                            );
                            let new_distance: usize = tsp_instance
                                .get_distance(self.solution[index_1], self.solution[index_2])
                                + tsp_instance.get_distance(
                                    self.solution[(index_1 + 1) % self.solution.len()],
                                    self.solution[(index_2 + 1) % self.solution.len()],
                                );
                            if new_distance < old_distance {
                                self.two_opt_swap(index_1, index_2);
                                let difference: usize = old_distance - new_distance;
                                self.fitness -= difference as f64;
                                return;
                            }
                        }
                    }
                }
                ProblemInstances::Benchmark => {
                    panic!("Benchmark problems has no support for two-opt")
                }
                ProblemInstances::KS(_) => panic!("KS problems has no support for two-opt"),
            },
            MutateFunction::TwoOpt => match self.problem_instance.clone() {
                // Inspired by pseudocode at https://en.wikipedia.org/wiki/2-opt
                ProblemInstances::TSP(tsp_instance) => {
                    let numbers: Vec<usize> = generate_numbers(2, self.solution.len());
                    let index_1: usize = numbers[0];
                    let index_2: usize = numbers[1];
                    let old_distance: usize = tsp_instance.get_distance(
                        self.solution[index_1],
                        self.solution[(index_1 + 1) % self.solution.len()],
                    ) + tsp_instance.get_distance(
                        self.solution[index_2],
                        self.solution[(index_2 + 1) % self.solution.len()],
                    );
                    let new_distance: usize = tsp_instance
                        .get_distance(self.solution[index_1], self.solution[index_2])
                        + tsp_instance.get_distance(
                            self.solution[(index_1 + 1) % self.solution.len()],
                            self.solution[(index_2 + 1) % self.solution.len()],
                        );
                    self.two_opt_swap(index_1, index_2);
                    let difference: isize = old_distance as isize - new_distance as isize;
                    let new_fitness: isize = self.fitness as isize - difference;
                    self.fitness = new_fitness as f64
                }
                ProblemInstances::Benchmark => {
                    panic!("Benchmark problems has no support for two-opt")
                }
                ProblemInstances::KS(_) => panic!("KS problems has no support for two-opt"),
            },
            MutateFunction::None => self.calculate_fitness(),
            MutateFunction::EqualDistFlip => {
                panic!("This mutation function is not supported in the permutation searchspace")
            }
            MutateFunction::EqualDistFlipImproved => {
                panic!("This mutation function is not supported in the permutation searchspace")
            }
            MutateFunction::RLS => {
                panic!("This mutation function is not supported in the permutation searchspace")
            }
        }
    }
}

impl PermSolution {
    /// Returns a PermSolution object with its solution being a random order of node indices
    /// # Arguments
    /// * `problem_instance` - The run's problem whic is used to determine how to make the solution
    /// * `mutate_func` - The mutation function the solution should use
    pub fn new(problem_instance: ProblemInstances, mutate_func: MutateFunction) -> Self {
        match problem_instance {
            ProblemInstances::TSP(tsp_instance) => {
                let mut solution: Vec<f64> = vec![];
                let mut missing_numbers_in_solution: Vec<usize> =
                    (0..tsp_instance.get_matrix_dim()).collect();
                while !missing_numbers_in_solution.is_empty() {
                    let index: usize =
                        rand::thread_rng().gen_range(0..missing_numbers_in_solution.len());
                    solution.append(&mut vec![missing_numbers_in_solution.remove(index) as f64]);
                }
                Self {
                    solution,
                    fitness: 0.,
                    problem_instance: ProblemInstances::TSP(tsp_instance),
                    mutate_func,
                }
            }
            ProblemInstances::Benchmark => {
                panic!("Benchmark problems is not supported in the permutation searchspace")
            }
            ProblemInstances::KS(_) => {
                panic!("KS problems is not supported in the permutation searchspace")
            }
        }
    }

    /// Creates a PermSolution object where each attribute is specified with parameters
    pub fn new_raw(
        solution: Vec<f64>,
        fitness: f64,
        problem_instance: ProblemInstances,
        mutate_func: MutateFunction,
    ) -> Self {
        Self {
            solution,
            fitness,
            problem_instance,
            mutate_func,
        }
    }

    /// Creates a new PermSolution where each edge in the graph has a certain probability of being chosen.
    ///
    /// The fitness value will default to 0.
    ///
    /// Used by MMAS
    /// # Arguments
    /// * `problem_instance` - The run's problem whic is used to determine how to make the solution
    /// * `alpha` - the MMAS alpha value
    /// * `beta` - the MMAS beta value
    /// * `pheromones` - the MMAS pheromone table
    pub fn new_probs(
        problem_instance: &ProblemInstances,
        alpha: f64,
        beta: f64,
        pheromones: &PheromonesPerm,
    ) -> Self {
        match problem_instance.clone() {
            ProblemInstances::TSP(tsp_instance) => {
                let mut solution: Vec<f64> = vec![0.]; // Node with index 0 is always the starting point
                let size = tsp_instance.get_matrix_dim();
                let mut nodes_left: Vec<usize> = (1..tsp_instance.get_matrix_dim()).collect();

                while nodes_left.len() != 1 {
                    // Calculate R
                    let src = *solution.last().unwrap();
                    let mut r = 0.;
                    let mut edge_probs: Vec<(usize, f64)> = vec![]; // The usize is the index of the node we want to go to. The f64 is the corresponding edge's probability value
                    for dest in 0..size {
                        // Check if destination node is already in the solution
                        let mut visited = solution.iter();
                        match visited.find(|&&n| n == dest as f64) {
                            // If visited then try next edge
                            Some(_) => {
                                continue;
                            }
                            None => {
                                let tau = pheromones.lookup(src as usize, dest);
                                let eta = 1. / (tsp_instance.get_distance(src, dest as f64)) as f64;
                                r += tau.powf(alpha) * eta.powf(beta);
                                edge_probs.push((dest, tau.powf(alpha) * eta.powf(beta)));
                            }
                        }
                    }

                    // Calculate probability for each edge and sort in ascending order
                    for prob in &mut edge_probs {
                        prob.1 /= r;
                    }
                    edge_probs.sort_by(|(_, a), (_, b)| a.partial_cmp(b).unwrap());

                    // Create cumulitative sum
                    // Example:
                    // If the edge probabilities are {(1,0.20), (2,0.35), (3,0.45)}
                    // The cumulitative sum becomes: {(3,1.0), (2,0.55), (1,0.20), (0,0)}
                    // The last element is not an edge, but used to include the number 0 in the cumulitative sum which is used later when choosing an edge
                    let mut cumul_sum: Vec<(usize, f64)> = vec![];
                    // The edge with the highest probability is the first element
                    for i in (0..edge_probs.len()).rev() {
                        let mut sum = 0.;
                        let mut idx = 0;
                        for (j, item) in edge_probs.iter().enumerate().take(i + 1) {
                            sum += item.1;
                            idx = j;
                        }
                        cumul_sum.push((edge_probs[idx].0, sum));
                    }
                    cumul_sum.push((0, 0.));

                    // Choose an edge based on probabilities
                    // Example:
                    // A random number in the range [0;1] is choosen, e.g. 0.70
                    // If the cumulitative sum is: {(3,1.0), (2,0.55), (1,0.20), (0,0)}
                    // Then the edge with index 3 is chosen
                    let rn: f64 = rand::thread_rng().gen_range(0.0..1.0);
                    let mut chosen_node = 0;
                    for i in 0..cumul_sum.len() - 1 {
                        if cumul_sum[i + 1].1 == 0. {
                            if cumul_sum[i].1 >= rn && rn >= cumul_sum[i + 1].1 {
                                chosen_node = cumul_sum[i].0;
                            }
                        } else if cumul_sum[i].1 >= rn && rn > cumul_sum[i + 1].1 {
                            chosen_node = cumul_sum[i].0;
                        }
                    }

                    // Find the chosen node's index in the vector of remaining nodes
                    let chosen_node_vec_idx =
                        nodes_left.iter().position(|&x| x == chosen_node).unwrap();
                    // Remove the node from the list and add it to the solution
                    solution.append(&mut vec![nodes_left.remove(chosen_node_vec_idx) as f64]);
                }

                // Complete the solution with the remaining node
                solution.append(&mut vec![nodes_left.pop().unwrap() as f64]);

                Self {
                    solution,
                    fitness: 0.,
                    problem_instance: problem_instance.to_owned(),
                    mutate_func: MutateFunction::None,
                }
            }
            ProblemInstances::Benchmark => {
                panic!("Benchmark problems are not supported in the permutation searchspace")
            }
            ProblemInstances::KS(_) => {
                panic!("Knapsack problems are not supported in the permutation searchspace")
            }
        }
    }

    pub fn set_mutation_function(&mut self, mutate_function: MutateFunction) {
        self.mutate_func = mutate_function;
    }

    pub fn get_mutation_function(&self) -> MutateFunction {
        self.mutate_func.clone()
    }

    /// Reverses the order of the nodes from index_1 + 1 to index_2 (including both)
    /// index_1 has to be smaller than index_2
    // Inspired by pseudocode at https://en.wikipedia.org/wiki/2-opt
    fn two_opt_swap(&mut self, index_1: usize, index_2: usize) {
        let solution_part_1: Vec<f64> = self.solution[0..=index_1].to_vec();
        let mut solution_part_2: Vec<f64> = self.solution[(index_1 + 1)..=index_2].to_vec();
        solution_part_2.reverse();

        let mut solution_part_3: Vec<f64> =
            self.solution[(index_2 + 1)..self.solution.len()].to_vec();
        self.solution = solution_part_1;
        self.solution.append(&mut solution_part_2);
        self.solution.append(&mut solution_part_3);
    }

    pub fn set_solution_index(&mut self, index: usize, elem: f64) {
        self.solution[index] = elem;
    }

    pub fn get_prob_instance(&self) -> &ProblemInstances {
        &self.problem_instance
    }

    pub fn get_instance_graph_nodes(&self) -> Vec<Node> {
        match self.problem_instance.clone() {
            ProblemInstances::TSP(tsp_instance) => tsp_instance.get_nodes(),
            ProblemInstances::Benchmark => panic!("Benchmarking does not support graph nodes"),
            ProblemInstances::KS(_) => panic!("Knapsack does not support graph nodes"),
        }
    }
}

#[cfg(test)]
mod tests {

    use crate::problems::{tsp_instance::TSPInstance, Instance};

    use super::*;

    #[test]
    fn test_new() {
        let tsp_instance = TSPInstance::parse("tsp_test.txt");
        let sol: PermSolution = PermSolution::new(
            ProblemInstances::TSP(tsp_instance),
            MutateFunction::DeterministicLocalSearch,
        );
        assert_eq!(sol.solution.len(), 4);
    }

    #[test]
    fn test_new_probs() {
        let tsp_instance = TSPInstance::parse("tsp_test.txt");
        let mut phero = PheromonesPerm::new(4, 0.5, 0., 0.);
        let phero_before = phero.clone();
        let mut sol: PermSolution =
            PermSolution::new_probs(&ProblemInstances::TSP(tsp_instance), 1., 1., &phero);
        sol.calculate_fitness();
        phero.update(sol.get_solution().clone());
        assert_ne!(phero, phero_before);
    }

    #[test]
    fn test_calculate_fitness() {
        let tsp_instance = TSPInstance::parse(r"tsp_test.txt");
        let mut solution: PermSolution = PermSolution {
            solution: vec![0., 1., 2., 3.],
            fitness: 0.,
            problem_instance: ProblemInstances::TSP(tsp_instance),
            mutate_func: MutateFunction::DeterministicLocalSearch,
        };
        solution.calculate_fitness();
        assert_eq!(solution.fitness, 14.);

        let tsp_instance_2 = TSPInstance::parse(r"tsp_test.txt");
        let mut solution_2: PermSolution = PermSolution {
            solution: vec![0., 2., 1., 3.],
            fitness: 0.,
            problem_instance: ProblemInstances::TSP(tsp_instance_2),
            mutate_func: MutateFunction::DeterministicLocalSearch,
        };
        solution_2.calculate_fitness();
        assert_eq!(solution_2.fitness, 14.);
    }

    #[test]
    fn test_mutate_exchange() {
        let tsp_instance = TSPInstance::parse("tsp_test.txt");
        let mut solution: PermSolution = PermSolution {
            solution: vec![0., 1., 2., 3.],
            fitness: 0.,
            problem_instance: ProblemInstances::TSP(tsp_instance),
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
        let tsp_instance = TSPInstance::parse("tsp_test.txt");
        let mut solution: PermSolution = PermSolution {
            solution: vec![0., 1., 2., 3.],
            fitness: 0.,
            problem_instance: ProblemInstances::TSP(tsp_instance),
            mutate_func: MutateFunction::DeterministicLocalSearch,
        };
        solution.two_opt_swap(1, 3);
        let expected_solution: Vec<f64> = vec![0., 1., 3., 2.];
        assert_eq!(solution.solution, expected_solution);
    }

    #[test]
    fn test_two_opt() {
        let tsp_instance = TSPInstance::parse("test_two_opt.txt");
        let mut solution: PermSolution = PermSolution {
            solution: vec![0., 1., 2., 4., 3.],
            fitness: 0.,
            problem_instance: ProblemInstances::TSP(tsp_instance),
            mutate_func: MutateFunction::DeterministicLocalSearch,
        };
        solution.calculate_fitness();
        let original_fitness: f64 = solution.fitness;
        let expected_solution: Vec<f64> = vec![0., 1., 4., 2., 3.];
        solution.mutate();
        let fitness: f64 = solution.fitness;
        solution.calculate_fitness();
        assert_eq!(fitness, solution.fitness);
        assert!(solution.fitness < original_fitness);
        assert_eq!(solution.solution, expected_solution);
    }
}
