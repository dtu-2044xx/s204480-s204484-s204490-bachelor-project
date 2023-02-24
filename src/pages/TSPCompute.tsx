import {MantineProvider, Grid, Text, Button} from "@mantine/core";
import {useEffect, useState} from "react";
import FitnessPlot from "../components/FitnessPlot";
import SolutionGraph from "../components/SolutionGraph";
import {useNavigate} from "react-router";
import type {data_point, gene} from "../interfaces";
import {listen} from "@tauri-apps/api/event";
import type {UnlistenFn} from "@tauri-apps/api/event";

interface Payload {
	bestFitness: number;
	generation: number;
	done: boolean;
	genes: gene[];
	solution: number[];
}

export default function TSPCompute(): JSX.Element {
	/* The best-so-far fitness value */
	const [bestFitness, setBestFitness] = useState<number>(0);
	/* The current generation number */
	const [generation, setGeneration] = useState<number>(1);
	/* A list of all (x,y) points in the plot */
	const [data, setData] = useState<data_point[]>([]);
	/* The currently best solution */
	const [solution, setSolution] = useState<number[]>([]);
	/* Used to change the page to render */
	const navigate = useNavigate();
	const [done, setDone] = useState<boolean>(false);
	const [genes, setGenes] = useState<gene[]>([]);

	/* Run Call function immediately after rendering the component */
	useEffect(() => {
		/* Call this function every 100 ms */
		let unlisten: UnlistenFn;
		const interval = setInterval(async () => {
			/* While the largest 1 byte number has not been reached. 11111111 is the optimal solution in oneMax */
			if (!done) {
				unlisten = await listen<Payload>("eaData", (event) => {
					setBestFitness(event.payload.bestFitness);
					setGeneration(event.payload.generation);
					setDone(event.payload.done);
					console.log(done);
					setData((prev) => [
						...prev,
						{
							genS: event.payload.generation.toString(),
							fitness: event.payload.bestFitness
						}
					]);
					setGenes(event.payload.genes);
					setSolution(event.payload.solution);
				});
			} else {
				unlisten();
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
					<SolutionGraph
						genes={genes}
						solution={solution}
						done={done}
					/>
				</Grid.Col>
				<Grid.Col span={1}>
					<Text>Best-so-far fitness: {bestFitness}</Text>
					<Text>Current generation: {generation}</Text>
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
