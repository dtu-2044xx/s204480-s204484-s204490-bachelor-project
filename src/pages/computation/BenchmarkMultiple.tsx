import {Grid, Text} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import type {EABitData} from "../../RustTypes";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {Bar, BarChart, Line, LineChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend, Label, ReferenceLine} from "recharts";

export default function ComputationBenchmarkMultiple(): JSX.Element {
	const [requester, setRequester] = useState<NodeJS.Timer>();
	const [data, setData] = useState<{generations: number[]; finishedRuns: boolean[]}>({
		generations: [0],
		finishedRuns: []
	});
	/* Used to change the page to render */
	let doneRequesting = false;
	let skipFunction = false;

	appShellPropsSetter({
		headerText: "Multiple Benchmark",
		hide: {burger: true, startComputation: true, navBar: true, BackToSetup: false}
	});

	function getEA(): void {
		if (skipFunction) {
			return;
		}
		if (doneRequesting) {
			clearInterval(requester);
			skipFunction = true;
		} else {
			invoke<EABitData>("get_bit_ea")
				.then((data) => {
					console.log("multple benchmark data: ", data);
					console.log(
						"data to array of obj: ",
						data.generations.map((gen) => {
							return {generation: gen};
						})
					);
					setData({generations: data.generations, finishedRuns: data.finishedRuns});
					doneRequesting = data.done;
				})
				.catch(() => {
					console.log("Failed to send EA request to backend.");
				});
		}
	}

	useEffect(() => {
		setRequester(setInterval(getEA, 1000));
	}, []);

	return (
		<div>
			<TextAverage generations={data.generations} />
			<PlotGensPerRun generations={data.generations} />
			<TextAllRuns generations={data.generations} finishedRuns={data.finishedRuns} />
		</div>
	);
}

function PlotGensPerRun(props: {generations: number[]}): JSX.Element {
	const data = props.generations.map((gen, index) => {
		return {index: index + 1, generation: gen};
	});

	return (
		<ResponsiveContainer width="100%" height={300}>
			<BarChart data={data}>
				<Bar dataKey="generation" fill="#8884d8" />
				<Tooltip cursor={false} />
				<XAxis dataKey="index" />
				<YAxis dataKey="generation" />
			</BarChart>
		</ResponsiveContainer>
	);
}

function TextAllRuns(props: {generations: number[]; finishedRuns: boolean[]}): JSX.Element {
	console.log("from TextAllRuns: ", props.generations);
	return (
		<>
			<Text>Information about the runs:</Text>
			<Grid columns={28} justify="space-between">
				{props.generations?.map((gen, index) => {
					return (
						<Grid.Col key={index} xl={4} lg={5} md={6} sm={7} xs={8}>
							<Text>
								Run {index + 1}: {gen}{" "}
								{props.finishedRuns[index] ? "Finished" : "Not done"}
							</Text>
						</Grid.Col>
					);
				})}
			</Grid>
		</>
	);
}

function TextAverage(props: {generations: number[]}): JSX.Element {
	const sum = props.generations.reduce((a, b) => a + b) ?? 0;
	const average = (sum / props.generations.length).toFixed(2);
	return (
		<>
			<br></br>
			<Text>Average: {average} </Text>
		</>
	);
}
