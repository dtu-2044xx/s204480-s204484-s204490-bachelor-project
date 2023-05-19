use regex::Regex;
use serde::{Deserialize, Serialize};
use std::{
    fs::File,
    io::{self, BufRead},
    path::Path,
};

use crate::{
    enumerators::MutateFunction,
    searchspace::{graph::Node, perm_solution::PermSolution, Solution},
};

use super::{Instance, ProblemInstances};

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub struct TSPInstance {
    nodes: Vec<Node>,
    distance_matrix: Vec<usize>,
    matrix_dim: usize,
    optimal_solution: Vec<f64>,
    optimal_fitness: usize,
}

impl TSPInstance {
    pub fn mock() -> TSPInstance {
        Self {
            nodes: vec![],
            distance_matrix: vec![],
            matrix_dim: 0,
            optimal_solution: vec![],
            optimal_fitness: 0,
        }
    }

    fn calculate_distance_matrix(&mut self) {
        self.matrix_dim = self.nodes.len();
        for p1 in &self.nodes {
            for p2 in &self.nodes {
                self.distance_matrix.push(
                    (((p2.x - p1.x).powi(2) + (p2.y - p1.y).powi(2)).sqrt() + 0.5) // adding 0.5 and then rounding down to round to nearest int
                        .floor() as usize,
                );
            }
        }
    }

    pub fn get_nodes(&self) -> Vec<Node> {
        self.nodes.clone()
    }

    pub fn get_matrix_dim(&self) -> usize {
        self.matrix_dim
    }

    pub fn get_distance(&self, row: f64, col: f64) -> usize {
        let row: usize = row as usize;
        let col: usize = col as usize;
        if row >= self.matrix_dim {
            panic!("Row out of bounds (row: {})", row)
        };
        if col >= self.matrix_dim {
            panic!("Column out of bounds (column: {})", col)
        };

        match self.distance_matrix.get(self.matrix_dim * row + col) {
            Some(&distance) => distance,
            None => panic!("You somehow managed to get out of bounds. Impressive!"),
        }
    }

    fn _print_distance_matrix(&self) {
        for row in 0..self.matrix_dim {
            for col in 0..self.matrix_dim {
                print!("{:<5}", self.get_distance(row as f64, col as f64));
            }
            println!();
        }
    }

    fn _print_nodes(&self) {
        for node in &self.nodes {
            println!("Index: {}, x: {}, y: {}", node.index, node.x, node.y);
        }
    }

    pub fn get_optimal_fitness(&self) -> usize {
        self.optimal_fitness
    }
}

impl Instance<TSPInstance> for TSPInstance {
    fn parse(filename: &str) -> TSPInstance {
        let mut tsp: TSPInstance = TSPInstance::mock();

        // File hosts must exist in current path before this produces output
        if let Ok(lines) = read_lines(filename) {
            let re = Regex::new(
                r"\s*(\d+)\s+([\+-]?\d+\.?\d*(?:e[\+-]\d+)?)\s+([\+-]?\d+\.?\d*(?:e[\+-]\d+)?)\s*$",
            )
            .unwrap();

            // Consumes the iterator, returns an (Optional) String
            for line in lines.flatten() {
                if let Some(caps) = re.captures(&line) {
                    tsp.nodes.push(Node {
                        index: caps[1].parse::<usize>().unwrap(),
                        x: caps[2].parse::<f32>().unwrap(),
                        y: caps[3].parse::<f32>().unwrap(),
                    });
                }
            }
        }
        tsp.calculate_distance_matrix();

        let regex = Regex::new(r".*\.").unwrap();
        let name_without_extension = regex.find(filename).unwrap().as_str();
        let extension = "opt.tour";
        let path_to_optimal = format!("{}{}", name_without_extension, extension);
        if let Ok(lines) = read_lines(path_to_optimal) {
            let mut solution: Vec<f64> = vec![];
            let mut do_stuff: bool = false;
            for line in lines.flatten() {
                if line.contains("TOUR_SECTION") {
                    do_stuff = true;
                    continue;
                } else if line.contains("-1") {
                    break;
                }
                if do_stuff {
                    let collection = line.split(' ');
                    for item in collection {
                        let number_result = item.parse::<usize>();
                        if let Ok(num) = number_result {
                            solution.push((num - 1) as f64)
                        }
                    }
                }
            }
            let mut tsp_solution: PermSolution = PermSolution::new_raw(
                solution.clone(),
                0.,
                ProblemInstances::TSP(tsp.clone()),
                MutateFunction::None,
            );
            tsp_solution.calculate_fitness();
            tsp.optimal_fitness = tsp_solution.get_fitness() as usize;
            tsp.optimal_solution = solution;
        }
        tsp
    }
}

// The output is wrapped in a Result to allow matching on errors
// Returns an Iterator to the Reader of the lines of the file.
fn read_lines<P>(filename: P) -> io::Result<io::Lines<io::BufReader<File>>>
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
    fn test_tsp_parser_initializes_tspinstance_correct() {
        let tsp = TSPInstance::parse("test.tsp");

        assert_eq!(tsp.nodes[0].index, 1);
        assert_eq!(tsp.nodes[0].x, 0.0);
        assert_eq!(tsp.nodes[0].y, 0.0);

        assert_eq!(tsp.nodes[1].index, 2);
        assert_eq!(tsp.nodes[1].x, 2.0);
        assert_eq!(tsp.nodes[1].y, 1.0);

        assert_eq!(tsp.nodes[2].index, 3);
        assert_eq!(tsp.nodes[2].x, 5.0);
        assert_eq!(tsp.nodes[2].y, -2.0);

        assert_eq!(tsp.get_distance(0., 0.), 0);
        assert_eq!(tsp.get_distance(0., 1.), 2);
        assert_eq!(tsp.get_distance(0., 2.), 5);

        assert_eq!(tsp.get_distance(1., 0.), 2);
        assert_eq!(tsp.get_distance(1., 1.), 0);
        assert_eq!(tsp.get_distance(1., 2.), 4);

        assert_eq!(tsp.get_distance(2., 0.), 5);
        assert_eq!(tsp.get_distance(2., 1.), 4);
        assert_eq!(tsp.get_distance(2., 2.), 0);
    }
}
