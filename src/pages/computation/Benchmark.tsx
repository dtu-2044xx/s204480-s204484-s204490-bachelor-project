import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import BenchmarkGraph from "../../components/BenchmarkGraph";
import FitnessPlot from "../../components/FitnessPlot";
import type {data_point} from "../../interfaces";
import {strToBits} from "../../functions";
import type {EABitData} from "../../RustTypes";
import {appShellPropsSetter} from "../../components/AppShellProps";

export default function ComputationBenchmark(): JSX.Element {
	const [done, setDone] = useState<boolean>(false);
	const [bitstrSize, setBitstrSize] = useState<number>(0);
	const [solutions, setSolutions] = useState<number[][]>([[]]);
	const [optimalSol, setOptimalSol] = useState<number[]>([]);
	const [requester, setRequester] = useState<NodeJS.Timer>();
	const [fitnesses, setFitnesses] = useState<data_point[]>([]);
	const [timeSpent, setTimeSpent] = useState<number>(0);
	let doneRequesting = false;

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
				{description: "Bit-string size: ", value: bitstrSize},
				{description: "Done computing: ", value: Number(done)},
				{description: "CPU time [ms]: ", value: timeSpent}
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

	function getEA(): void {
		if (doneRequesting) {
			clearInterval(requester);
		} else {
			invoke<EABitData>("get_bit_ea")
				.then((data) => {
					const solutionHelper: number[][] = [];
					setDone(data.done);
					setBitstrSize(data.bitstrSize);
					doneRequesting = data.done;
					data.solutions.forEach((sol) => {
						let b: string = "";
						sol.forEach((byte) => {
							b = b.concat((byte >>> 0).toString(2));
						});
						const str = strToBits(b, data.bitstrSize);
						solutionHelper.push(str);
					});
					setSolutions(solutionHelper);
					let b: string = "";
					data.optimalSol.forEach((byte) => {
						b = b.concat((byte >>> 0).toString(2));
					});
					setOptimalSol(strToBits(b, data.bitstrSize));
					const fitnessHelper: data_point[] = [];
					data.fitnesses.forEach((fit) => {
						fitnessHelper.push({
							genS: fitnessHelper.length.toString(),
							fitness: fit
						});
					});
					setFitnesses(fitnessHelper);
					setTimeSpent(data.timeSpent);
				})
				.catch(() => {
					console.log("Failed to send EA request to backend.");
				});
		}
	}

	useEffect(() => {
		setRequester(setInterval(getEA, 1000));
	}, []);

	/* The HTML for the page */
	return (
		<div className="benchmarkContainer">
			<BenchmarkGraph
				bitstrSize={bitstrSize}
				optimalSol={optimalSol}
				solutions={solutions}
				done={done}
			/>
			<FitnessPlot data={fitnesses} />
		</div>
	);
}
