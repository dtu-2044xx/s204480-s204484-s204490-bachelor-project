use crate::end_conditions::EndConditions;
use crate::population::*;
use crate::tsp_solution::*;
use rand::Rng;

#[derive(Debug)]
struct EAComputation {
    mu: usize,
    lambda: usize,
    generation_count: usize,
    min_or_max: bool,
    end_conditions: EndConditions,
}
impl EAComputation {
    /// Used to initialize an EA Computation.
    /// Takes to arguments: mu and lambda
    /// mu: Amount of individuals in each generation
    /// lambda: Amount of offspring produced in each generation
    pub fn init_ea_computation(mu: usize, lambda: usize) -> Self {
        let end_conditions: EndConditions = EndConditions::init_end_conditions(1000);
        Self {
            mu,
            lambda,
            generation_count: 0,
            min_or_max: true,
            end_conditions,
        }
    }
    pub fn run_ea(&mut self) {
        let mut population = Population::create_population(self.mu, self.min_or_max); // should get the 'true' value from somewhere (should know that it's TSP and in this problem, lower fitness is better)
        population.calculate_fitness();
        let mut generations: Vec<usize> = vec![self.generation_count];
        let mut fitnesses: Vec<usize> = vec![population.get_fittest().fitness];

        while !self.end_condition_reached() {
            self.generation_count += 1;
            let mut offspring: Vec<TSPSolution> = vec![];
            for i in 0..self.lambda {
                let mut clone: TSPSolution = (*population.select(1).get(0).unwrap()).clone();
                self.mutate_exchange(&mut clone);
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
            if (self.min_or_max
                && population.get_fittest().fitness < *fitnesses.get(fitnesses.len() - 1).unwrap())
                || (!self.min_or_max
                    && population.get_fittest().fitness
                        > *fitnesses.get(fitnesses.len() - 1).unwrap())
            {
                generations.insert(generations.len(), self.generation_count);
                fitnesses.insert(fitnesses.len(), population.get_fittest().fitness);
            }
        }
    }
    pub fn end_condition_reached(&self) -> bool {
        // move this into end_conditions
        if self.end_conditions.use_gen_limit()
            && self.generation_count > self.end_conditions.generation_limit
        {
            // maybe should call an endcondition method for doing the check instead?
            return true;
        }
        false
    }
    /// Takes one argument: A TSPSolution to mutate.
    /// Does the mutation on the provided TSPSolution and does not return anything.
    /// Mutation consists of switching the position of two randomly selected elements.
    /// A change is guaranteed.
    pub fn mutate_exchange(&self, tsp_solution: &mut TSPSolution) {
        println!("[mutate_exchange] Beginning mutation. {:#?}", tsp_solution);
        let mut index_1 = rand::thread_rng().gen_range(0..tsp_solution.solution.len());
        let mut index_2;
        loop {
            index_2 = rand::thread_rng().gen_range(0..tsp_solution.solution.len());
            if index_1 != index_2 {
                break;
            }
        }
        println!(
            "[mutate_exchange] index_1: {}, index_2: {}",
            index_1, index_2
        );
        if index_1 > index_2 {
            let tmp = index_1;
            index_1 = index_2;
            index_2 = tmp;
        }
        println!(
            "[mutate_exchange] Making the smallest index be index_1.\nindex_1: {}, index_2: {}",
            index_1, index_2
        );
        let city_2 = tsp_solution.solution.remove(index_2);
        tsp_solution.solution.insert(index_1, city_2);
        let city_1 = tsp_solution.solution.remove(index_1 + 1);
        tsp_solution.solution.insert(index_2, city_1);

        print!("[mutate_exchange] Done with mutation. {:#?}", tsp_solution);
    }
}

mod tests {
    use super::*;

    #[test]
    fn test_mutate_exchange() {
        let ea_computation: EAComputation = EAComputation::init_ea_computation(1, 1);
        let mut sol: TSPSolution = TSPSolution {
            solution: vec![1, 2, 3],
            fitness: 0,
        };
        // sol.calc_fitness();
        // assert_eq!(sol.fitness, 62);
        let original_solution = sol.clone();
        ea_computation.mutate_exchange(&mut sol);
        let mut amount_of_elements_in_the_same_position = 0;
        let mut amount_of_elements_in_a_different_position = 0;
        for i in 0..3 {
            if original_solution.solution.get(i).unwrap() == sol.solution.get(i).unwrap() {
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
}
