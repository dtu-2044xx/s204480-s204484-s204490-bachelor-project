use rand::Rng;
#[derive(Clone, Debug)]
pub struct City {
    x: f32,
    y: f32,
}
#[derive(Debug)]
pub struct TSPSolution {
    solution: Vec<City>,
    fitness: u32,
}

impl TSPSolution {
    /// Takes in a list of cities, and returns a permutation solution with a random order of cities.
    pub fn new_permutation(mut cities: Vec<City>) -> Self {
        let mut solution: Vec<City> = vec![];
        while cities.len() != 0 {
            let index: usize = rand::thread_rng().gen_range(0..cities.len());
            solution.append(&mut vec![cities.remove(index)]);
        }
        Self {
            solution,
            fitness: 0,
        }
    }

    /// Calculates the caller's fitness value, based on its current solution variable.
    pub fn calc_fitness(&mut self) {
        self.fitness = 0;
        for index in 0..self.solution.len() - 1 {
            self.fitness += (f32::powi(
                self.solution.get(index).unwrap().x - self.solution.get(index + 1).unwrap().x,
                2,
            ) + f32::powi(
                self.solution.get(index).unwrap().y - self.solution.get(index + 1).unwrap().y,
                2,
            )) as u32;
        }
        self.fitness += (f32::powi(
            self.solution.first().unwrap().x - self.solution.last().unwrap().x,
            2,
        ) + f32::powi(
            self.solution.first().unwrap().y - self.solution.last().unwrap().y,
            2,
        )) as u32;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new_permutation() {
        let cities: Vec<City> = vec![
            City { x: 2.0, y: 2.0 },
            City { x: 3.0, y: 6.0 },
            City { x: 4.0, y: 8.0 },
        ];
        let sol: TSPSolution = TSPSolution::new_permutation(cities);
        assert_eq!(sol.solution.len(), 3);
    }

    #[test]
    fn test_calc_fitness() {
        let mut sol: TSPSolution = TSPSolution {
            solution: vec![
                City { x: 3.0, y: 6.0 },
                City { x: 2.0, y: 2.0 },
                City { x: 4.0, y: 8.0 },
            ],
            fitness: 0,
        };
        sol.calc_fitness();
        assert_eq!(sol.fitness, 62);
    }
}
