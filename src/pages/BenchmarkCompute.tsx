import {Grid, MantineProvider} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import BenchmarkGraph from "../components/BenchmarkGraph";
import FitnessPlot from "../components/FitnessPlot";
import type {data_point} from "../interfaces";

interface EABitData {
	bitstrSize: number;
	done: boolean;
	fitnesses: number[];
	optimalFit: number;
	optimalSol: number[];
	solutions: number[][];
}

export default function BenchmarkCompute(): JSX.Element {
	const [done, setDone] = useState<boolean>(false);
	const [bitstrSize, setBitstrSize] = useState<number>(0);
	const [solutions, setSolutions] = useState<number[][]>([[]]);
	const [optimalSol, setOptimalSol] = useState<number[]>([]);
	const [requester, setRequester] = useState<NodeJS.Timer>();
	const [fitnesses, setFitnesses] = useState<data_point[]>([]);
	let doneRequesting = false;

	/** Convert string containing a binary number into an array of integers, with a given size. */
	function strToBits(str: string, size: number): number[] {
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
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Grid grow columns={1}>
				<Grid.Col span={1}>
					<BenchmarkGraph
						bitstrSize={bitstrSize}
						optimalSol={optimalSol}
						solutions={solutions}
						done={done}
					/>
				</Grid.Col>
				<Grid.Col span={1}>
					<FitnessPlot data={fitnesses} />
				</Grid.Col>
			</Grid>
		</MantineProvider>
	);
}
