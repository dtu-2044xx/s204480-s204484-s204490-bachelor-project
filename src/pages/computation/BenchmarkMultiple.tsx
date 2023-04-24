import {Grid, Text} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import type {BitMultiData} from "../../RustTypes";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip} from "recharts";

export default function ComputationBenchmarkMultiple(): JSX.Element {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const [done, setDone] = useState<boolean>(false);
	const [timeSpent, setTimeSpent] = useState<number>(0);
	const [data, setData] = useState<{generations: number[]; finishedRuns: boolean[]}>({
		generations: [0],
		finishedRuns: []
	});
	/* Used to change the page to render */
	let doneRequesting = false;

	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;

	appShellPropsSetter({
		headerText: "Multiple Benchmark",
		hide: {
			burger: true,
			aside: false,
			startComputation: true,
			navBar: true,
			BackToSetup: false
		},
		stopBackendFunc: stopBit,
		footer: {
			data: [{description: "CPU time [ms]", value: timeSpent}]
		}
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
			invoke<BitMultiData>("get_bit_multi")
				.then((data) => {
					console.log("multiple benchmark data: ", data);
					console.log(
						"data to array of obj: ",
						data.generations.map((gen) => {
							return {generation: gen};
						})
					);
					setData({generations: data.generations, finishedRuns: data.finishedRuns});
					setTimeSpent(data.timeSpent);
					doneRequesting = data.done;
					setDone(doneRequesting);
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

	return (
		<div className="benchmarkContainer">
			{/* Uncomment for experiment <Text id="doneIndicator">{done.toString()}</Text> */}
			<TextAverage generations={data.generations} />
			<PlotGensPerRun generations={data.generations} />
			{/* <TextAllRuns generations={data.generations} finishedRuns={data.finishedRuns} /> */}
		</div>
	);
}

function getAverage(generations: number[]): number {
	const sum = generations.reduce((a, b) => a + b) ?? 0;
	return Math.round(sum / generations.length);
}

function PlotGensPerRun(props: {generations: number[]}): JSX.Element {
	const average = getAverage(props.generations);

	const data = props.generations.map((gen, index) => {
		const ua = gen < average ? gen : average;
		const oa = gen < average ? 0 : gen - average;
		return {index: index + 1, ua, oa, generation: gen};
	});

	console.log(data);

	return (
		<ResponsiveContainer width="100%" height="60%">
			<BarChart data={data}>
				{/* <Bar dataKey="generation" fill={"#8884d8"} /> */}
				<Bar dataKey="ua" stackId="a" fill="#82ca9d" />
				<Bar dataKey="oa" stackId="a" fill="#cc2020" />
				<Tooltip cursor={false} />
				<XAxis dataKey="index" />
				<YAxis dataKey="generation" />
			</BarChart>
		</ResponsiveContainer>
	);
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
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
	return (
		<>
			<br></br>
			<Text id="averageNum">Average: {getAverage(props.generations)} </Text>
		</>
	);
}
