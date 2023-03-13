import {MantineProvider, Grid, Text, Button} from "@mantine/core";
import {useEffect, useState} from "react";
import FitnessPlot from "../components/FitnessPlot";
import SolutionGraph from "../components/SolutionGraph";
import {useNavigate} from "react-router";
import type {data_point} from "../interfaces";
import type {Node, EAPermData} from "../RustTypes";
import {invoke} from "@tauri-apps/api/tauri";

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
		[genes, setGenes] = useState<Node[]>([]),
		[requester, setRequester] = useState<NodeJS.Timer>();
	let doneRequesting = false;

	function getEAPerm(): void {
		if (doneRequesting) {
			clearInterval(requester);
		} else {
			invoke<EAPermData>("get_perm_ea")
				.then((data) => {
					// console.log(data);
					setDone(data.done);
					doneRequesting = data.done;
					setSolution(data.solution);
					const tmpArr = [];
					for (let i = 0; i < data.generations.length; i++) {
						tmpArr.push({
							genS: data.generations.at(i)?.toString() ?? "0",
							fitness: data.fitnesses.at(i) ?? 0
						});
					}
					setData(tmpArr);
					setGeneration(data.generations.at(-1) ?? 0);
					setBestFitness(data.fitnesses.at(-1) ?? 0);
					setGenes(data.genes);
				})
				.catch(() => {
					console.log("Failed to send EA request to backend.");
				});
		}
	}

	useEffect(() => {
		setRequester(setInterval(getEAPerm, 1000));
	}, []);

	/* The HTML for the page */
	return (
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Grid style={{paddingLeft: 30, paddingRight: 30}} columns={5} grow>
				<Grid.Col span={4}>
					<SolutionGraph genes={genes} solution={solution} done={done} />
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
