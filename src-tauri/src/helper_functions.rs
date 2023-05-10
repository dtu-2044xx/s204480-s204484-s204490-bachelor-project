use rand::Rng;

use crate::{
    algorithms::sa::computation_sa_bits::CoolingSchedule,
    enumerators::{CrossOverFunction, FitnessFunction, MutateFunction},
};

pub struct HelperFunctions {}

impl HelperFunctions {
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

    pub fn string_to_fitness_enum(string: String) -> FitnessFunction {
        match string.as_str() {
            "OneMax" => {
                return FitnessFunction::OneMax;
            }
            "LeadingOnes" => {
                return FitnessFunction::LeadingOnes;
            }
            _ => {
                return FitnessFunction::OneMax;
            }
        }
    }
    pub fn string_to_mutate_enum(string: String) -> MutateFunction {
        match string.as_str() {
            "EqualDistFlip" => return MutateFunction::EqualDistFlip,
            "EqualDistFlipImproved" => return MutateFunction::EqualDistFlipImproved,
            "exchange" => return MutateFunction::Exchange,
            "jump" => return MutateFunction::Jump,
            "2-opt-normal" => return MutateFunction::TwoOptNormal,
            "2-opt-cheats" => return MutateFunction::TwoOptCheats,
            "RLS" => return MutateFunction::RLS,
            "none" => return MutateFunction::None,
            _ => return MutateFunction::None,
        }
    }
    pub fn string_to_cooling_enum(string: String) -> CoolingSchedule {
        match string.as_str() {
            "linear" => return CoolingSchedule::Linear,
            "exponential" => return CoolingSchedule::Exponential,
            _ => return CoolingSchedule::Linear,
        }
    }
    pub fn string_to_crossover_enum(string: String) -> CrossOverFunction {
        match string.as_str() {
            "order" => return CrossOverFunction::Order,
            "onepoint" => return CrossOverFunction::OnePoint,
            "none" => return CrossOverFunction::None,
            _ => return CrossOverFunction::None,
        }
    }
    /// Calculates the absolute and percentage difference
    /// Returns a tuple: (absolute_difference, percentage_difference)
    pub fn calculate_differences(
        fitness: usize,
        optimal_fitness: usize,
        minimize: bool,
    ) -> (usize, f64) {
        let absolute_difference: usize;
        let percentage_difference: f64;
        if optimal_fitness != 0 {
            if minimize {
                absolute_difference = fitness - optimal_fitness;
                percentage_difference =
                    (absolute_difference as f64 * 10000. / fitness as f64).round() / 100.;
            } else {
                absolute_difference = optimal_fitness - fitness;
                percentage_difference =
                    (absolute_difference as f64 * 10000. / optimal_fitness as f64).round() / 100.;
            }
        } else {
            absolute_difference = 0;
            percentage_difference = 0.;
        }
        (absolute_difference, percentage_difference)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn test_generate_numbers() {
        let numbers_1: Vec<usize> = HelperFunctions::generate_numbers(3, 10);
        assert!(numbers_1[0] < numbers_1[1] && numbers_1[1] < numbers_1[2]);

        let numbers_2: Vec<usize> = HelperFunctions::generate_numbers(3, 3);
        assert_eq!(numbers_2[0], 0);
        assert_eq!(numbers_2[1], 1);
        assert_eq!(numbers_2[2], 2);
    }
}
