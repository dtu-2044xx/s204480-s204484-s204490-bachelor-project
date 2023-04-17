import {useEffect, useState} from "react";
import FitnessPlot from "../../components/FitnessPlot";
import SolutionGraph from "../../components/SolutionGraph";
import type {data_point} from "../../interfaces";
import type {Node, EAPermData} from "../../RustTypes";
import {invoke} from "@tauri-apps/api/tauri";
import {appShellPropsSetter} from "../../components/AppShellProps";

export default function ComputationTSP(): JSX.Element {
	/* The best-so-far fitness value */
	const [bestFitness, setBestFitness] = useState<number>(0);
	/* The current generation number */
	const [generation, setGeneration] = useState<number>(1);
	/* A list of all (x,y) points in the plot */
	const [data, setData] = useState<data_point[]>([]);
	/* The currently best solution */
	const [solution, setSolution] = useState<number[]>([]);
	/* Indicates whether the backend is done computing */
	const [done, setDone] = useState<boolean>(false);
	/* Genes (e.g. cities) that is specific to the user chosen problem */
	const [genes, setGenes] = useState<Node[]>([]);
	/* Timer object for requesting data from the backend every X ms */
	const [requester, setRequester] = useState<NodeJS.Timer>();
	/* Indicates if no more requests should be sent to the backend */
	let doneRequesting = false;

	// delete this console.log
	console.log(solution, done, genes, setRequester);
	appShellPropsSetter({
		headerText: "TSP Permutation",
		hide: {burger: true, startComputation: true, navBar: true, BackToSetup: false},
		footerText: {
			data: [
				{description: "Best-so-far fitness: ", value: bestFitness},
				{description: "Current generation: ", value: generation},
				{description: "Done computing: ", value: Number(done)}
			]
		}
	});

	/** Retrieves data from the backend */
	function getEAPerm(): void {
		if (doneRequesting) {
			clearInterval(requester);
		} else {
			invoke<EAPermData>("get_perm_ea")
				.then((data) => {
					console.log("data is: ", data);
					setDone(data.done);
					doneRequesting = data.done;
					setSolution(data.solution);
					const tmpArr = [];
					for (let i = 0; i < data.generations.length; i++) {
						tmpArr.push({
							genS: data.generations[i]?.toString() ?? "0",
							fitness: data.fitnesses[i] ?? 0
						});
					}
					setData(tmpArr);
					setGeneration(data.generations[-1] ?? 0);
					setBestFitness(data.fitnesses[-1] ?? 0);
					setGenes(data.genes);
				})
				.catch((err) => {
					console.log("Failed to send EA request to backend: ", err);
				});
		}
	}

	/* After the initial render, start requesting data from the backend */
	useEffect(() => {
		// getEAPerm();
		// setRequester(setInterval(getEAPerm, 1000));
	}, []);

	console.log("in TSP page");
	/* The HTML for the page */
	return (
		<div className="TSP-Container">
			<div className="split top" id="TSP-Solution-Container">
				<SolutionGraph />
			</div>
			<div className="split bottom">
				<FitnessPlot data={data} />
			</div>
		</div>
	);
}
