import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import FitnessPlot from "../../components/FitnessPlot";
import type {data_point} from "../../interfaces";
import {strToBits} from "../../functions";
import type {BitGenData} from "../../rustTypes";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {Button} from "@mantine/core";
import BenchmarkGraph from "../../components/BenchmarkGraph";

export default function ComputationBenchmark(): JSX.Element {
	const [done, setDone] = useState<boolean>(false);
	const [bitstrSize, setBitstrSize] = useState<number>(0);
	const [solutions, setSolutions] = useState<number[][]>([[]]);
	const [optimalSol, setOptimalSol] = useState<number[]>([]);
	const [fitnesses, setFitnesses] = useState<data_point[]>([]);
	const [timeSpent, setTimeSpent] = useState<number>(0);
	const [hisGen, setHisGen] = useState<number>(-1);
	let doneRequesting = false;
	let fitnessPlotData: data_point[] = [];
	const solutionHistory: number[][] = [];
	let bitSize = 0;

	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;

	appShellPropsSetter({
		headerText: "Benchmark",
		hide: {
			burger: true,
			aside: false,
			startComputation: true,
			navBar: true,
			BackToSetup: false
		},
		footer: {
			data: [
				{description: "Bit-string size", value: bitstrSize},
				{description: "CPU time [ms]", value: timeSpent}
			],
			loading: !done
		},
		stopBackendFunc: stopBit
	});

	function stopBit(): void {
		invoke("stop_bit")
			.then(() => {})
			.catch(() => {});
	}

	function fetchFromBackend(): void {
		if (doneRequesting) {
			clearInterval(intervalId);
		} else {
			if (bitSize === 0) {
				invoke<number>("get_bitstr_size")
					.then((size) => {
						bitSize = size;
						setBitstrSize(bitSize);
						const optSol = new Array(size).fill(1);
						setOptimalSol(optSol);
					})
					.catch((err) => {
						console.log(err);
					});
			}
			invoke<BitGenData[]>("get_bit_gens")
				.then((data) => {
					console.log(data);
					const tmpArr: data_point[] = [];
					let genCount = fitnessPlotData.length;
					data.forEach((gen) => {
						tmpArr.push({
							genS: genCount.toString(),
							fitness: gen.fitness
						});
						genCount += 1;
						setDone(gen.done);
						doneRequesting = gen.done;

						let b: string = "";
						gen.solution.forEach((byte) => {
							b = b.concat((byte >>> 0).toString(2));
						});
						const str = strToBits(b, bitSize);
						solutionHistory.push(str);
						setTimeSpent(gen.timeSpent);
					});
					fitnessPlotData = fitnessPlotData.concat(tmpArr);
					setFitnesses(fitnessPlotData);
					setSolutions(solutionHistory);
				})
				.catch(() => {
					console.log("Failed to send request to backend.");
				});
		}
	}

	/* After the initial render, start requesting data from the backend */
	useEffect(() => {
		intervalId = setInterval(() => {
			fetchFromBackend();
		}, 30);
		return () => {
			clearInterval(intervalId);
		};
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
		</div>
	);
}
