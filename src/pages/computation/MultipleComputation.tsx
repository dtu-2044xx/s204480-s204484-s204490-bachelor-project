/** File written by Peter (s204484) and Mathias (s204480) */
import {Text, LoadingOverlay} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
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
import {once} from "@tauri-apps/api/event";
import {sendNotification} from "@tauri-apps/api/notification";
import {useLocation} from "react-router-dom";

/** Contains the average of all the run's generation count */
let average: number;

/** The component that gets rendered */
export default function MultipleComputation(): JSX.Element {
	/** Used to receive data from the previously visited page */
	const location = useLocation();
	/** Indicates that all of the data has been received from the backend */
	const [done, setDone] = useState<boolean>(false);
	/** How much CPU time was used for the computation, measured by the backend */
	const [timeSpent, setTimeSpent] = useState<number>(0);
	/* Whether or not the loading overlay should be shown (used when not showing computation) */
	const [showOverlay, setShowOverlay] = useState<boolean>(false);
	/** Contains data used by the histogram. In this page its the amount of generations each run made */
	const [histogramData, setHistogramData] = useState<number[]>([0]);
	/* A local variable used to indicate whether or not to stop requesting for data */
	let doneRequesting = false;
	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;
	/** The average of the values in hisgramgramData array */
	average = getAverage(histogramData);
	let invokeCommand: string;

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "Multiple " + String(location?.state.type),
		hide: {
			burger: false,
			aside: showOverlay,
			asideData: false,
			startComputation: true,
			navBar: false,
			BackToSetup: false,
			activeNav: true
		},
		stopBackendFunc: stopBit,
		footer: {
			data: [{description: "CPU time [ms]", value: timeSpent}],
			loading: !done
		}
	});

	function fetchFromBackend(): void {
		if (doneRequesting) {
			clearInterval(intervalId);
		} else {
			invoke<BitMultiData>(invokeCommand)
				.then((data) => {
					console.log("Data: ", data);
					console.log(
						"data to array of obj: ",
						data.measurements.map((gen) => {
							return {generation: gen};
						})
					);
					/** The last generation will set done to true, indicating that no more generation will be sent */
					setDone(data.done);
					doneRequesting = data.done;
					setHistogramData(data.measurements);
					setTimeSpent(data.timeSpent);
				})
				.catch(() => {
					console.log("Failed to send request to backend.");
				});
		}
	}

	/* After the initial render, the following is executed */
	useEffect(() => {
		/**  Continuously fetch from the backend */
		if (location.state?.type === "Bitstring" || location.state?.type === "Benchmark") {
			invokeCommand = "get_bit_multi";
		} else {
			invokeCommand = "get_perm_multi";
		}
		/** If the user chose to turn off the computation page's constant updates, then it will listen for the backend to say its done. Only then will it fetch the data */
		const turnOffComputationPage: boolean = location.state?.turnOffComputationPage;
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
		}
		intervalId = setInterval(() => {
			fetchFromBackend();
		}, 30);
		return () => {
			clearInterval(intervalId);
		};
	}, []);

	return (
		<div className="benchmark-multiple-container">
			<br></br>
			<Text id="averageNum">Average: {average} </Text>
			<PlotGensPerRun generations={histogramData} />
			<LoadingOverlay className="Loading-overlay" visible={showOverlay} overlayBlur={2} />
		</div>
	);
}

/** Computes the average of the received number array */
function getAverage(generations: number[]): number {
	const sum = generations.reduce((a, b) => a + b) ?? 0;
	return Math.round(sum / generations.length);
}

/** The tooltip that appears when hovering over the histogram */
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

/** Renders the histogram */
function PlotGensPerRun(props: {generations: number[]}): JSX.Element {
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
