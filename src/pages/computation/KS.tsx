/** File written by Gustav (s204490) */
import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import MeasurementPlot from "../../components/MeasurementPlot";
import type {data_point} from "../../functions";
import type {BitGenData} from "../../rustTypes";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {stopBit} from "../../services";
import {once} from "@tauri-apps/api/event";
import {sendNotification} from "@tauri-apps/api/notification";
import {useLocation} from "react-router-dom";
import {Button, LoadingOverlay} from "@mantine/core";
import {exportData} from "../../functions";

export interface KSFileData {
	problemType: string;
	bestFitness: number;
	currentGeneration: number;
	solutions: string[];
	fitnesses: data_point[];
	timeSpent: number;
}

export default function ComputationKnapsack(): JSX.Element {
	/** Used to receive data from the previously visited page */
	const location = useLocation();
	/** Indicates that all of the data has been received from the backend */
	const [done, setDone] = useState<boolean>(false);
	/** The measurement value of the latest generation */
	const [currentMeasurement, setCurrentMeasurement] = useState<number>(0);
	/** The generation number */
	const [currentGeneration, setCurrentGeneration] = useState<number>(0);
	/** The list of the best solution per generation */
	const [solutions, setSolutions] = useState<string[]>([]);
	/** A list of x,y coordinates used by the measurement plot. On this page its a plot of fitness over generations */
	const [dataPoints, setDataPoints] = useState<data_point[]>([]);
	/** How much CPU time was used for the computation, measured by the backend */
	const [timeSpent, setTimeSpent] = useState<number>(0);
	/** Indicates which solutions from the `solutions` list, should be drawn. */
	const [whichSolutionsToDraw, setWhichSolutionsToDraw] = useState<number>(-1);
	/* A local variable used to indicate whether or not to stop requesting for data */
	let doneRequesting = false;
	/* A local variable used to update the `solutions` state array */
	const solutionHistory: string[] = [];
	/* Whether or not the loading overlay should be shown (used when not showing computation) */
	const [showOverlay, setShowOverlay] = useState<boolean>(false);
	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;
	/** Data file that contains all of the state variable values. This is what the user can download */
	const fileDataOut: KSFileData = {
		problemType: "ks",
		bestFitness: currentMeasurement,
		fitnesses: dataPoints,
		currentGeneration,
		solutions,
		timeSpent
	};

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "Benchmark",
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
				{description: "Fitness", value: currentMeasurement},
				{description: "Generations", value: currentGeneration},
				{description: "CPU time [ms]", value: timeSpent}
			],
			loading: !done
		},
		stopBackendFunc: stopBit
	});

	/* After the initial render, start requesting data from the backend */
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
		const fileDataIn: KSFileData = location.state?.fileDataIn;
		if (fileDataIn === undefined) {
			intervalId = setInterval(() => {
				fetchFromBackend();
			}, 30);
			return () => {
				clearInterval(intervalId);
			};
		} else {
			setCurrentMeasurement(fileDataIn.bestFitness);
			setCurrentGeneration(fileDataIn.currentGeneration);
			setSolutions(fileDataIn.solutions);
			setDataPoints(fileDataIn.fitnesses);
			setTimeSpent(fileDataIn.timeSpent);
			setDone(true);
		}
	}, []);

	function fetchFromBackend(): void {
		if (doneRequesting) {
			/** Stops the timer when all data has been received */
			clearInterval(intervalId);
		} else {
			/** Continuously fetches data from the backend  */
			invoke<BitGenData[]>("get_bit_gens")
				.then((data) => {
					console.log(data);
					data.forEach((gen) => {
						/** The last generation will set done to true, indicating that no more generation will be sent */
						setDone(gen.done);
						doneRequesting = gen.done;

						/** The solution is given as a list of numbers, that are between 0 and 255 (a byte)
						 * Each of these bytes are converted to their binary representation and concatenated together
						 * Then the indices with a 1-bit gets some text saying that the item is in the knapsack
						 * This is then pushed to the local solutionHistory variable
						 */
						let b: string = "";
						gen.solution.forEach((byte) => {
							b = b.concat((byte >>> 0).toString(2));
						});
						let items = "";
						for (let i = 0; i < b.length; i++) {
							if (b.charAt(i) === "1") {
								items = items + " Item nr. " + i.toString();
							}
						}
						solutionHistory.push(items);

						setTimeSpent(gen.timeSpent);
						setDataPoints((previousMeasurements) => [
							...previousMeasurements,
							{xAxis: String(gen.generation), measurement: gen.fitness}
						]);
						setCurrentMeasurement(gen.fitness);
						setCurrentGeneration(gen.generation);
						setSolutions(solutionHistory);
					});
				})
				.catch(() => {
					console.log("Failed to send request to backend.");
				});
		}
	}

	/** The slice of `solutions` that needs to be drawn */
	const sol =
		whichSolutionsToDraw < 0
			? solutions[solutions.length - 1]
			: solutions[whichSolutionsToDraw];

	/* The HTML for the page */
	return (
		<div style={{height: "100%", width: "100%"}}>
			<p>{sol}</p>
			<div className="test-container">
				<MeasurementPlot data={dataPoints} setHisGen={setWhichSolutionsToDraw} />
			</div>
			<LoadingOverlay className="Loading-overlay" visible={showOverlay} overlayBlur={2} />
		</div>
	);
}
