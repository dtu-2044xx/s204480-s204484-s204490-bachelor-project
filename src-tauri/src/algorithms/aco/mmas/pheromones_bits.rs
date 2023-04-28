use bit_vec::BitVec;

use crate::algorithms::aco::Pheromones;

#[derive(Debug, PartialEq, Clone)]
pub struct Edge {
    index: usize,
    bit: bool,
    pheromone: f64,
}

#[derive(Debug, PartialEq, Clone)]
pub struct PheromonesBits {
    pheromones: Vec<Edge>,
    evaporation: f64,
    bitstr_size: f64,
}

impl PheromonesBits {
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
            if solution.get(e.index) == Some(e.bit) {
                e.pheromone = f64::min(
                    (1. - self.evaporation) * e.pheromone + self.evaporation,
                    1. - (1. / self.bitstr_size),
                );
            } else {
                e.pheromone = f64::max((1. - self.evaporation) * e.pheromone, 1. / self.bitstr_size)
            }
        }
    }

    fn lookup(&self, index: usize, bit: usize) -> f64 {
        let bit_int: usize;
        match bit {
            1 => bit_int = 1,
            0 => bit_int = 0,
            _ => panic!("A non-boolean value was given to be looked up."),
        }
        self.pheromones
            .get(index * 2 + bit_int)
            .unwrap()
            .pheromone
            .clone()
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
        assert_eq!(pheromones.bitstr_size, 8 as f64);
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
