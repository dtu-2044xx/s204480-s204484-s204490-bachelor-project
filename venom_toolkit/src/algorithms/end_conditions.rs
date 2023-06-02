// File written by Peter (s204484)
use bit_vec::BitVec;
use std::time::{Duration, Instant};

/// Represents a collection of a run's end conditions
#[derive(Debug, PartialEq, Clone)]
pub struct EndConditions {
    /// A bitstring that indicates which end conditions should be used
    end_conditions: BitVec,
    /// A generation limit enabled by the first bit
    generation_limit: usize,
    /// A time limit enabled by the second bit
    time_limit: Duration,
    /// A measurement value limit enabled by the third bit
    measurement_limit: f64,
    /// A limit of how many generation can be made without any changes in measurement value. Enabled by the fourth
    amount_without_changes: usize,
    /// Indicates if the measurement value should be minimized, otherwise it should be maximized
    minimize: bool,
    /// A timestamp for when the object was created, it is used by the time limit check
    time_of_initialization: Instant,
}

impl EndConditions {
    /// Used for initializing end conditions for algorithm.
    /// # Arguments
    /// * `end_conditions` - A BitVec, where each bit tells whether or not to use associated end condition. 0: Generation limit, 1: Time limit, 2: Desired measurement value, 3: No changes.
    /// * `generation_limit` - how many generations the run can make
    /// * `time_limit` - how long the run can execute for. Given in seconds
    /// * `measurement_limit` - what measurement value the run needs to stop at
    /// * `amount_without_changes` - how many generations that can be made without any change in measurement value
    /// * `minimize` - `true` if the measurement value should be minimized, otherwise `false` if it should be maximized
    pub fn new(
        end_conditions: BitVec,
        generation_limit: usize,
        time_limit: usize,
        measurement_limit: f64,
        amount_without_changes: usize,
        minimize: bool,
    ) -> Self {
        Self {
            end_conditions,
            generation_limit,
            time_limit: Duration::from_secs(time_limit as u64),
            measurement_limit,
            amount_without_changes,
            minimize,
            time_of_initialization: Instant::now(),
        }
    }

    /// Returns `true` if any of the enabled end conditions has been reached, otherwise `false`
    /// # Arguments
    /// * `current_generation` - the run's current generation number
    /// * `best_current_measurement` - the current best measurement value of the run
    /// * `last_measurement_change` - which generation the last change in `best_current_measurement` occured
    pub fn end_condition_reached(
        &self,
        current_generation: usize,
        best_current_measurement: f64,
        last_measurement_change: usize,
    ) -> bool {
        self.reached_generation_limit(current_generation)
            || self.reached_time_limit()
            || self.reached_no_changes(last_measurement_change, current_generation)
            || self.reached_desired_fitness(best_current_measurement)
    }

    /// Returns whether or not the generation limit has been reached.
    /// Always returns `false` if option not enabled.
    /// # Arguments
    /// * `current_generation` - the run's current generation number
    pub fn reached_generation_limit(&self, current_generation: usize) -> bool {
        self.end_conditions[0] && current_generation >= self.generation_limit
    }

    /// Returns whether or not the time limit has been reached.
    /// Always returns `false` if option not enabled.
    pub fn reached_time_limit(&self) -> bool {
        self.end_conditions[1] && self.time_of_initialization.elapsed() >= self.time_limit
    }

    /// Returns whether or not the measurement limit has been reached.
    /// Always returns false if option not enabled.
    /// # Arguments
    /// * `best_current_measurement` - the current best measurement value of the run
    pub fn reached_desired_fitness(&self, best_current_measurement: f64) -> bool {
        self.end_conditions[2]
            && (self.measurement_limit == best_current_measurement
                || (self.minimize ^ (best_current_measurement > self.measurement_limit)))
    }

    /// Returns whether or not there have been x generations without any improvement to the measurement value.
    /// Always returns false if option not enabled.
    /// # Arguments
    /// * `last_measurement_change` - which generation the last change in `best_current_measurement` occured
    /// * `current_generation` - the run's current generation number
    pub fn reached_no_changes(
        &self,
        last_measurement_change: usize,
        current_generation: usize,
    ) -> bool {
        self.end_conditions[3]
            && (current_generation - last_measurement_change >= self.amount_without_changes)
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
        let end_conditions = EndConditions::new(bit_vec, 1000, 0, 5000., 100, true);
        // Checks if generation limit works
        assert!(!end_conditions.reached_generation_limit(999));
        assert!(end_conditions.reached_generation_limit(1000));
        assert!(end_conditions.reached_generation_limit(1001));
        // Checks if desired fitness works when low fitness is best
        assert!(!end_conditions.reached_desired_fitness(5001.));
        assert!(end_conditions.reached_desired_fitness(5000.));
        assert!(end_conditions.reached_desired_fitness(4999.));
        // Checks if no changes works
        assert!(!end_conditions.reached_no_changes(500, 500));
        assert!(!end_conditions.reached_no_changes(500, 501));
        assert!(!end_conditions.reached_no_changes(500, 599));
        assert!(end_conditions.reached_no_changes(500, 600));
        assert!(end_conditions.reached_no_changes(500, 601));
        assert!(end_conditions.reached_no_changes(500, 1000));
        // Setup for next test
        let mut bit_vec_2: BitVec = BitVec::from_elem(4, false);
        bit_vec_2.set(2, true);
        let end_conditions_2 = EndConditions::new(bit_vec_2, 0, 0, 5000., 0, false);
        // Checks if desired fitness works when low fitness is best
        assert!(end_conditions_2.reached_desired_fitness(5001.));
        assert!(end_conditions_2.reached_desired_fitness(5000.));
        assert!(!end_conditions_2.reached_desired_fitness(4999.));
    }

    #[test]
    fn test_end_condition_reached() {
        let mut bit_vec: BitVec = BitVec::from_elem(4, false);
        bit_vec.set(0, true);
        bit_vec.set(2, true);
        bit_vec.set(3, true);
        let min_or_max = true;
        let end_conditions: EndConditions =
            EndConditions::new(bit_vec, 1000, 0, 5000., 200, min_or_max);

        let mut generation_count = 1;
        assert!(!end_conditions.end_condition_reached(generation_count, 10000., generation_count));
        generation_count = 999;
        assert!(!end_conditions.end_condition_reached(generation_count, 5001., generation_count));
        assert!(end_conditions.end_condition_reached(generation_count, 5000., generation_count));
        assert!(end_conditions.end_condition_reached(generation_count, 4999., generation_count));
        assert!(!end_conditions.end_condition_reached(generation_count, 5001., 800));
        generation_count += 1;
        assert!(end_conditions.end_condition_reached(generation_count, 5001., generation_count));
        assert!(end_conditions.end_condition_reached(generation_count, 5000., generation_count));
        assert!(end_conditions.end_condition_reached(generation_count, 4999., generation_count));
        assert!(end_conditions.end_condition_reached(generation_count, 5001., 800));
        generation_count += 1;
        assert!(end_conditions.end_condition_reached(generation_count, 5001., generation_count));
        assert!(end_conditions.end_condition_reached(generation_count, 5000., generation_count));
        assert!(end_conditions.end_condition_reached(generation_count, 4999., generation_count));
        assert!(end_conditions.end_condition_reached(generation_count, 5001., 800));
    }
}
