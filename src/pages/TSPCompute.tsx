import {MantineProvider, Grid, Text} from "@mantine/core";
import {useState} from "react";
import FitnessGraph from "../components/FitnessGraph";
import SolutionGraph from "../components/SolutionGraph";

export default function TSPCompute(): JSX.Element {
	const [bestFitness, setBestFitness] = useState<number>(0);
	const [generation, setGeneration] = useState<number>(0);
	const updateStats = ([fitness, generation]: [number, number]): void => {
		setBestFitness(fitness);
		setGeneration(generation);
	};
	/* The HTML for the page */
	return (
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Grid grow>
				<Grid.Col span={1}>
					<SolutionGraph />
				</Grid.Col>
				<Grid.Col span={1}>
					<Text>Best-so-far fitness: {bestFitness}</Text>
					<Text>Current generation: {generation}</Text>
				</Grid.Col>
				<Grid.Col span={8}>
					<FitnessGraph updateStats={updateStats} />
				</Grid.Col>
			</Grid>
		</MantineProvider>
	);
}
