/* Interface for a (x,y) point on the fitness plot */
export interface data_point {
	genS: string;
	fitness: number;
}

export enum permutationProblems {
	tsp = "tsp"
}

export enum bitstringProblems {
	ks = "ks"
}
