import {useEffect, useState} from "react";
import FitnessPlot from "../../components/FitnessPlot";
import SolutionGraph from "../../components/SolutionGraph";
import type {data_point} from "../../interfaces";
import type {Node, PermGenData} from "../../rustTypes";
// import {invoke} from "@tauri-apps/api/tauri";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {stopPerm} from "../../services";
// import {useLocation} from "react-router-dom";
// import {once} from "@tauri-apps/api/event";
// import {sendNotification} from "@tauri-apps/api/notification";
// import {LoadingOverlay} from "@mantine/core";
import axios from "axios";

export interface StateData {
	done: boolean;
	fitnesses: number[];
	generations: number[];
	solution: number[];
}

export interface FileData {
	bestFitness: number;
	generation: number;
	optimalFitness: number;
	absoluteDifference: number;
	percentageDifference: number;
	fitnessData: data_point[];
	genes: Node[];
	timeSpent: number;
	stateData: StateData;
	startDrawing: boolean;
	solutionHistory: number[][];
}

export default function ComputationTSP(): JSX.Element {
	// const location = useLocation();
	/* Fitness of the current solution */
	const [bestFitness, setBestFitness] = useState<number>(0);
	/* The current generation number */
	const [generation, setGeneration] = useState<number>(1);
	/* Fitness of the optimal solution */
	const [optimalFitness, setOptimalFitness] = useState<number>(-1);
	/* Absolute difference between the current solution and the optimal one */
	const [absoluteDifference, setAbsoluteDifference] = useState<number>(-1);
	/* Percentage difference between the current solution and the optimal one */
	const [percentageDifference, setPercentageDifference] = useState<number>(-1);
	/* A list of all (x,y) points in the plot */
	const [fitnessData, setFitnessData] = useState<data_point[]>([]);
	/* Genes (e.g. cities) that is specific to the user chosen problem */
	const [genes, setGenes] = useState<Node[]>([]);
	/* Indicates if no more requests should be sent to the backend */
	const [hisGen, setHisGen] = useState<number>(-1);
	let doneRequesting = false;
	/* Amount of CPU time spent in milliseconds */
	const [timeSpent, setTimeSpent] = useState<number>(0);
	/* Whether or not the loading overlay should be shown (used when not showing computation) */
	// const [showOverlay, setShowOverlay] = useState<boolean>(false);
	/* Data received from backend */
	const [stateData, setStateData] = useState<StateData>({
		done: false,
		fitnesses: [],
		generations: [],
		solution: []
	});
	/* Indicates when it is possible to start drawing data */
	const [startDrawing, setStartDrawing] = useState<boolean>(false);
	const [solutionHistory, setSolutionHistory] = useState<number[][]>([]);
	const fileDataOut: FileData = {
		absoluteDifference,
		bestFitness,
		fitnessData,
		generation,
		genes,
		optimalFitness,
		percentageDifference,
		solutionHistory,
		startDrawing,
		stateData,
		timeSpent
	};

	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;

	const exportData = (): void => {
		const jsonString = `data:text/json;chatset=utf-8,${encodeURIComponent(
			JSON.stringify(fileDataOut)
		)}`;
		const link = document.createElement("a");
		link.href = jsonString;
		link.download = "data.venom.json";
		link.click();
	};

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "TSP Permutation",
		hide: {
			burger: true,
			aside: false,
			startComputation: true,
			navBar: true,
			BackToSetup: false,
			download: false
		},
		asideExstra: {download: exportData},
		footer: {
			data: [
				{description: "Curr. fitness", value: bestFitness},
				{description: "Generations", value: generation},
				{description: "CPU time [ms]", value: timeSpent},
				{description: "Opt. Sol.", value: optimalFitness},
				{description: "Diff. [%]", value: percentageDifference},
				{description: "Diff.", value: absoluteDifference}
			],
			loading: !stateData.done
		},
		stopBackendFunc: stopPerm
	});

	/** Fetches the run's generation data from the backend, until everything has been received */
	function fetchFromBackend(): void {
		if (doneRequesting) {
			clearInterval(intervalId);
		} else {
			if (genes.length === 0) {
				/* invoke<Node[]>("get_perm_genes") */
				axios
					.post<Node[]>("http://127.0.0.1:8000/get_perm_genes")
					.then((data) => {
						setGenes(data.data);
					})
					.catch((err) => {
						console.log("Failed to send request to backend: ", err);
					});
			}
			/* invoke<PermGenData[]>("get_perm_gens") */
			axios
				.post<PermGenData[]>("http://127.0.0.1:8000/get_perm_gens")
				.then((content) => {
					const data = content.data;
					console.log(data);
					data.forEach((state) => {
						setStateData({
							...stateData,
							done: state.done,
							fitnesses: [...stateData.fitnesses, state.fitness],
							generations: [...stateData.generations, state.generation],
							solution: state.solution
						});
						setSolutionHistory((previousSolutions) => [
							...previousSolutions,
							state.solution
						]);
						doneRequesting = state.done;
						setBestFitness(state.fitness);
						setGeneration(state.generation);

						setFitnessData((previousFitnesses) => [
							...previousFitnesses,
							{genS: String(state.generation), fitness: state.fitness}
						]);

						setTimeSpent(state.timeSpent);
						if (state.optimalFitness !== 0) {
							setOptimalFitness(state.optimalFitness);
							setAbsoluteDifference(state.absoluteDifference);
							setPercentageDifference(state.percentageDifference);
						} else {
							setOptimalFitness(-1);
							setAbsoluteDifference(-1);
							setPercentageDifference(-1);
						}
					});

					setStartDrawing(true);
				})
				.catch((err) => {
					console.log("Failed to send permutation data request to backend: ", err);
				});
		}
	}

	/* After the initial render, start requesting data from the backend */
	useEffect(() => {
		/* const turnOffComputationPage: boolean = location.state?.turnOffComputationPage;
		if (turnOffComputationPage) {
			setShowOverlay(true);
			once("computationDone", (e) => {
				fetchFromBackend();
				setShowOverlay(false);
				sendNotification("Computation is done.");
			}).catch((e) => {
				console.log("Didn't receive signal", e);
			});
			return;
		} */
		const fileDataIn = undefined; // location.state?.fileDataIn;
		if (fileDataIn === undefined) {
			intervalId = setInterval(() => {
				fetchFromBackend();
			}, 30);
			return () => {
				clearInterval(intervalId);
			};
		} else {
			/* setAbsoluteDifference(fileDataIn.absoluteDifference);
			setBestFitness(fileDataIn.bestFitness);
			setFitnessData(fileDataIn.fitnessData);
			setGeneration(fileDataIn.generation);
			setGenes(fileDataIn.genes);
			setOptimalFitness(fileDataIn.optimalFitness);
			setPercentageDifference(fileDataIn.percentageDifference);
			setSolutionHistory(fileDataIn.solutionHistory);
			setStateData(fileDataIn.stateData);
			setTimeSpent(fileDataIn.timeSpent);
			setStartDrawing(fileDataIn.startDrawing); */
		}
	}, []);

	const solution =
		hisGen < 0 ? solutionHistory[solutionHistory.length - 1] : solutionHistory[hisGen - 1];

	/* The HTML for the page */
	return (
		<div className="TSP-container">
			<div className="TSP-split" id="TSP-Solution-Container">
				<SolutionGraph genes={genes} start={startDrawing} solutionHis={solution} />
			</div>
			<div className="TSP-split">
				<FitnessPlot data={fitnessData} setHisGen={setHisGen} />
			</div>
			{/* <LoadingOverlay visible={showOverlay} overlayBlur={2} /> */}
		</div>
	);
}
