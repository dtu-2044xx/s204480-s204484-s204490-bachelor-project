/** File written by everyone */
import {useEffect, useState} from "react";
import MeasurementPlot from "../../components/MeasurementPlot";
import SolutionGraph from "../../components/SolutionGraph";
import type {data_point} from "../../functions";
import type {Node, PermGenData} from "../../rustTypes";
import {invoke} from "@tauri-apps/api/tauri";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {stopPerm} from "../../services";
import {useLocation} from "react-router-dom";
import {once} from "@tauri-apps/api/event";
import {sendNotification} from "@tauri-apps/api/notification";
import {Button, LoadingOverlay} from "@mantine/core";
import {exportData} from "../../functions";

export interface TSPFileData {
	problemType: string;
	bestFitness: number;
	generation: number;
	optimalFitness: number;
	absoluteDifference: number;
	percentageDifference: number;
	fitnessData: data_point[];
	genes: Node[];
	timeSpent: number;
	startDrawing: boolean;
	solutionHistory: number[][];
}

export default function ComputationTSP(): JSX.Element {
	/** Used to receive data from the previously visited page */
	const location = useLocation();
	/** Indicates that all of the data has been received from the backend */
	const [done, setDone] = useState<boolean>(false);
	/** The measurement value of the latest generation */
	const [currentMeasurement, setCurrentMeasurement] = useState<number>(0);
	/* The current generation number */
	const [currentGeneration, setCurrentGeneration] = useState<number>(1);
	/* Fitness of the optimal solution */
	const [optimalFitness, setOptimalFitness] = useState<number>(-1);
	/* Absolute difference between the current solution and the optimal one */
	const [absoluteDifference, setAbsoluteDifference] = useState<number>(-1);
	/* Percentage difference between the current solution and the optimal one */
	const [percentageDifference, setPercentageDifference] = useState<number>(-1);
	/** A list of x,y coordinates used by the measurement plot. On this page its a plot of fitness over generations */
	const [dataPoints, setDataPoints] = useState<data_point[]>([]);
	/* The graph's node. In this case its the cities */
	const [nodes, setNodes] = useState<Node[]>([]);
	/** Indicates which solutions from the `solutions` list, should be drawn. */
	const [whichSolutionsToDraw, setWhichSolutionsToDraw] = useState<number>(-1);
	/* A local variable used to indicate whether or not to stop requesting for data */
	let doneRequesting = false;
	/* Amount of CPU time spent in milliseconds */
	const [timeSpent, setTimeSpent] = useState<number>(0);
	/* Whether or not the loading overlay should be shown (used when not showing computation) */
	const [showOverlay, setShowOverlay] = useState<boolean>(false);
	/* Indicates when it is possible to start drawing data */
	const [startDrawing, setStartDrawing] = useState<boolean>(false);
	/** The list of the best solution per generation */
	const [solutions, setSolutions] = useState<number[][]>([]);
	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;
	/** Data file that contains all of the state variable values. This is what the user can download */
	const fileDataOut: TSPFileData = {
		problemType: "tsp",
		absoluteDifference,
		bestFitness: currentMeasurement,
		fitnessData: dataPoints,
		generation: currentGeneration,
		genes: nodes,
		optimalFitness,
		percentageDifference,
		solutionHistory: solutions,
		startDrawing,
		timeSpent
	};

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "TSP Permutation",
		hide: {
			burger: true,
			aside: showOverlay,
			asideData: false,
			startComputation: true,
			navBar: true,
			BackToSetup: false
		},
		asideExtra: (
			<Button
				mb="lg"
				disabled={!done}
				onClick={() => {
					exportData(fileDataOut);
				}}
			>
				Download
			</Button>
		),
		footer: {
			data: [
				{description: "Curr. fitness", value: currentMeasurement},
				{description: "Generations", value: currentGeneration},
				{description: "CPU time [ms]", value: timeSpent},
				{description: "Opt. Sol.", value: optimalFitness},
				{description: "Diff. [%]", value: percentageDifference},
				{description: "Diff.", value: absoluteDifference}
			],
			loading: !done
		},
		stopBackendFunc: stopPerm
	});

	/* After the initial render, the following is executed */
	useEffect(() => {
		/** If the user chose to turn off the computation page's constant updates, then it will listen for the backend to say its done. Only then will it fetch the data */
		const turnOffComputationPage: boolean = location.state?.turnOffComputationPage;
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
		}
		/** If the user chose to upload a precomputed file, then its data is used, otherwise the page begins fetching from the backend continuously */
		const fileDataIn: TSPFileData = location.state?.fileDataIn;
		if (fileDataIn === undefined) {
			intervalId = setInterval(() => {
				fetchFromBackend();
			}, 30);
			return () => {
				clearInterval(intervalId);
			};
		} else {
			setAbsoluteDifference(fileDataIn.absoluteDifference);
			setCurrentMeasurement(fileDataIn.bestFitness);
			setDataPoints(fileDataIn.fitnessData);
			setCurrentGeneration(fileDataIn.generation);
			setNodes(fileDataIn.genes);
			setOptimalFitness(fileDataIn.optimalFitness);
			setPercentageDifference(fileDataIn.percentageDifference);
			setSolutions(fileDataIn.solutionHistory);
			setTimeSpent(fileDataIn.timeSpent);
			setStartDrawing(fileDataIn.startDrawing);
		}
	}, []);

	function fetchFromBackend(): void {
		if (doneRequesting) {
			/** Stops the timer when all data has been received */
			clearInterval(intervalId);
		} else {
			/** If the graph nodes are unknown, then it gets fetched */
			if (nodes.length === 0) {
				invoke<Node[]>("get_perm_genes")
					.then((data) => {
						setNodes(data);
					})
					.catch((err) => {
						console.log("Failed to send request to backend: ", err);
					});
			}
			/** Continuously fetches data from the backend  */
			invoke<PermGenData[]>("get_perm_gens")
				.then((data) => {
					console.log(data);
					data.forEach((gen) => {
						/** The last generation will set done to true, indicating that no more generation will be sent */
						setDone(gen.done);
						doneRequesting = gen.done;
						setSolutions((previousSolutions) => [...previousSolutions, gen.solution]);
						setCurrentMeasurement(gen.fitness);
						setCurrentGeneration(gen.generation);
						setDataPoints((previousFitnesses) => [
							...previousFitnesses,
							{xAxis: String(gen.generation), measurement: gen.fitness}
						]);
						setTimeSpent(gen.timeSpent);
						if (gen.optimalFitness !== 0) {
							setOptimalFitness(gen.optimalFitness);
							setAbsoluteDifference(gen.absoluteDifference);
							setPercentageDifference(gen.percentageDifference);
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

	/** The slice of `solutions` that needs to be drawn */
	const sol =
		whichSolutionsToDraw < 0
			? solutions[solutions.length - 1]
			: solutions[whichSolutionsToDraw - 1];

	/* The HTML for the page */
	return (
		<div className="TSP-container">
			<div className="TSP-split" id="TSP-Solution-Container">
				<SolutionGraph nodes={nodes} start={startDrawing} solution={sol} />
			</div>
			<div className="TSP-split">
				<MeasurementPlot data={dataPoints} setHisGen={setWhichSolutionsToDraw} />
			</div>
			<LoadingOverlay className="Loading-overlay" visible={showOverlay} overlayBlur={2} />
		</div>
	);
}
