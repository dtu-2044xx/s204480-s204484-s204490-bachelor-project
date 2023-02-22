use regex::Regex;
use std::fs::File;
use std::io::{self, BufRead};
use std::path::Path;

pub struct Node {
    index: u32,
    x: f32,
    y: f32,
}

pub struct TSPInstance {
    nodes: Vec<Node>,
    distance_matrix: Vec<u32>,
    matrix_dim: u32,
}

impl TSPInstance {
    pub fn calculate_distance_matrix(&mut self) {
        self.matrix_dim = self.nodes.len() as u32;
        for p1 in &self.nodes {
            for p2 in &self.nodes {
                self.distance_matrix.push(
                    ((p2.x - p1.x).powi(2) + (p2.y - p1.y).abs().powi(2))
                        .sqrt()
                        .floor() as u32,
                );
            }
        }
    }

    pub fn get_distance(&self, row: u32, col: u32) -> u32 {
        let index = (self.matrix_dim * row + col) as usize;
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
        let re = Regex::new(r"^\s*(\d+)\s+([\+-]?\d+\.?\d*)\s+([\+-]?\d+\.?\d*)\s*$").unwrap();

        // Consumes the iterator, returns an (Optional) String
        for line in lines {
            if let Ok(ip) = line {
                match re.captures(&ip) {
                    Some(caps) => {
                        tsp.nodes.push(Node {
                            index: caps[1].parse::<u32>().unwrap(),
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

mod tests {
    use crate::tsp_parser::tsp_parser;

    #[test]
    fn test_tsp_parser_initializes_tspinstance_correct() {
        let tsp = tsp_parser("test.tsp");
        
        assert_eq!(tsp.nodes[0].index,1);
        assert_eq!(tsp.nodes[0].x,0.0);
        assert_eq!(tsp.nodes[0].y,0.0);

        assert_eq!(tsp.nodes[1].index,2);
        assert_eq!(tsp.nodes[1].x,2.0);
        assert_eq!(tsp.nodes[1].y,1.0);

        assert_eq!(tsp.nodes[2].index,3);
        assert_eq!(tsp.nodes[2].x,5.0);
        assert_eq!(tsp.nodes[2].y,-2.0);

        assert_eq!(tsp.get_distance(0,0), 0);
        assert_eq!(tsp.get_distance(0,1), 2);
        assert_eq!(tsp.get_distance(0,2), 5);

        assert_eq!(tsp.get_distance(1,0), 2);
        assert_eq!(tsp.get_distance(1,1), 0);
        assert_eq!(tsp.get_distance(1,2), 4);

        assert_eq!(tsp.get_distance(2,0), 5);
        assert_eq!(tsp.get_distance(2,1), 4);
        assert_eq!(tsp.get_distance(2,2), 0);

    }
}
