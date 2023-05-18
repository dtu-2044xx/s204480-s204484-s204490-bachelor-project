import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import FitnessPlot from "../../components/FitnessPlot";
import type {data_point} from "../../interfaces";
import type {BitGenData} from "../../rustTypes";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {stopBit} from "../../services";

export default function ComputationKnapsack(): JSX.Element {
	const [done, setDone] = useState<boolean>(false);
	const [bitstrSize, setBitstrSize] = useState<number>(0);
	const [solutions, setSolutions] = useState<string[]>([]);
	const [fitnesses, setFitnesses] = useState<data_point[]>([]);
	const [timeSpent, setTimeSpent] = useState<number>(0);
	const [hisGen, setHisGen] = useState<number>(-1);
	let doneRequesting = false;
	const solutionHistory: string[] = [];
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

	function fetchFromBackend(): void {
		if (doneRequesting) {
			clearInterval(intervalId);
		} else {
			if (bitSize === 0) {
				invoke<number>("get_bitstr_size")
					.then((size) => {
						bitSize = size;
						setBitstrSize(bitSize);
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

	/* After the initial render, start requesting data from the backend */
	useEffect(() => {
		intervalId = setInterval(() => {
			fetchFromBackend();
		}, 30);
		return () => {
			clearInterval(intervalId);
		};
	}, []);

	const sol = hisGen < 0 ? solutions[solutions.length - 1] : solutions[hisGen];

	/* The HTML for the page */
	return (
		<>
			<p>{sol}</p>
			<FitnessPlot data={fitnesses} setHisGen={setHisGen} />
		</>
	);
}
