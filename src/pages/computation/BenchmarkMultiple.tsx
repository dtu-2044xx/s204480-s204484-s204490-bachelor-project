import {Button, Grid, MantineProvider, Text} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import type {EABitData} from "../../RustTypes";
import {useNavigate} from "react-router-dom";

export default function ComputationBenchmarkMultiple(): JSX.Element {
	const [requester, setRequester] = useState<NodeJS.Timer>();
	const [runText, setRunText] = useState<string>("Information about the runs");
	const [average, setAverage] = useState<string>("Average: ");
	/* Used to change the page to render */
	const navigate = useNavigate();
	let doneRequesting = false;
	let skipFunction = false;
	let generations: number[] = [];

	function getEA(): void {
		if (skipFunction) {
			return;
		}
		if (doneRequesting) {
			clearInterval(requester);
			let sum = 0;
			for (let i = 0; i < generations.length; i++) {
				sum += generations[i];
			}
			const average = sum / generations.length;
			setAverage("Average: " + (Math.round(average * 100) / 100).toString()); // allegedly rounds incorrectly sometimes
			skipFunction = true;
		} else {
			invoke<EABitData>("get_bit_ea")
				.then((data) => {
					doneRequesting = data.done;
					generations = data.generations;
					setRunText(generateRunText(data.generations, data.finishedRuns));
				})
				.catch(() => {
					console.log("Failed to send EA request to backend.");
				});
		}
	}
	function generateRunText(generations: number[], finishedRuns: boolean[]): string {
		const base = "Run ";
		let text = "";
		for (let i = 0; i < generations.length; i++) {
			text +=
				base +
				(i + 1).toString() +
				": " +
				generations[i].toString() +
				(finishedRuns[i] ? "" : " (not done)") +
				(i === generations.length - 1 ? "" : "\n"); // this newline doesn't work
		}

		return text;
	}
	useEffect(() => {
		setRequester(setInterval(getEA, 1000));
	}, []);

	return (
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Grid grow columns={5}>
				<Grid.Col span={4}>
					<Text>{runText}</Text>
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
				</Grid.Col>
				<Grid.Col>
					<Text>{average}</Text>
				</Grid.Col>
			</Grid>
		</MantineProvider>
	);
}
