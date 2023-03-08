use crate::end_conditions::EndConditions;
use crate::population::*;
use crate::tsp_parser::Node;
use crate::tsp_solution::*;
use rand::Rng;
use tauri::Window;
use ts_rs::TS;

#[derive(Clone, serde::Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
struct EAData {
    best_fitness: usize,
    generation: usize,
    done: bool,
    genes: Vec<Node>,
    solution: Vec<usize>,
}

#[derive(Debug)]
pub struct EAComputation {
    generation_count: usize,
    mu: usize,
    lambda: usize,
    mutate_method: String,
    crossover_method: String,
    min_or_max: bool,
    end_conditions: EndConditions,
    path: String,
}
impl EAComputation {
    /// Used to initialize an EA Computation.
    /// Takes five arguments: mu lambda, end_conditions, min_or_max and path
    /// mu: Amount of individuals in each generation
    /// lambda: Amount of offspring produced in each generation
    /// end_conditions: An EndCondition object specifying when computation should terminate
    /// min_or_max: True means lower fitness is better and false means higher fitness is better
    /// path: A string with a path to a TSPLib file
    pub fn init_ea_computation(
        mu: usize,
        lambda: usize,
        mutate_method: String,
        crossover_method: String,
        min_or_max: bool,
        end_conditions: EndConditions,
        path: String,
    ) -> Self {
        Self {
            generation_count: 0,
            mu,
            lambda,
            mutate_method,
            crossover_method,
            min_or_max,
            end_conditions,
            path,
        }
    }
    /// Takes no arguments.
    /// Creates offspring and then picks the best solutions out of both the offspring and the current generation to make a new generation.
    /// Finishes when an end condition is reached.
    pub fn run_ea(&mut self, window: Window) {
        let path: String = String::from(&self.path);
        let mut population = Population::create_population(self.mu, self.min_or_max, path); // should get the 'true' value from somewhere (should know that it's TSP and in this problem, lower fitness is better)
        population.calculate_fitness();
        let mut generations: Vec<usize> = vec![self.generation_count];
        let mut fitnesses: Vec<usize> = vec![population.get_fittest().fitness];
        let mut best_solution: TSPSolution = population.get_fittest().clone();
        let mut s = vec![];
        while !self.end_condition_reached(
            fitnesses[fitnesses.len() - 1],
            generations[generations.len() - 1],
        ) {
            self.generation_count += 1;
            let mut offspring: Vec<TSPSolution> = vec![];
            for i in 0..self.lambda {
                let mut clone: TSPSolution;
                match self.crossover_method.as_str() {
                    "order" => {
                        let parents: Vec<&TSPSolution> = population.select(2);
                        clone = self.order_crossover(parents[0], parents[1]);
                    }
                    // "position" => {}
                    _ => {
                        clone = population.select(1)[0].clone();
                    }
                }
                match self.mutate_method.as_str() {
                    "exchange" => self.mutate_exchange(&mut clone),
                    "jump" => self.mutate_jump(&mut clone),
                    "2-opt" => self.two_opt(&mut clone),
                    _ => {}
                }

                offspring.insert(i, clone);
            }
            population.population.append(&mut offspring);
            let mut new_population: Vec<TSPSolution> = vec![];
            for i in 0..self.mu {
                // optimize
                population.calculate_fitness();
                new_population.insert(
                    i,
                    population
                        .population
                        .remove(population.index_of_fittest_solution),
                );
            }
            population.population = new_population;
            population.calculate_fitness();

            if population.get_fittest().fitness != fitnesses[fitnesses.len() - 1]
                && (self.min_or_max
                    ^ (population.get_fittest().fitness > fitnesses[fitnesses.len() - 1]))
            {
                generations.insert(generations.len(), self.generation_count);
                fitnesses.insert(fitnesses.len(), population.get_fittest().fitness);
                best_solution = population.get_fittest().clone();
            }
            s = best_solution.solution.clone();
            for gene in s.iter_mut() {
                *gene += 1
            }
            match window.emit(
                "eaData",
                EAData {
                    best_fitness: best_solution.fitness,
                    generation: self.generation_count,
                    done: false,
                    genes: best_solution.tsp_instance.nodes.clone(),
                    solution: s.clone(),
                },
            ) {
                Ok(_) => (),
                Err(_) => (),
            }
        }
        match window.emit(
            "eaData",
            EAData {
                best_fitness: best_solution.fitness,
                generation: self.generation_count,
                done: true,
                genes: best_solution.tsp_instance.nodes,
                solution: s,
            },
        ) {
            Ok(_) => (),
            Err(_) => (),
        }
    }
    /// Takes one argument: The fitness of the best solution so far.
    /// Return true if an end condition has been reached, and false otherwise
    pub fn end_condition_reached(
        &self,
        best_current_fitness: usize,
        last_generation_change: usize,
    ) -> bool {
        self.end_conditions
            .reached_generation_limit(self.generation_count)
            || self.end_conditions.reached_time_limit()
            || self
                .end_conditions
                .reached_no_changes(last_generation_change, self.generation_count)
            || self
                .end_conditions
                .reached_desired_fitness(best_current_fitness)
    }
    /// Takes one argument: A TSPSolution to mutate.
    /// Does the mutation on the provided TSPSolution and does not return anything.
    /// Mutation consists of switching the position of two randomly selected elements.
    /// A change is guaranteed.
    pub fn mutate_exchange(&self, tsp_solution: &mut TSPSolution) {
        let numbers: Vec<usize> = EAComputation::generate_numbers(2, tsp_solution.solution.len());
        let index_1: usize = numbers[0];
        let index_2: usize = numbers[1];

        let city_2: usize = tsp_solution.solution.remove(index_2);
        tsp_solution.solution.insert(index_1, city_2);
        let city_1: usize = tsp_solution.solution.remove(index_1 + 1);
        tsp_solution.solution.insert(index_2, city_1);
    }
    /// Takes one argument: A TSPSolution to mutate.
    /// Does the mutation on the provided TSPSolution and does not return anything.
    /// Mutation consists of removing a random city and inserting it again in a new position.
    /// A change is guaranteed.
    pub fn mutate_jump(&self, tsp_solution: &mut TSPSolution) {
        let numbers: Vec<usize> = EAComputation::generate_numbers(2, tsp_solution.solution.len());
        let index_1: usize = numbers[0];
        let index_2: usize = numbers[1];

        let city: usize = tsp_solution.solution.remove(index_1);
        tsp_solution.solution.insert(index_2, city);
    }
    /// Used for generating an amount of different numbers from zero to max (max not included).
    /// Takes two integers as arguments: an amount and the max.
    /// Returns a Vec with the numbers in sorted order.
    pub fn generate_numbers(amount: usize, max: usize) -> Vec<usize> {
        let mut numbers: Vec<usize> = vec![rand::thread_rng().gen_range(0..max)];
        while numbers.len() < amount {
            let new_number: usize = rand::thread_rng().gen_range(0..max);
            if !numbers.contains(&new_number) {
                numbers.insert(numbers.len(), new_number);
            }
        }
        numbers.sort();
        numbers
    }
    /// Reverses the order of the cities from index_1 + 1 to index_2 (including both), effectively doing two_opt_swap
    /// Takes three arguments: A TSPSolution and two integers: index_1 and index_2
    /// index_1 has to be smaller than index_2
    pub fn two_opt_swap(&self, tsp_solution: &mut TSPSolution, index_1: usize, index_2: usize) {
        let solution_part_1: Vec<usize> = tsp_solution.solution[0..=index_1].to_vec();
        let mut solution_part_2: Vec<usize> =
            tsp_solution.solution[(index_1 + 1)..=index_2].to_vec();
        solution_part_2.reverse();

        let mut solution_part_3: Vec<usize> =
            tsp_solution.solution[(index_2 + 1)..tsp_solution.solution.len()].to_vec();
        tsp_solution.solution = solution_part_1;
        tsp_solution.solution.append(&mut solution_part_2);
        tsp_solution.solution.append(&mut solution_part_3);
    }
    /// Goes through every combination of vertices and changes the solution if one is better.
    /// Function is deterministic.
    /// Takes one argument: A TSPSolution.
    /// Changes the TSPSolution and does not return anything.
    pub fn two_opt(&self, tsp_solution: &mut TSPSolution) {
        for index_1 in 0..tsp_solution.solution.len() {
            for index_2 in (index_1 + 1)..tsp_solution.solution.len() {
                let old_distance: usize = tsp_solution.tsp_instance.get_distance(
                    tsp_solution.solution[index_1],
                    tsp_solution.solution[(index_1 + 1) % tsp_solution.solution.len()],
                ) + tsp_solution.tsp_instance.get_distance(
                    tsp_solution.solution[index_2],
                    tsp_solution.solution[(index_2 + 1) % tsp_solution.solution.len()],
                );
                let new_distance: usize = tsp_solution.tsp_instance.get_distance(
                    tsp_solution.solution[index_1],
                    tsp_solution.solution[index_2],
                ) + tsp_solution.tsp_instance.get_distance(
                    tsp_solution.solution[(index_1 + 1) % tsp_solution.solution.len()],
                    tsp_solution.solution[(index_2 + 1) % tsp_solution.solution.len()],
                );
                if new_distance < old_distance {
                    self.two_opt_swap(tsp_solution, index_1, index_2);
                    let difference = old_distance - new_distance;
                    tsp_solution.fitness -= difference;
                    return;
                }
            }
        }
    }
    pub fn order_crossover(&self, parent_1: &TSPSolution, parent_2: &TSPSolution) -> TSPSolution {
        let amount_of_cities = parent_1.solution.len();
        let mut missing_numbers: Vec<usize> = vec![];
        let numbers: Vec<usize> = EAComputation::generate_numbers(2, amount_of_cities);
        // Create vector with all numbers in the order of parent_2 starting from j as it's the first index not meant to be copied from parent_1
        for i in 0..amount_of_cities {
            missing_numbers.insert(i, parent_2.solution[(numbers[1] + i) % amount_of_cities]);
        }
        let mut offspring: TSPSolution = parent_1.clone();
        for i in (numbers[0] + 1)..numbers[1] {
            let index: usize = EAComputation::index_of(offspring.solution[i], &missing_numbers);
            missing_numbers.remove(index);
        }
        let mut index: usize = numbers[1];
        while missing_numbers.len() > 0 {
            offspring.solution[index % amount_of_cities] = missing_numbers.remove(0);
            index += 1;
        }
        offspring
    }
    /// Returns the index of the first element in the second argument.
    /// Takes two arguments: A usize for the integer to search for and a vector with usizes
    /// Delete this and use iter().position instead?
    pub fn index_of(elem: usize, vec: &Vec<usize>) -> usize {
        for i in 0..vec.len() {
            if vec[i] == elem {
                return i;
            }
        }
        vec.len()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::tsp_parser::{tsp_parser, TSPInstance};
    use bit_vec::BitVec;

    #[ignore]
    #[test]
    fn test_run_ea() {
        let mut bit_vec: BitVec = BitVec::from_elem(4, false);
        bit_vec.set(0, true);
        let end_conditions: EndConditions =
            EndConditions::init_end_conditions(bit_vec, 100000, 0, 0, 0, true);

        let mut _ea_computation: EAComputation = EAComputation::init_ea_computation(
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

    #[test]
    fn test_end_condition_reached() {
        let mut bit_vec: BitVec = BitVec::from_elem(4, false);
        bit_vec.set(0, true);
        bit_vec.set(2, true);
        bit_vec.set(3, true);
        let min_or_max = true;
        let end_conditions: EndConditions =
            EndConditions::init_end_conditions(bit_vec, 1000, 0, 5000, 200, min_or_max);

        let mut ea_computation: EAComputation = EAComputation::init_ea_computation(
            1,
            1,
            "exchange".to_string(),
            "".to_string(),
            min_or_max,
            end_conditions,
            "tsp_test.txt".to_string(),
        );
        ea_computation.generation_count = 1;
        assert_eq!(
            ea_computation.end_condition_reached(10000, ea_computation.generation_count),
            false
        );
        ea_computation.generation_count = 999;
        assert_eq!(
            ea_computation.end_condition_reached(5001, ea_computation.generation_count),
            false
        );
        assert_eq!(
            ea_computation.end_condition_reached(5000, ea_computation.generation_count),
            true
        );
        assert_eq!(
            ea_computation.end_condition_reached(4999, ea_computation.generation_count),
            true
        );
        assert_eq!(ea_computation.end_condition_reached(5001, 800), false);
        ea_computation.generation_count += 1;
        assert_eq!(
            ea_computation.end_condition_reached(5001, ea_computation.generation_count),
            true
        );
        assert_eq!(
            ea_computation.end_condition_reached(5000, ea_computation.generation_count),
            true
        );
        assert_eq!(
            ea_computation.end_condition_reached(4999, ea_computation.generation_count),
            true
        );
        assert_eq!(ea_computation.end_condition_reached(5001, 800), true);
        ea_computation.generation_count += 1;
        assert_eq!(
            ea_computation.end_condition_reached(5001, ea_computation.generation_count),
            true
        );
        assert_eq!(
            ea_computation.end_condition_reached(5000, ea_computation.generation_count),
            true
        );
        assert_eq!(
            ea_computation.end_condition_reached(4999, ea_computation.generation_count),
            true
        );
        assert_eq!(ea_computation.end_condition_reached(5001, 800), true);
    }

    #[test]
    fn test_mutate_exchange() {
        let bit_vec: BitVec = BitVec::from_elem(4, false);
        let end_conditions: EndConditions =
            EndConditions::init_end_conditions(bit_vec, 1000, 0, 0, 0, true);

        let ea_computation: EAComputation = EAComputation::init_ea_computation(
            1,
            1,
            "exchange".to_string(),
            "".to_string(),
            true,
            end_conditions,
            "tsp_test.txt".to_string(),
        );
        let tsp_instance: TSPInstance = tsp_parser("tsp_test.txt");
        let mut solution: TSPSolution = TSPSolution {
            solution: vec![0, 1, 2, 3],
            fitness: 0,
            tsp_instance,
        };
        let original_solution = solution.clone();
        ea_computation.mutate_exchange(&mut solution);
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
    fn test_generate_numbers() {
        let numbers_1: Vec<usize> = EAComputation::generate_numbers(3, 10);
        assert!(numbers_1[0] < numbers_1[1] && numbers_1[1] < numbers_1[2]);

        let numbers_2: Vec<usize> = EAComputation::generate_numbers(3, 3);
        assert_eq!(numbers_2[0], 0);
        assert_eq!(numbers_2[1], 1);
        assert_eq!(numbers_2[2], 2);
    }

    #[test]
    fn test_two_opt_swap() {
        let bit_vec: BitVec = BitVec::from_elem(4, false);
        let end_conditions: EndConditions =
            EndConditions::init_end_conditions(bit_vec, 1000, 0, 0, 0, true);

        let ea_computation: EAComputation = EAComputation::init_ea_computation(
            1,
            1,
            "2-opt".to_string(),
            "".to_string(),
            true,
            end_conditions,
            "tsp_test.txt".to_string(),
        );
        let tsp_instance: TSPInstance = tsp_parser("tsp_test.txt");
        let mut solution: TSPSolution = TSPSolution {
            solution: vec![0, 1, 2, 3],
            fitness: 0,
            tsp_instance,
        };
        ea_computation.two_opt_swap(&mut solution, 1, 3);
        let expected_solution: Vec<usize> = vec![0, 1, 3, 2];
        assert_eq!(solution.solution, expected_solution);
    }

    #[test]
    fn test_two_opt() {
        let bit_vec: BitVec = BitVec::from_elem(4, false);
        let end_conditions: EndConditions =
            EndConditions::init_end_conditions(bit_vec, 1000, 0, 0, 0, true);

        let ea_computation: EAComputation = EAComputation::init_ea_computation(
            1,
            1,
            "2-opt".to_string(),
            "".to_string(),
            true,
            end_conditions,
            "test_two_opt.txt".to_string(),
        );
        let tsp_instance: TSPInstance = tsp_parser("test_two_opt.txt");
        let mut solution: TSPSolution = TSPSolution {
            solution: vec![0, 1, 2, 4, 3],
            fitness: 0,
            tsp_instance,
        };
        solution.calculate_fitness();
        let original_fitness: usize = solution.fitness;
        let expected_solution: Vec<usize> = vec![0, 1, 4, 2, 3];
        ea_computation.two_opt(&mut solution);
        let fitness: usize = solution.fitness;
        solution.calculate_fitness();
        assert_eq!(fitness, solution.fitness);
        assert!(solution.fitness < original_fitness);
        assert_eq!(solution.solution, expected_solution);
    }
}
