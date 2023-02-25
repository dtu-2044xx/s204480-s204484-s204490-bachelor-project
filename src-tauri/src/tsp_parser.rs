use regex::Regex;
use std::fs::File;
use std::io::{self, BufRead};
use std::path::Path;

#[derive(Clone, Debug, serde::Serialize, Copy)]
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
        let index: usize = self.matrix_dim * row + col;
        self.distance_matrix[index]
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
        let re = Regex::new(r"^\s*(\d+)\s+(\d+\.?\d*)\s+(\d+\.?\d*)\s*$").unwrap();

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

/*
fn main() {

    let tsp = tsp_parser("berlin52.tsp");

    tsp._print_distance_matrix();
    tsp._print_nodes();

}
 */
