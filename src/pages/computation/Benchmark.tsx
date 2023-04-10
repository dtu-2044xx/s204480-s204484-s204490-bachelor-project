import {Button, Grid, MantineProvider, Text} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import BenchmarkGraph from "../../components/BenchmarkGraph";
import FitnessPlot from "../../components/FitnessPlot";
import type {data_point} from "../../interfaces";
import {strToBits} from "../../functions";
import type {EABitData} from "../../RustTypes";
import {useNavigate} from "react-router-dom";

export default function ComputationBenchmark(): JSX.Element {
	const [done, setDone] = useState<boolean>(false),
		[startDrawing, setStartDrawing] = useState<boolean>(false),
		[bitstrSize, setBitstrSize] = useState<number>(0),
		[solutions, setSolutions] = useState<number[][]>([[]]),
		[optimalSol, setOptimalSol] = useState<number[]>([]),
		[requester, setRequester] = useState<NodeJS.Timer>(),
		[fitnesses, setFitnesses] = useState<data_point[]>([]),
		/* Used to change the page to render */
		navigate = useNavigate();
	let doneRequesting = false;

	function getEA(): void {
		if (doneRequesting) {
			clearInterval(requester);
			console.log("[DEBUG-F] Done requesting");
		} else {
			console.log("[DEBUG-F] Fetching data");
			invoke<EABitData>("get_bit_ea")
				.then((data) => {
					console.log("[DEBUG-F] Got data");
					setStartDrawing(true);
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
					console.log("[DEBUG-F] Done processing");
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
			<Grid grow columns={5}>
				<Grid.Col span={4}>
					<BenchmarkGraph
						bitstrSize={bitstrSize}
						optimalSol={optimalSol}
						solutions={solutions}
						done={done}
						start={startDrawing}
					/>
				</Grid.Col>
				<Grid.Col span={1}>
					<Button
						id="backBtn"
						variant="gradient"
						gradient={{from: "indigo", to: "purple"}}
						onClick={() => {
							navigate("/");
						}}
					>
						Back to setup
					</Button>
					<Text>Done computing: {done.toString()}</Text>
				</Grid.Col>
				<Grid.Col>
					<FitnessPlot data={fitnesses} />
				</Grid.Col>
			</Grid>
		</MantineProvider>
	);
}
