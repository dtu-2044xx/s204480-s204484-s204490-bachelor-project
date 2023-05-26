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
	const location = useLocation();
	const [done, setDone] = useState<boolean>(false);
	const [bestFitness, setBestFitness] = useState<number>(0);
	const [currentGeneration, setCurrentGeneration] = useState<number>(0);
	const [solutions, setSolutions] = useState<string[]>([]);
	const [fitnesses, setFitnesses] = useState<data_point[]>([]);
	const [timeSpent, setTimeSpent] = useState<number>(0);
	const [hisGen, setHisGen] = useState<number>(-1);
	let doneRequesting = false;
	const solutionHistory: string[] = [];
	/* Whether or not the loading overlay should be shown (used when not showing computation) */
	const [showOverlay, setShowOverlay] = useState<boolean>(false);
	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;

	const fileDataOut: KSFileData = {
		problemType: "ks",
		bestFitness,
		fitnesses,
		currentGeneration,
		solutions,
		timeSpent
	};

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
				{description: "Fitness", value: bestFitness},
				{description: "Generations", value: currentGeneration},
				{description: "CPU time [ms]", value: timeSpent}
			],
			loading: !done
		},
		stopBackendFunc: stopBit
	});

	function fetchFromBackend(): void {
		if (doneRequesting) {
			clearInterval(intervalId);
		} else {
			invoke<BitGenData[]>("get_bit_gens")
				.then((data) => {
					console.log(data);
					data.forEach((gen) => {
						setDone(gen.done);
						doneRequesting = gen.done;

						let b: string = "";
						gen.solution.forEach((byte) => {
							b = b.concat((byte >>> 0).toString(2));
						});
						let t = "";
						for (let i = 0; i < b.length; i++) {
							if (b.charAt(i) === "1") {
								t = t + " Item nr. " + i.toString();
							}
						}
						solutionHistory.push(t);
						setTimeSpent(gen.timeSpent);
						setFitnesses((previousFitnesses) => [
							...previousFitnesses,
							{xAxis: String(gen.generation), measurement: gen.fitness}
						]);
						setBestFitness(gen.fitness);
						setCurrentGeneration(gen.generation);
						setSolutions(solutionHistory);
					});
				})
				.catch(() => {
					console.log("Failed to send request to backend.");
				});
		}
	}

	/* After the initial render, start requesting data from the backend */
	useEffect(() => {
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
		const fileDataIn: KSFileData = location.state?.fileDataIn;
		if (fileDataIn === undefined) {
			intervalId = setInterval(() => {
				fetchFromBackend();
			}, 30);
			return () => {
				clearInterval(intervalId);
			};
		} else {
			setBestFitness(fileDataIn.bestFitness);
			setCurrentGeneration(fileDataIn.currentGeneration);
			setSolutions(fileDataIn.solutions);
			setFitnesses(fileDataIn.fitnesses);
			setTimeSpent(fileDataIn.timeSpent);
			setDone(true);
		}
	}, []);

	const sol = hisGen < 0 ? solutions[solutions.length - 1] : solutions[hisGen];

	/* The HTML for the page */
	return (
		<div style={{height: "100%", width: "100%"}}>
			<p>{sol}</p>
			<div className="test-container">
				<MeasurementPlot data={fitnesses} setHisGen={setHisGen} />
			</div>
			<LoadingOverlay className="Loading-overlay" visible={showOverlay} overlayBlur={2} />
		</div>
	);
}
