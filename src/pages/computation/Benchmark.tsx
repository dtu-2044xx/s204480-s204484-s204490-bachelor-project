import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import FitnessPlot from "../../components/FitnessPlot";
import type {data_point} from "../../interfaces";
import type {BitGenData} from "../../rustTypes";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {stopBit} from "../../services";
import BenchmarkGraph from "../../components/BenchmarkGraph";

/**
 * Convert string containing a binary number into an array of integers, with a given size.
 * @param str The string to convert
 * @param size The desired length of the array
 * @returns An integer array with the numbers from `str`, and possibly extra zeroes in front in order to reach length of `size`
 */
export function strToBits(str: string, size: number): number[] {
	const res: number[] = Array<number>(str.length).fill(0);
	for (let i = 0; i < str.length; i++) {
		if (str.charAt(i) === "1") res[i] = 1;
	}
	if (str.length < size) {
		const tmp: number[] = Array<number>(size - str.length).fill(0);
		return tmp.concat(res);
	} else if (str.length > size) {
		return res.slice(0, size);
	} else {
		return res;
	}
}

/** The component that gets rendered */
export default function ComputationBenchmark(): JSX.Element {
	/** Indicate that no more data will be received from the backend */
	const [done, setDone] = useState<boolean>(false);
	/** The size of the run's bitstring */
	const [bitstrSize, setBitstrSize] = useState<number>(0);
	/** An array of the bitstring solutions */
	const [solutions, setSolutions] = useState<number[][]>([[]]);
	/** The run's optimal solution */
	const [optimalSol, setOptimalSol] = useState<number[]>([]);
	/** An array of the best fitnesses per generation */
	const [fitnesses, setFitnesses] = useState<data_point[]>([]);
	/** How much CPU time the backend used */
	const [timeSpent, setTimeSpent] = useState<number>(0);
	const [hisGen, setHisGen] = useState<number>(-1);
	let doneRequesting = false;
	const solutionHistory: number[][] = [];
	/** A local variable for storing the run's bitstring size */
	let bitSize = 0;

	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;

	/** Gives the app shell the appropiate parameters for this page */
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

	/** Fetches the run's generation data from the backend, until everything has been received */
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
					});
					setSolutions(solutionHistory);
				})
				.catch(() => {
					console.log("Failed to send request to backend.");
				});
		}
	}

	/** After the initial render, start requesting data from the backend */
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
