import {MantineProvider, Button} from "@mantine/core";
import {once} from "@tauri-apps/api/event";
import type {UnlistenFn} from "@tauri-apps/api/event";
import {invoke} from "@tauri-apps/api/tauri";
import {useEffect, useState} from "react";
import BenchmarkGraph from "../components/BenchmarkGraph";

interface EABitData {
	population: number[][];
	optimal_solution: number[];
	optimal_fitness: number;
	done: boolean;
	bitstr_size: number;
}

export default function BenchmarkCompute(): JSX.Element {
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

	const [done, setDone] = useState<boolean>(false);
	const [bitstrSize, setBitstrSize] = useState<number>(0);
	const [solutions, setSolutions] = useState<number[][]>([[]]);
	const [optimalSol, setOptimalSol] = useState<number[]>([]);
	const [go, setGo] = useState<boolean>(false);

	/** Convert string containing a binary number into an array of integers, with a given size. */
	function strToBits(str: string, size: number): number[] {
		const res: number[] = Array<number>(size).fill(0);
		for (let i = size - str.length; i < size; i++) {
			if (str.charAt(i - (size - str.length)) === "1") res[i] = 1;
		}
		return res;
	}

	// Run Call function when `go` is true.
	useEffect(() => {
		let unlisten: UnlistenFn;
		/* Call the following function every 100 ms */
		const interval = setInterval(async () => {
			if (!done) {
				/* Listen after data being sent from the backend */
				unlisten = await once<EABitData>("eaBitData", (event) => {
					/* Process data and update state variables */
					setDone(event.payload.done);
					setBitstrSize(event.payload.bitstr_size);
					let b: string = "";
					event.payload.population[0].forEach((num) => {
						b = b.concat((num >>> 0).toString(2));
					});
					setSolutions([strToBits(b, event.payload.bitstr_size)]);
					b = "";
					event.payload.optimal_solution.forEach((num) => {
						b = b.concat((num >>> 0).toString(2));
					});
					setOptimalSol(strToBits(b, event.payload.bitstr_size));
				});
			} else {
				unlisten();
				clearInterval(interval);
			}
		}, 100);
		return () => {
			clearInterval(interval);
		};
	}, [go]);

	/* The HTML for the page */
	return (
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Button
				variant="gradient"
				gradient={{from: "indigo", to: "purple"}}
				onClick={() => {
					startEA();
					setGo(true);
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
