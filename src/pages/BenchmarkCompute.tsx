import {MantineProvider, Button} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import BenchmarkGraph from "../components/BenchmarkGraph";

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

	/** Convert string containing a binary number into an array of integers, with a given size. */
	function strToBits(str: string, size: number): number[] {
		const res: number[] = Array<number>(size).fill(0);
		for (let i = size - str.length; i < size; i++) {
			if (str.charAt(i - (size - str.length)) === "1") res[i] = 1;
		}
		return res;
	}

	/* When called it starts the EA computation with the user's parameters. */
	function startEA(): void {
		invoke("setup_bit_ea")
			.then(() => {
				console.log("Successfully sent EA request to backend.");
			})
			.catch(() => {
				console.log("Failed to send EA request to backend.");
			});
	}

	function getEA(): void {
		invoke<EABitData>("get_bit_ea")
			.then((data) => {
				const solutionHelper: number[][] = [];
				setDone(data.done);
				setBitstrSize(data.bitstrSize);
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
			})
			.catch(() => {
				console.log("Failed to send EA request to backend.");
			});
	}

	/* The HTML for the page */
	return (
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Button
				variant="gradient"
				gradient={{from: "indigo", to: "purple"}}
				onClick={() => {
					startEA();
				}}
			></Button>
			<Button
				variant="gradient"
				gradient={{from: "green", to: "red"}}
				onClick={() => {
					getEA();
				}}
			></Button>
			<BenchmarkGraph
				bitstrSize={bitstrSize}
				optimalSol={optimalSol}
				solutions={solutions}
				done={done}
			/>
		</MantineProvider>
	);
}
