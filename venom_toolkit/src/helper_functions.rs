// File written by everyone
//! Contains some helper functions used to reduce redundant code
use crate::{
    algorithms::sa::computation_sa_bits::CoolingSchedule,
    enumerators::{CrossOverFunction, FitnessFunction, MutateFunction},
};
use rand::Rng;
use std::{
    fs::File,
    io::{self, BufRead},
    path::Path,
};

// Written by Peter (s204484)
/// Returns the index of the first element in the second argument.
/// Takes two arguments: A usize for the integer to search for and a vector with usizes
/// Delete this and use iter().position instead?
pub fn index_of(elem: f64, vec: &Vec<f64>) -> usize {
    for (i, e) in vec.iter().enumerate() {
        if *e == elem {
            return i;
        }
    }
    vec.len()
}

// Written by Peter (s204484)
/// Used for generating an amount of unique random numbers from zero to max (max not included).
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

// Written by Peter (s204484)
/// Given a string the corresponding fitness function enumrator value is returned
pub fn string_to_fitness_enum(string: String) -> FitnessFunction {
    match string.as_str() {
        "OneMax" => FitnessFunction::OneMax,
        "LeadingOnes" => FitnessFunction::LeadingOnes,
        _ => panic!("Unknown fitness function"),
    }
}

// Written by Peter (s204484)
/// Given a string the corresponding mutation function enumrator value is returned
pub fn string_to_mutate_enum(string: String) -> MutateFunction {
    match string.as_str() {
        "EqualDistFlip" => MutateFunction::EqualDistFlip,
        "EqualDistFlipImproved" => MutateFunction::EqualDistFlipImproved,
        "exchange" => MutateFunction::Exchange,
        "jump" => MutateFunction::Jump,
        "2-opt" => MutateFunction::TwoOpt,
        "Deterministic Local Search" => MutateFunction::DeterministicLocalSearch,
        "RLS" => MutateFunction::RLS,
        "none" => MutateFunction::None,
        _ => panic!("Unknown mutation method"),
    }
}

// Written by Peter (s204484)
/// Given a string the corresponding cooling schedule enumrator value is returned
pub fn string_to_cooling_enum(string: String) -> CoolingSchedule {
    match string.as_str() {
        "linear" => CoolingSchedule::Linear,
        "exponential" => CoolingSchedule::Exponential,
        _ => panic!("Unknown cooling schedule"),
    }
}

// Written by Peter (s204484)
/// Given a string the crossover fitness function enumrator value is returned
pub fn string_to_crossover_enum(string: String) -> CrossOverFunction {
    match string.as_str() {
        "order" => CrossOverFunction::Order,
        "onepoint" => CrossOverFunction::OnePoint,
        "none" => CrossOverFunction::None,
        _ => panic!("Unknown crossover method"),
    }
}

// Written by Peter (s204484)
/// Calculates the absolute and percentage difference
/// Returns a tuple: (absolute_difference, percentage_difference)
pub fn calculate_differences(fitness: f64, optimal_fitness: f64, minimize: bool) -> (f64, f64) {
    let absolute_difference: f64;
    let percentage_difference: f64;
    if optimal_fitness != 0. {
        if minimize {
            absolute_difference = fitness - optimal_fitness;
            // The percentage difference calculation includes a multiplication with `10000.` so that the divsion with `100` gives a float with two numbers after the decimal point.
            // This is done because `.round()` goes to the nearest whole number
            percentage_difference = (absolute_difference * 10000. / fitness).round() / 100.;
        } else {
            absolute_difference = optimal_fitness - fitness;
            percentage_difference = (absolute_difference * 10000. / optimal_fitness).round() / 100.;
        }
    } else {
        absolute_difference = 0.;
        percentage_difference = 0.;
    }
    (absolute_difference, percentage_difference)
}

// Writen by Mathias (s204480)
/// The output is wrapped in a Result to allow matching on errors
/// Returns an Iterator to the Reader of the lines of the file.
pub fn read_lines<P>(filename: P) -> io::Result<io::Lines<io::BufReader<File>>>
where
    P: AsRef<Path>,
{
    let file = File::open(filename)?;
    Ok(io::BufReader::new(file).lines())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_index_of() {
        let v = vec![21., 4., 1., 24.];
        assert_eq!(index_of(21., &v), 0);
        assert_eq!(index_of(4., &v), 1);
        assert_eq!(index_of(1., &v), 2);
        assert_eq!(index_of(24., &v), 3);
    }

    #[test]
    fn test_generate_numbers() {
        let numbers_1: Vec<usize> = generate_numbers(3, 10);
        assert!(numbers_1[0] < numbers_1[1] && numbers_1[1] < numbers_1[2]);

        let numbers_2: Vec<usize> = generate_numbers(3, 3);
        assert_eq!(numbers_2[0], 0);
        assert_eq!(numbers_2[1], 1);
        assert_eq!(numbers_2[2], 2);
    }

    #[test]
    fn test_calculate_differences() {
        let t = calculate_differences(115., 27., true);
        assert_eq!(t, (88., 76.52));
        let t = calculate_differences(25., 70., false);
        assert_eq!(t, (45.0, 64.29));
    }
}
