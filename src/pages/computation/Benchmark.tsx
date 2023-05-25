import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import FitnessPlot from "../../components/FitnessPlot";
import type {data_point} from "../../interfaces";
import {exportData, strToBits} from "../../functions";
import type {BitGenData} from "../../rustTypes";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {stopBit} from "../../services";
import BenchmarkGraph from "../../components/BenchmarkGraph";
import {once} from "@tauri-apps/api/event";
import {sendNotification} from "@tauri-apps/api/notification";
import {useLocation} from "react-router-dom";
import {Button, LoadingOverlay} from "@mantine/core";

export interface BenchFileData {
	problemType: string;
	bitstrSize: number;
	solutions: number[][];
	optimalSol: number[];
	fitnesses: data_point[];
	timeSpent: number;
	bestFitness: number;
}

export default function ComputationBenchmark(): JSX.Element {
	const location = useLocation();
	const [done, setDone] = useState<boolean>(false);
	const [bitstrSize, setBitstrSize] = useState<number>(0);
	const [solutions, setSolutions] = useState<number[][]>([[]]);
	const [optimalSol, setOptimalSol] = useState<number[]>([]);
	const [fitnesses, setFitnesses] = useState<data_point[]>([]);
	const [timeSpent, setTimeSpent] = useState<number>(0);
	const [hisGen, setHisGen] = useState<number>(-1);
	const [bestFitness, setBestFitness] = useState<number>(0);
	/* Whether or not the loading overlay should be shown (used when not showing computation) */
	const [showOverlay, setShowOverlay] = useState<boolean>(false);
	let doneRequesting = false;
	const solutionHistory: number[][] = [];
	let bitSize = 0;

	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;

	const fileDataOut: BenchFileData = {
		problemType: "benchmark",
		bitstrSize,
		solutions,
		optimalSol,
		fitnesses,
		timeSpent,
		bestFitness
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
				{description: "Bit-string size", value: bitstrSize},
				{description: "CPU time [ms]", value: timeSpent},
				{description: "Fitness", value: bestFitness}
			],
			loading: !done
		},
		stopBackendFunc: stopBit
	});

	function fetchFromBackend(): void {
		if (doneRequesting) {
			clearInterval(intervalId);
		} else {
			if (bitSize === 0) {
				invoke<number>("get_bitstr_size")
					.then((size) => {
						bitSize = size;
						setBitstrSize(bitSize);
						setOptimalSol(new Array(size).fill(1));
					})
					.catch((err) => {
						console.log(err);
					});
			}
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

						const str = strToBits(b, bitSize);
						solutionHistory.push(str);
						setTimeSpent(gen.timeSpent);
						setFitnesses((previousFitnesses) => [
							...previousFitnesses,
							{genS: String(gen.generation), fitness: gen.fitness}
						]);
						setBestFitness(gen.fitness);
					});
					setSolutions(solutionHistory);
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
		const fileDataIn: BenchFileData = location.state?.fileDataIn;
		if (fileDataIn === undefined) {
			intervalId = setInterval(() => {
				fetchFromBackend();
			}, 30);
			return () => {
				clearInterval(intervalId);
			};
		} else {
			setBitstrSize(fileDataIn.bitstrSize);
			setSolutions(fileDataIn.solutions);
			setOptimalSol(fileDataIn.optimalSol);
			setFitnesses(fileDataIn.fitnesses);
			setTimeSpent(fileDataIn.timeSpent);
			setBestFitness(fileDataIn.bestFitness);
			setDone(true);
		}
	}, []);

	const sol = hisGen < 0 ? solutions : solutions.slice(0, Number(hisGen) + 1);

	/* The HTML for the page */
	return (
		<div className="benchmark-container">
			<div className="benchmark-top">
				<BenchmarkGraph
					bitstrSize={bitstrSize}
					optimalSol={optimalSol}
					solutions={sol}
					done={done}
				/>
			</div>
			<div className="benchmark-bot">
				<FitnessPlot data={fitnesses} setHisGen={setHisGen} />
			</div>
			<LoadingOverlay className="Loading-overlay" visible={showOverlay} overlayBlur={2} />
		</div>
	);
}
