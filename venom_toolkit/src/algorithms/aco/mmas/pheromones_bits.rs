// File written by Gustav (s204490)
use crate::algorithms::aco::Pheromones;
use bit_vec::BitVec;

/// Represents an edge in the construction graph
#[derive(Debug, PartialEq, Clone)]
pub struct Edge {
    /// The bit index this edge represents
    index: usize,
    /// The bit value this edge represents
    bit: bool,
    /// The edge's pheromone value
    pheromone: f64,
}

/// The pheromone table object
#[derive(Debug, PartialEq, Clone)]
pub struct PheromonesBits {
    /// Vector of `Edge` objects, which has the pheromone values
    pheromones: Vec<Edge>,
    /// The evaporation factor
    evaporation: f64,
    /// The size of the bitstring
    bitstr_size: f64,
}

impl PheromonesBits {
    /// Creates a new `PheromonesBits` object
    /// # Arguments
    /// * `bitstr_size` - the size of the bitstring
    /// * `evaporation` - the evaporation factor
    pub fn new(bitstr_size: usize, evaporation: f64) -> Self {
        let mut pheromones: Vec<Edge> = Vec::with_capacity(bitstr_size * 2);
        for i in 0..bitstr_size {
            pheromones.push(Edge {
                index: i,
                bit: false,
                pheromone: 0.5,
            });
            pheromones.push(Edge {
                index: i,
                bit: true,
                pheromone: 0.5,
            });
        }
        Self {
            pheromones,
            evaporation,
            bitstr_size: bitstr_size as f64,
        }
    }
}

impl Pheromones<BitVec> for PheromonesBits {
    fn update(&mut self, solution: BitVec) {
        for e in &mut self.pheromones {
            // Go through every edge
            if solution.get(e.index) == Some(e.bit) {
                // If the edge is in the solution:
                e.pheromone = f64::min(
                    (1. - self.evaporation) * e.pheromone + self.evaporation,
                    1. - (1. / self.bitstr_size),
                );
            } else {
                // If the edge is not in the solution:
                e.pheromone = f64::max((1. - self.evaporation) * e.pheromone, 1. / self.bitstr_size)
            }
        }
    }

    /// Given a bit index and a bit value, the corresponding edge's pheromone value is returned
    fn lookup(&self, index: usize, bit: usize) -> f64 {
        self.pheromones.get(index * 2 + bit).unwrap().pheromone
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new() {
        let pheromones: PheromonesBits = PheromonesBits::new(8, 0.5);
        assert_eq!(pheromones.evaporation, 0.5);
        assert_eq!(pheromones.pheromones.len(), 16);
        assert_eq!(pheromones.bitstr_size, 8_f64);
        let mut b: bool = false;
        for e in pheromones.pheromones {
            assert_eq!(e.pheromone, 0.5);
            assert_eq!(e.bit, b);
            b = !b;
        }
    }

    #[test]
    fn test_lookup() {
        let pheromones: PheromonesBits = PheromonesBits::new(2, 0.5);
        assert_eq!(pheromones.lookup(0, false as usize), 0.5);
        assert_eq!(pheromones.lookup(0, true as usize), 0.5);
        assert_eq!(pheromones.lookup(1, false as usize), 0.5);
        assert_eq!(pheromones.lookup(1, true as usize), 0.5);
    }

    #[test]
    fn test_update() {
        let mut pheromones: PheromonesBits = PheromonesBits::new(4, 0.5);
        pheromones.update(BitVec::from_bytes(&[0b11010000]));
        assert_eq!(pheromones.lookup(0, false as usize), 0.25);
        assert_eq!(pheromones.lookup(0, true as usize), 0.75);
        assert_eq!(pheromones.lookup(1, false as usize), 0.25);
        assert_eq!(pheromones.lookup(1, true as usize), 0.75);
        assert_eq!(pheromones.lookup(2, false as usize), 0.75);
        assert_eq!(pheromones.lookup(2, true as usize), 0.25);
        assert_eq!(pheromones.lookup(3, false as usize), 0.25);
        assert_eq!(pheromones.lookup(3, true as usize), 0.75);
    }
}
