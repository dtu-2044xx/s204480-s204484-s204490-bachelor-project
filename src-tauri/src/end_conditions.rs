use bit_vec::BitVec;

#[derive(Debug)]
pub struct EndConditions {
    pub end_conditions: BitVec,
    pub generation_limit: usize,
    pub time_limit: usize,
    pub desired_fitness: usize,
    pub min_or_max: bool,
}

impl EndConditions {
    /// Used for initializing end conditions for algorithm.
    /// Takes five arguments:
    /// A BitVec, where each bit tells whether or not to use associated end condition.
    /// 0: Generation limit, 1: Time limit, 2: No changes, 3: Desired fitness.
    /// Four remaining arguments are an integer, a time stamp and another integer, specifying the generation limit, time limit, desired fitness and whether a high or low fitness is best, respectively.
    /// True means a low fitness is better, and false means a high fitness is better.
    pub fn init_end_conditions(
        end_conditions: BitVec,
        generation_limit: usize,
        time_limit: usize,
        desired_fitness: usize,
        min_or_max: bool,
    ) -> Self {
        Self {
            end_conditions,
            generation_limit,
            time_limit,
            desired_fitness,
            min_or_max,
        }
    }
    pub fn reached_generation_limit(&self, generation_count: usize) -> bool {
        self.end_conditions[0] && generation_count >= self.generation_limit
    }
    pub fn reached_time_limit(&self) -> bool {
        false //self.end_conditions[1] &&
    }
    pub fn reached_no_changes(&self) -> bool {
        false //self.end_conditions[2] &&
    }
    pub fn reached_desired_fitness(&self, best_current_fitness: usize) -> bool {
        self.end_conditions[3]
            && (self.desired_fitness == best_current_fitness
                || (self.min_or_max ^ (best_current_fitness > self.desired_fitness)))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_reached_generation_limit_and_reached_desired_fitness() {
        let mut bit_vec: BitVec = BitVec::from_elem(4, false);
        bit_vec.set(0, true);
        bit_vec.set(3, true);
        let end_conditions = EndConditions::init_end_conditions(bit_vec, 1000, 0, 5000, true);
        // Checks if generation limit works
        assert_eq!(end_conditions.reached_generation_limit(999), false);
        assert_eq!(end_conditions.reached_generation_limit(1000), true);
        assert_eq!(end_conditions.reached_generation_limit(1001), true);
        // Checks if desired fitness works when low fitness is best
        assert_eq!(end_conditions.reached_desired_fitness(5001), false);
        assert_eq!(end_conditions.reached_desired_fitness(5000), true);
        assert_eq!(end_conditions.reached_desired_fitness(4999), true);

        let mut bit_vec_2: BitVec = BitVec::from_elem(4, false);
        bit_vec_2.set(3, true);
        let end_conditions_2 = EndConditions::init_end_conditions(bit_vec_2, 0, 0, 5000, false);
        // Checks if desired fitness works when low fitness is best
        assert_eq!(end_conditions_2.reached_desired_fitness(5001), true);
        assert_eq!(end_conditions_2.reached_desired_fitness(5000), true);
        assert_eq!(end_conditions_2.reached_desired_fitness(4999), false);
    }
}
