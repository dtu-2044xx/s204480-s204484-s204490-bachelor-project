use rand::Rng;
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
