import {MantineProvider, Grid, Text, Button} from "@mantine/core";
import {useEffect, useState} from "react";
import FitnessPlot from "../components/FitnessPlot";
import SolutionGraph from "../components/SolutionGraph";
import {useNavigate} from "react-router";
import type {data_point, gene} from "../interfaces";
import {once} from "@tauri-apps/api/event";
import type {UnlistenFn} from "@tauri-apps/api/event";
import type {EAData} from "../RustTypes";

export default function TSPCompute(): JSX.Element {
	/* The best-so-far fitness value */
	const [bestFitness, setBestFitness] = useState<number>(0),
		/* The current generation number */
		[generation, setGeneration] = useState<number>(1),
		/* A list of all (x,y) points in the plot */
		[data, setData] = useState<data_point[]>([]),
		/* The currently best solution */
		[solution, setSolution] = useState<number[]>([]),
		/* Used to change the page to render */
		navigate = useNavigate(),
		[done, setDone] = useState<boolean>(false),
		[genes, setGenes] = useState<gene[]>([]),
		[drawGenes, setDrawGenes] = useState<gene[]>([]),
		[genesScaled, setGenesScaled] = useState<boolean>(false);

	function scaleGenes(): void {
		let lowestGeneX = Number.POSITIVE_INFINITY,
			highestGeneX = Number.NEGATIVE_INFINITY,
			lowestGeneY = Number.POSITIVE_INFINITY,
			highestGeneY = Number.NEGATIVE_INFINITY,
			tmp;
		for (let i = genes.length - 1; i >= 0; i--) {
			tmp = genes[i].x;
			if (tmp < lowestGeneX) lowestGeneX = tmp;
			if (tmp > highestGeneX) highestGeneX = tmp;
			tmp = genes[i].y;
			if (tmp < lowestGeneY) lowestGeneY = tmp;
			if (tmp > highestGeneY) highestGeneY = tmp;
		}
		const scaleX = 480 / (highestGeneX - lowestGeneX),
			scaleY = 480 / (highestGeneY - lowestGeneY);

		let scaledGenes: gene[] = [];
		genes.forEach((gene) => {
			const scaledGene: gene = {
				index: gene.index,
				x: (gene.x - lowestGeneX) * scaleX + 10,
				y: (gene.y - lowestGeneY) * scaleY + 10
			};
			scaledGenes = [...scaledGenes, scaledGene];
		});
		if (scaledGenes.length !== 0) setGenesScaled(true);
		setDrawGenes(scaledGenes);
	}

	/* Run Call function immediately after rendering the component */
	useEffect(() => {
		let unlisten: UnlistenFn;
		/* Call the following function every 100 ms */
		const interval = setInterval(async () => {
			if (!done) {
				/* Listen after data being sent from the backend */
				unlisten = await once<EAData>("eaData", (event) => {
					/* Process data and update state variables */
					setBestFitness(event.payload.bestFitness);
					setGeneration(event.payload.generation);
					setDone(event.payload.done);
					setData((prev) => [
						...prev,
						{
							genS: event.payload.generation.toString(),
							fitness: event.payload.bestFitness
						}
					]);
					setGenes(event.payload.genes);
					if (!genesScaled) scaleGenes();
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
			<Grid style={{paddingLeft: 30, paddingRight: 30}} columns={5} grow>
				<Grid.Col span={4}>
					<SolutionGraph genes={drawGenes} solution={solution} done={done} />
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

				<FitnessPlot data={data} />
			</Grid>
		</MantineProvider>
	);
}
