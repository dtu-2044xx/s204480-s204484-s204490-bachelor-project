// File written by Gustav (s204490)
use crate::algorithms::aco::Pheromones;
use serde::{Deserialize, Serialize};

/// The pheromone table object
#[derive(Debug, PartialEq, Clone, Serialize, Deserialize)]
pub struct PheromonesPerm {
    /// Pheromone values in a 2d vector format
    values: Vec<Vec<f64>>,
    /// The evaporation factor
    evaporation: f64,
    /// Maximum pheromone value
    max_phero: f64,
    /// Minimum pheromone value
    min_phero: f64,
    /// Size of pheromone table, i.e. its dimension
    size: usize,
}

impl PheromonesPerm {
    /// Creates a new `PheromonesBits` object
    /// # Arguments
    /// * `size` - the size of the pheromone table
    /// * `evaporation` - the evaporation factor
    /// * `max_phero` - the maximum pheromone value allowed
    /// * `min_phero` - the minimum pheromone value allowed
    pub fn new(size: usize, evaporation: f64, max_phero: f64, min_phero: f64) -> Self {
        let mut values: Vec<Vec<f64>> = Vec::new();
        for i in 0..size {
            values.push(Vec::new());
            for _ in 0..size {
                values[i].push(1. / (size as f64));
            }
        }
        Self {
            values,
            evaporation,
            max_phero: if max_phero == 0. {
                1. - 1. / (size as f64)
            } else {
                max_phero
            },
            min_phero: if min_phero == 0. {
                1. / (size.pow(2) as f64)
            } else {
                min_phero
            },
            size,
        }
    }
}

impl Pheromones<Vec<f64>> for PheromonesPerm {
    fn update(&mut self, solution: Vec<f64>) {
        // Find edges that are part of given solution. The f64 tuple includes the edge's source and destination nodes
        let mut sol_edges: Vec<(f64, f64)> = Vec::with_capacity(self.size);
        for i in 0..self.size {
            sol_edges.push((solution[i], solution[(i + 1) % self.size]));
        }

        // Go through all edges and update accordingly
        for src in 0..self.size {
            for dest in 0..self.size {
                let mut iter = sol_edges.clone().into_iter();
                match iter
                    .find(|&e| e == (src as f64, dest as f64) || e == (dest as f64, src as f64)) // The edge (1,2) is the same as (2,1) since the graph is undirected, therefore both options has to be checked
                {
                    // Edge is in solution
                    Some(_) => {
                        self.values[src][dest] = self.max_phero.min(
                            (1. - self.evaporation) * self.values[src][dest] + self.evaporation,
                        );
                    }
                    // Edge is not in solution
                    None => {
                        self.values[src][dest] = self
                            .min_phero
                            .max((1. - self.evaporation) * self.values[src][dest]);
                    }
                }
            }
        }
    }

    /// Given two node indices the pheromone value of the edge between them is returned
    fn lookup(&self, src: usize, dest: usize) -> f64 {
        self.values[src][dest]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new() {
        let pheromones: PheromonesPerm = PheromonesPerm::new(4, 0.5, 0., 0.);
        assert_eq!(
            pheromones.values,
            vec![
                vec![0.25, 0.25, 0.25, 0.25],
                vec![0.25, 0.25, 0.25, 0.25],
                vec![0.25, 0.25, 0.25, 0.25],
                vec![0.25, 0.25, 0.25, 0.25]
            ]
        );
        assert_eq!(pheromones.evaporation, 0.5);
        assert_eq!(pheromones.size, 4);
        assert_eq!(pheromones.max_phero, 0.75);
        assert_eq!(pheromones.min_phero, 0.0625);
    }

    #[test]
    fn test_update() {
        let mut pheromones: PheromonesPerm = PheromonesPerm::new(4, 0.5, 0., 0.);
        // println!("{:#?}", pheromones.values);
        pheromones.update(vec![0., 1., 3., 2.]);
        // println!("{:#?}", pheromones.values);
        assert_eq!(
            pheromones.values,
            vec![
                vec![0.125, 0.625, 0.625, 0.125],
                vec![0.625, 0.125, 0.125, 0.625],
                vec![0.625, 0.125, 0.125, 0.625],
                vec![0.125, 0.625, 0.625, 0.125],
            ]
        )
    }

    #[test]
    fn test_lookup() {
        let pheromones: PheromonesPerm = PheromonesPerm::new(4, 0.5, 0., 0.);
        assert_eq!(pheromones.lookup(0, 1), 0.25);
    }
}
