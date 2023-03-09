use regex::Regex;
use std::fs::File;
use std::io::{self, BufRead};
use std::path::Path;
use ts_rs::TS;

#[derive(Clone, Debug, serde::Serialize, Copy, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Node {
    index: usize,
    x: f32,
    y: f32,
}

#[derive(Clone, Debug)]
pub struct TSPInstance {
    pub nodes: Vec<Node>,
    distance_matrix: Vec<usize>,
    pub matrix_dim: usize,
}

impl TSPInstance {
    pub fn mock() -> TSPInstance {
        Self {
            nodes: vec![],
            distance_matrix: vec![],
            matrix_dim: 0,
        }
    }
    pub fn calculate_distance_matrix(&mut self) {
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

    pub fn get_distance(&self, row: usize, col: usize) -> usize {
        if row >= self.matrix_dim {
            panic!("Row out of bounce")
        };
        if col >= self.matrix_dim {
            panic!("Column out of bounce")
        };

        match self.distance_matrix.get(self.matrix_dim * row + col) {
            Some(&distance) => distance,
            None => panic!("You somehow managed to get out of bounce. Impressive!"),
        }
    }

    pub fn _print_distance_matrix(&self) {
        for row in 0..self.matrix_dim {
            for col in 0..self.matrix_dim {
                print!("{:<5}", self.get_distance(row, col));
            }
            println!();
        }
    }

    pub fn _print_nodes(&self) {
        for node in &self.nodes {
            println!("Index: {}, x: {}, y: {}", node.index, node.x, node.y);
        }
    }
}

pub fn tsp_parser(filename: &str) -> TSPInstance {
    let mut tsp: TSPInstance = TSPInstance {
        nodes: Vec::new(),
        matrix_dim: 0,
        distance_matrix: Vec::new(),
    };

    // File hosts must exist in current path before this produces output
    if let Ok(lines) = read_lines(filename) {
        let re = Regex::new(r"^\s*(\d+)\s+([\+-]?\d+\.?\d*)\s+([\+-]?\d+\.?\d*)\s*$").unwrap();

        // Consumes the iterator, returns an (Optional) String
        for line in lines {
            if let Ok(ip) = line {
                match re.captures(&ip) {
                    Some(caps) => {
                        tsp.nodes.push(Node {
                            index: caps[1].parse::<usize>().unwrap(),
                            x: caps[2].parse::<f32>().unwrap(),
                            y: caps[3].parse::<f32>().unwrap(),
                        });
                    }
                    None => (),
                }
            }
        }
    }
    tsp.calculate_distance_matrix();
    return tsp;
}

// The output is wrapped in a Result to allow matching on errors
// Returns an Iterator to the Reader of the lines of the file.
pub fn read_lines<P>(filename: P) -> io::Result<io::Lines<io::BufReader<File>>>
where
    P: AsRef<Path>,
{
    let file = File::open(filename)?;
    Ok(io::BufReader::new(file).lines())
}

#[cfg(test)]
mod tests {

    use crate::tsp_parser::tsp_parser;

    #[test]
    fn test_tsp_parser_initializes_tspinstance_correct() {
        let tsp = tsp_parser("test.tsp");

        assert_eq!(tsp.nodes[0].index, 1);
        assert_eq!(tsp.nodes[0].x, 0.0);
        assert_eq!(tsp.nodes[0].y, 0.0);

        assert_eq!(tsp.nodes[1].index, 2);
        assert_eq!(tsp.nodes[1].x, 2.0);
        assert_eq!(tsp.nodes[1].y, 1.0);

        assert_eq!(tsp.nodes[2].index, 3);
        assert_eq!(tsp.nodes[2].x, 5.0);
        assert_eq!(tsp.nodes[2].y, -2.0);

        assert_eq!(tsp.get_distance(0, 0), 0);
        assert_eq!(tsp.get_distance(0, 1), 2);
        assert_eq!(tsp.get_distance(0, 2), 5);

        assert_eq!(tsp.get_distance(1, 0), 2);
        assert_eq!(tsp.get_distance(1, 1), 0);
        assert_eq!(tsp.get_distance(1, 2), 4);

        assert_eq!(tsp.get_distance(2, 0), 5);
        assert_eq!(tsp.get_distance(2, 1), 4);
        assert_eq!(tsp.get_distance(2, 2), 0);
    }
}
