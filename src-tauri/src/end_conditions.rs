use std::time::{Duration, Instant};

use bit_vec::BitVec;

#[derive(Debug)]
pub struct EndConditions {
    pub end_conditions: BitVec,
    pub generation_limit: usize,
    pub time_limit: Duration,
    pub desired_fitness: usize,
    pub amount_without_changes: usize,
    pub min_or_max: bool,
    pub time_of_initialization: Instant,
}

impl EndConditions {
    /// Used for initializing end conditions for algorithm.
    /// Takes six arguments:
    /// A BitVec, where each bit tells whether or not to use associated end condition.
    /// 0: Generation limit, 1: Time limit, 2: Desired fitness, 3: No changes.
    /// Five remaining arguments are four integers and a boolean, specifying the generation limit, time limit, desired fitness, allowed amount of generations without improvements and whether a high or low fitness is best, respectively.
    /// The integer for the time limit is a duration in seconds.
    /// True means a low fitness is better, and false means a high fitness is better.
    pub fn init_end_conditions(
        end_conditions: BitVec,
        generation_limit: usize,
        time_limit: usize,
        desired_fitness: usize,
        amount_without_changes: usize,
        min_or_max: bool,
    ) -> Self {
        Self {
            end_conditions,
            generation_limit,
            time_limit: Duration::from_secs(time_limit as u64),
            desired_fitness,
            amount_without_changes,
            min_or_max,
            time_of_initialization: Instant::now(),
        }
    }
    /// Takes one argument: The fitness of the best solution so far.
    /// Return true if an end condition has been reached, and false otherwise
    pub fn end_condition_reached(
        &self,
        generation_count: usize,
        best_current_fitness: usize,
        last_generation_change: usize,
    ) -> bool {
        self.reached_generation_limit(generation_count)
            || self.reached_time_limit()
            || self.reached_no_changes(last_generation_change, generation_count)
            || self.reached_desired_fitness(best_current_fitness)
    }

    /// Returns whether or not the generation limit has been reached.
    /// Always returns false if option not enabled.
    /// Takes one argument: The current generation count.
    pub fn reached_generation_limit(&self, generation_count: usize) -> bool {
        self.end_conditions[0] && generation_count >= self.generation_limit
    }
    pub fn reached_time_limit(&self) -> bool {
        self.end_conditions[1] && self.time_of_initialization.elapsed() >= self.time_limit
    }
    /// Returns whether or not the desired fitness has been reached.
    /// Always returns false if option not enabled.
    /// Takes one argument: The fitness of the currently best individual.
    pub fn reached_desired_fitness(&self, best_current_fitness: usize) -> bool {
        self.end_conditions[2]
            && (self.desired_fitness == best_current_fitness
                || (self.min_or_max ^ (best_current_fitness > self.desired_fitness)))
    }
    /// Returns whether or not there have been x generations without any improvement to the fitness.
    /// Always returns false if option not enabled.
    /// Takes two argument: The generation number of the last generation making a change, and the current generation.
    pub fn reached_no_changes(
        &self,
        last_generation_change: usize,
        generation_count: usize,
    ) -> bool {
        self.end_conditions[3]
            && (generation_count - last_generation_change >= self.amount_without_changes)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_reached_generation_limit_and_reached_desired_fitness_and_reached_no_changes() {
        // Setup for next tests
        let mut bit_vec: BitVec = BitVec::from_elem(4, false);
        bit_vec.set(0, true);
        bit_vec.set(2, true);
        bit_vec.set(3, true);
        let end_conditions = EndConditions::init_end_conditions(bit_vec, 1000, 0, 5000, 100, true);
        // Checks if generation limit works
        assert_eq!(end_conditions.reached_generation_limit(999), false);
        assert_eq!(end_conditions.reached_generation_limit(1000), true);
        assert_eq!(end_conditions.reached_generation_limit(1001), true);
        // Checks if desired fitness works when low fitness is best
        assert_eq!(end_conditions.reached_desired_fitness(5001), false);
        assert_eq!(end_conditions.reached_desired_fitness(5000), true);
        assert_eq!(end_conditions.reached_desired_fitness(4999), true);
        // Checks if no changes works
        assert_eq!(end_conditions.reached_no_changes(500, 500), false);
        assert_eq!(end_conditions.reached_no_changes(500, 501), false);
        assert_eq!(end_conditions.reached_no_changes(500, 599), false);
        assert_eq!(end_conditions.reached_no_changes(500, 600), true);
        assert_eq!(end_conditions.reached_no_changes(500, 601), true);
        assert_eq!(end_conditions.reached_no_changes(500, 1000), true);
        // Setup for next test
        let mut bit_vec_2: BitVec = BitVec::from_elem(4, false);
        bit_vec_2.set(2, true);
        let end_conditions_2 = EndConditions::init_end_conditions(bit_vec_2, 0, 0, 5000, 0, false);
        // Checks if desired fitness works when low fitness is best
        assert_eq!(end_conditions_2.reached_desired_fitness(5001), true);
        assert_eq!(end_conditions_2.reached_desired_fitness(5000), true);
        assert_eq!(end_conditions_2.reached_desired_fitness(4999), false);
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

        let mut generation_count = 1;
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 10000, generation_count),
            false
        );
        generation_count = 999;
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 5001, generation_count),
            false
        );
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 5000, generation_count),
            true
        );
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 4999, generation_count),
            true
        );
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 5001, 800),
            false
        );
        generation_count += 1;
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 5001, generation_count),
            true
        );
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 5000, generation_count),
            true
        );
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 4999, generation_count),
            true
        );
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 5001, 800),
            true
        );
        generation_count += 1;
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 5001, generation_count),
            true
        );
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 5000, generation_count),
            true
        );
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 4999, generation_count),
            true
        );
        assert_eq!(
            end_conditions.end_condition_reached(generation_count, 5001, 800),
            true
        );
    }
}
