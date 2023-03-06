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
