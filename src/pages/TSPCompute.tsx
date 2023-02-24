import {MantineProvider, Grid, Text, Button} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useEffect, useState} from "react";
import FitnessPlot from "../components/FitnessPlot";
import SolutionGraph from "../components/SolutionGraph";
import {useNavigate} from "react-router";
import type {data_point, gene} from "../interfaces";

export default function TSPCompute(): JSX.Element {
	/* The best-so-far fitness value */
	const [bestFitness, setBestFitness] = useState<number>(0);
	/* The current generation number */
	const [generation, setGeneration] = useState<number>(1);
	/* A list of all (x,y) points in the plot */
	const [data, setData] = useState<data_point[]>([]);
	/* The number that the oneMax function is using (a solution) */
	const [num, setNum] = useState<number>(1);
	/* The currently best solution */
	const [solution, setSolution] = useState<number[]>([3, 2, 1, 4]);
	/* Used to change the page to render */
	const navigate = useNavigate();

	/* Shuffles an array using the Fisher-Yates algorithm */
	const FisherYates = (array: number[]): void => {
		for (let i = array.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			const temp = array[i];
			array[i] = array[j];
			array[j] = temp;
		}
		setSolution(array);
	};

	/* Mockup TSP genes (cities) */
	const genes: gene[] = [
		{id: 1, x: 110.2, y: 320.3},
		{id: 2, x: 420.2, y: 100.2},
		{id: 3, x: 200.3, y: 100.1},
		{id: 4, x: 200.4, y: 190.3}
	];

	/* Run Call function immediately after rendering the component */
	useEffect(() => {
		/* Call this function every 100 ms */
		const interval = setInterval(async () => {
			/* While the largest 1 byte number has not been reached. 11111111 is the optimal solution in oneMax */
			if (num !== 255) {
				/* Call the oneMax function in the backend */
				const res: [number, number] = await invoke("one_max", {num});
				/* Store the next number that oneMax gets next generation */
				setNum(res[0]);
				/* Add the generation and fitness value to the (x,y) list */
				setData([
					...data,
					{genS: generation.toString(), fitness: res[1]}
				]);
				setGeneration((prev) => prev + 1);
				/* Update the statistics, which is used in the parent component */
				if (res[1] > bestFitness) {
					setBestFitness(res[1]);
				}
				FisherYates(solution);
			} else {
				clearInterval(interval);
			}
		}, 100);
		return () => {
			clearInterval(interval);
		};
	});

	/* The HTML for the page */
	return (
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Grid grow columns={3}>
				<Grid.Col span={2}>
					<SolutionGraph genes={genes} solution={solution} />
				</Grid.Col>
				<Grid.Col span={1}>
					<Text>Best-so-far fitness: {bestFitness}</Text>
					<Text>
						Current generation:{" "}
						{
							generation - 1
							/* The rust invoker increments before checking if the optimal is found.
							There it needs to be decremented in order to show the correct generation */
						}
					</Text>
					<Button
						variant="gradient"
						gradient={{from: "indigo", to: "purple"}}
						onClick={() => {
							navigate("/");
						}}
					>
						Back to setup
					</Button>
				</Grid.Col>
				<Grid.Col span={3}>
					<FitnessPlot data={data} />
				</Grid.Col>
			</Grid>
		</MantineProvider>
	);
}
