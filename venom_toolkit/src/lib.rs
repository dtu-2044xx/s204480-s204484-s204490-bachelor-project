//! # The Venom toolkit
//! Can be used to compute optimization problems such as TSP with metaheuristic algortihms like the evolutionary algorithm.
//!
//! ## Currenty supports
//! ### Metaheuristic algorithms
//! * Evolutionary algorithm - (mu, lambda) EA. Crossover is also available, i.e. the genetic algorithm is also supported
//! * Ant Colony Optimization - Max-min ant system, both the regular MMAS and MMAS* variants
//! * Simulated annealing
//!
//! ### Optmizations problems
//! * The Travelling Salesman Problem - can parse files from the [TSPLib](http://comopt.ifi.uni-heidelberg.de/software/TSPLIB95/tsp/)
//! * Knapsack problem - can parse a JSON file following the same format as [KSInstace](problems::ks_instance::KSInstance)
pub mod algorithms;
pub mod communication;
pub mod enumerators;
pub mod helper_functions;
pub mod problems;
pub mod searchspace;
