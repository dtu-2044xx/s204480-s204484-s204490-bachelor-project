/* Interface for a (x,y) point on the fitness plot */
export interface data_point {
	genS: string;
	fitness: number;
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
