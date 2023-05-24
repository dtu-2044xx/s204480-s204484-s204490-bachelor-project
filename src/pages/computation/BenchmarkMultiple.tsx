import {Grid, Text} from "@mantine/core";
// import {invoke} from "@tauri-apps/api/tauri";
import {useState, useEffect} from "react";
import type {BitMultiData} from "../../rustTypes";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {
	Bar,
	BarChart,
	ResponsiveContainer,
	XAxis,
	YAxis,
	Tooltip,
	type TooltipProps
} from "recharts";
import type {ValueType, NameType} from "recharts/types/component/DefaultTooltipContent";
import {stopBit} from "../../services";
// import {once} from "@tauri-apps/api/event";
// import {sendNotification} from "@tauri-apps/api/notification";
// import {useLocation} from "react-router-dom";
import axios from "axios";

/** Contains the average of all the run's generation count */
let average: number;

/** The component that gets rendered */
export default function ComputationBenchmarkMultiple(): JSX.Element {
	// const location = useLocation();
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const [done, setDone] = useState<boolean>(false);
	const [timeSpent, setTimeSpent] = useState<number>(0);
	/* Whether or not the loading overlay should be shown (used when not showing computation) */
	// const [showOverlay, setShowOverlay] = useState<boolean>(false);
	const [data, setData] = useState<{generations: number[]; finishedRuns: boolean[]}>({
		generations: [0],
		finishedRuns: []
	});
	/* Used to change the page to render */
	let doneRequesting = false;

	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;

	average = getAverage(data.generations);

	/** Gives the app shell the appropiate parameters for this page */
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

	function fetchFromBackend(): void {
		if (doneRequesting) {
			clearInterval(intervalId);
		} else {
			/* invoke<BitMultiData>("get_bit_multi") */
			axios
				.post<BitMultiData>("http://127.0.0.1:8000/get_bit_multi")
				.then((content) => {
					const data = content.data;
					console.log("multiple benchmark data: ", data);
					console.log(
						"data to array of obj: ",
						data.measurements.map((gen) => {
							return {generation: gen};
						})
					);
					setData({generations: data.measurements, finishedRuns: data.finishedRuns});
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
		/* const turnOffComputationPage: boolean = location.state?.turnOffComputationPage;
		if (turnOffComputationPage) {
			setShowOverlay(true);
			once("computationDone", (e) => {
				fetchFromBackend();
				setShowOverlay(false);
				sendNotification("Computation is done.");
			}).catch((e) => {
				console.log("Didn't receive signal", e);
			});
			return;
		} */
		intervalId = setInterval(() => {
			fetchFromBackend();
		}, 30);
		return () => {
			clearInterval(intervalId);
		};
	}, []);

	return (
		<div className="benchmark-multiple-container">
			{/* Uncomment for experiment <Text id="doneIndicator">{done.toString()}</Text> */}
			<TextAverage generations={data.generations} />
			<PlotGensPerRun generations={data.generations} />
			{/* <TextAllRuns generations={data.generations} finishedRuns={data.finishedRuns} /> */}
			{/* <LoadingOverlay visible={showOverlay} overlayBlur={2} /> */}
		</div>
	);
}

function getAverage(generations: number[]): number {
	const sum = generations.reduce((a, b) => a + b) ?? 0;
	return Math.round(sum / generations.length);
}

const CustomTooltip = ({
	active,
	payload,
	label
}: TooltipProps<ValueType, NameType>): JSX.Element => {
	if ((active ?? false) && payload && payload.length) {
		const gen = payload[0].payload.generation;
		const genAvg =
			gen < average ? `${average - gen} under average` : `${gen - average} over average`;
		return (
			<div className="custom-tooltip">
				<p>Run: {label} </p>
				<p>Generations: {gen}</p>
				<p>({genAvg})</p>
			</div>
		);
	}

	return <></>;
};

function PlotGensPerRun(props: {generations: number[]}): JSX.Element {
	// const average = getAverage(props.generations);

	const data = props.generations.map((gen, index) => {
		const ua = gen < average ? gen : average;
		const oa = gen < average ? 0 : gen - average;
		return {index: index + 1, ua, oa, generation: gen};
	});

	console.log(data);

	return (
		<ResponsiveContainer width="100%" height="60%">
			<BarChart data={data}>
				<Bar dataKey="ua" stackId="a" fill="#82ca9d" />
				<Bar dataKey="oa" stackId="a" fill="#cc2020" />
				<Tooltip
					cursor={false}
					content={<CustomTooltip />}
					wrapperStyle={{
						backgroundColor: "white",
						borderStyle: "ridge",
						paddingLeft: "10px",
						paddingRight: "10px"
					}}
				/>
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
			{/* <Text id="averageNum">Average: {getAverage(props.generations)} </Text> */}
			<Text id="averageNum">Average: {average} </Text>
		</>
	);
}
