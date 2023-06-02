// File written by Mathias (s204480)
// Parsing the optimal solution file was added by Peter (s204484)
use super::{Instance, ProblemInstances};
use crate::{
    enumerators::MutateFunction,
    helper_functions::read_lines,
    searchspace::{graph::Node, perm_solution::PermSolution, Solution},
};
use regex::Regex;
use serde::{Deserialize, Serialize};

/// A data structure that represents a TSP problem
///
/// Its created from TSPLib files
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub struct TSPInstance {
    /// The graph's nodes
    nodes: Vec<Node>,
    /// The graph's distance matrix
    distance_matrix: Vec<usize>,
    /// The size of the distance matrix
    matrix_dim: usize,
    /// The optimal solution of the problem. Is empty if the solution is unknown
    optimal_solution: Vec<f64>,
    /// The optimal fitness value of the optimal solution. Is 0 if the solution is unknown
    optimal_fitness: usize,
}

impl TSPInstance {
    /// Returns a virtually empty `TSPInstance` object, used mostly for testing purposes
    pub fn mock() -> TSPInstance {
        Self {
            nodes: vec![],
            distance_matrix: vec![],
            matrix_dim: 0,
            optimal_solution: vec![],
            optimal_fitness: 0,
        }
    }

    /// Calculates the TSP problem's graph's distance matrix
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

    /// Returns the distance between two given node indices
    /// # Arguments
    /// * `row` - The desired row in the distance matrix
    /// * `col` - The desired column in the distance matrix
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

    pub fn get_optimal_fitness(&self) -> usize {
        self.optimal_fitness
    }
}

impl Instance<TSPInstance> for TSPInstance {
    fn parse(filename: &str) -> TSPInstance {
        let mut tsp_instance: TSPInstance = TSPInstance::mock();

        // If the file exists it is read
        match read_lines(filename) {
            Ok(lines) => {
                // Regex for parsing the nodes section of a tsp file
                let re = Regex::new(
                    r"\s*(\d+)\s+([\+-]?\d+\.?\d*(?:e[\+-]\d+)?)\s+([\+-]?\d+\.?\d*(?:e[\+-]\d+)?)\s*$",
                )
                .unwrap();

                // Goes through the problem file and parses the nodes into our `Node` struct
                for line in lines.flatten() {
                    if let Some(caps) = re.captures(&line) {
                        tsp_instance.nodes.push(Node {
                            index: caps[1].parse::<usize>().unwrap(),
                            x: caps[2].parse::<f64>().unwrap(),
                            y: caps[3].parse::<f64>().unwrap(),
                        });
                    }
                }

                tsp_instance.calculate_distance_matrix();
            }
            Err(e) => {
                panic!("Encountered error: {}", e)
            }
        }

        // Regex for extracting the filename without the file extension
        let regex = Regex::new(r".*\.").unwrap();
        let name_without_extension = regex.find(filename).unwrap().as_str();
        let extension = "opt.tour";
        let path_to_optimal = format!("{}{}", name_without_extension, extension);

        // If the optimal solution file exsists, it will be read
        if let Ok(lines) = read_lines(path_to_optimal) {
            let mut solution: Vec<f64> = vec![];
            let mut begin_reading_solution: bool = false;
            for line in lines.flatten() {
                if line.contains("TOUR_SECTION") {
                    begin_reading_solution = true;
                    continue;
                } else if line.contains("-1") {
                    break;
                }
                if begin_reading_solution {
                    let collection = line.split(' ');
                    for item in collection {
                        let number_result = item.parse::<usize>();
                        if let Ok(num) = number_result {
                            solution.push((num - 1) as f64)
                        }
                    }
                }
            }
            // Create a `PermSolution` object with the optimal solution, and then calculate its fitness
            let mut tsp_solution: PermSolution = PermSolution::new_raw(
                solution.clone(),
                0.,
                ProblemInstances::TSP(tsp_instance.clone()),
                MutateFunction::None,
            );
            tsp_solution.calculate_fitness();
            tsp_instance.optimal_fitness = tsp_solution.get_fitness() as usize;
            tsp_instance.optimal_solution = solution;
        }

        tsp_instance
    }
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
