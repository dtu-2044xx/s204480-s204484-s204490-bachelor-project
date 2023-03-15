/* Interface for a (x,y) point on the fitness plot */
export interface data_point {
	genS: string;
	fitness: number;
}

/* Interface for a gene (e.g. a TSP city) for the solution graph */
export interface gene {
	index: number;
	x: number;
	y: number;
}

/* Interface for the data the backend needs to start an EA computation */
export interface EASetupObj {
	/* Path to TSP file */
	file_path: string | undefined;
	/* The amount of generations to create */
	gen_count: number | undefined;
	/* The size of the starting population */
	mu: number | undefined;
	/* The amount of offspring to make */
	lambda: number | undefined;
	/* The mutation method that should be used, can be none */
	mutate_method: string | null | undefined;
	/* The cross-over method thaat should be used, can be none */
	cross_method: string | null | undefined;
	/* The type of EA that should be used */
	ea_type: string;
	/* A CPU time limit that, when reached, stops the computation. Can be disabled */
	time_limit: number;
	/* A a fitness value that, when reached, stops the computation. Can be disabled */
	fitness_limit: number;
	/* If a certain amount of generations does not change the best solution, then stop the computation. Can be disabled */
	change_limit: number;
}

/* Inteface for the data the backend needs to start an SA computation */
export interface SASetupObj {
	/* Path to TSP file */
	file_path: string | undefined;
	/* Start Temperature */
	start_temperature: number;
	/* Cooling Schedule */
	cooling_schedule: string | null | undefined;
	/* Mutate Method */
	mutation_method: string | null | undefined;
}

/* Data structure of the EA data sent from the backend to frontend. */
export interface EAData {
	best_fitness: number;
	generation: number;
	done: boolean;
	genes: gene[];
	solution: number[];
}

/** Data structure for benchmarking parameters given by the user */
export interface EABenchSetup {
	mu: number;
	lambda: number;
	bitstrSize: number;
	fitnessFunc: string;
	mutationFunc: string;
}
