// import {invoke} from "@tauri-apps/api/tauri";
/** File written by everyone */
import {useState, useEffect} from "react";
import MeasurementPlot from "../../components/MeasurementPlot";
import {exportData, strToBits} from "../../functions";
import type {BenchFileData, BitGenData, DataPoint} from "../../rustTypes";
import {appShellPropsSetter} from "../../components/AppShellProps";
import {stopBit} from "../../services";
import Hypercube from "../../components/Hypercube";
import {useLocation} from "react-router-dom";
import axios from "axios";
import {Button} from "@mantine/core";

export default function ComputationBenchmark(): JSX.Element {
	/** Used to receive data from the previously visited page */
	const location = useLocation();
	/** Indicates that all of the data has been received from the backend */
	const [done, setDone] = useState<boolean>(false);
	/** The size of the bitstring used in the current computation */
	const [bitstrSize, setBitstrSize] = useState<number>(0);
	/** The list of the best solution per generation */
	const [solutions, setSolutions] = useState<number[][]>([[]]);
	/** A list of x,y coordinates used by the measurement plot. On this page its a plot of fitness over generations */
	const [dataPoints, setDataPoints] = useState<DataPoint[]>([]);
	/** How much CPU time was used for the computation, measured by the backend */
	const [timeSpent, setTimeSpent] = useState<number>(0);
	/** Indicates which solutions from the `solutions` list, should be drawn. */
	const [whichSolutionsToDraw, setWhichSolutionsToDraw] = useState<number>(-1);
	/** The measurement value of the latest generation */
	const [currentMeasurement, setCurrentMeasurement] = useState<number>(0);
	/* A local variable used to indicate whether or not to stop requesting for data */
	let doneRequesting = false;
	/* A local variable used to update the `solutions` state array */
	const solutionHistory: number[][] = [];
	/* A local variable used to update the bitstrSize state variable */
	let bitSize = 0;
	/* Timer variable for requesting data from the backend every X ms */
	let intervalId: NodeJS.Timer;
	/** Data file that contains all of the state variable values. This is what the user can download */
	const fileDataOut: BenchFileData = {
		problemType: "benchmark",
		bitstrSize,
		solutions,
		dataPoints,
		timeSpent,
		bestFitness: currentMeasurement
	};

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "Benchmark",
		hide: {
			burger: true,
			asideData: false,
			startComputation: true,
			navBar: true,
			BackToSetup: false
		},
		asideExtra: (
			/** Download button */
			<Button
				mb="lg"
				disabled={!done}
				onClick={() => {
					exportData(fileDataOut);
				}}
			>
				Download
			</Button>
		),
		footer: {
			data: [
				{description: "Bit-string size", value: bitstrSize},
				{description: "CPU time [ms]", value: timeSpent},
				{description: "Fitness", value: currentMeasurement}
			],
			loading: !done
		},
		stopBackendFunc: stopBit
	});

	/* After the initial render, the following is executed */
	useEffect(() => {
		/** If the user chose to upload a precomputed file, then its data is used, otherwise the page begins fetching from the backend continuously */
		const fileDataIn: BenchFileData = location.state?.fileDataIn;
		if (fileDataIn === undefined) {
			intervalId = setInterval(() => {
				fetchFromBackend();
			}, 30);
			return () => {
				clearInterval(intervalId);
			};
		} else {
			setBitstrSize(fileDataIn.bitstrSize);
			setSolutions(fileDataIn.solutions);
			setDataPoints(fileDataIn.dataPoints);
			setTimeSpent(fileDataIn.timeSpent);
			setCurrentMeasurement(fileDataIn.bestFitness);
			setDone(true);
		}
	}, []);

	function fetchFromBackend(): void {
		if (doneRequesting) {
			/** Stops the timer when all data has been received */
			clearInterval(intervalId);
		} else {
			/** If the bitstring size is unknown, then it gets fetched */
			if (bitSize === 0) {
				axios
					.post<number>("http://127.0.0.1:8000/get_bitstr_size")
					.then((content) => {
						bitSize = content.data;
						setBitstrSize(bitSize);
					})
					.catch((err) => {
						console.log(err);
					});
			}
			/** Continuously fetches data from the backend  */
			axios
				.post<BitGenData[]>("http://127.0.0.1:8000/get_bit_gens")
				.then((content) => {
					const data = content.data;
					console.log(data);
					data.forEach((gen) => {
						/** The last generation will set done to true, indicating that no more generation will be sent */
						setDone(gen.done);
						doneRequesting = gen.done;

						/** The solution is given as a list of numbers, that are between 0 and 255 (a byte)
						 * Each of these bytes are converted to their binary representation and concatenated together
						 * This is then pushed to the local solutionHistory variable
						 */
						let b: string = "";
						gen.solution.forEach((byte) => {
							b = b.concat((byte >>> 0).toString(2));
						});
						const str = strToBits(b, bitSize);
						solutionHistory.push(str);

						setTimeSpent(gen.timeSpent);
						setDataPoints((previousMeasurements) => [
							...previousMeasurements,
							{xAxis: String(gen.generation), measurement: gen.measurement}
						]);
						setCurrentMeasurement(gen.measurement);
					});
					setSolutions(solutionHistory);
				})
				.catch(() => {
					console.log("Failed to send request to backend.");
				});
		}
	}

	/** The slice of `solutions` that needs to be drawn */
	const sol =
		whichSolutionsToDraw < 0 ? solutions : solutions.slice(0, Number(whichSolutionsToDraw) + 1);

	/* The HTML for the page */
	return (
		<div className="benchmark-container">
			<Hypercube className="benchmark-top" bitstrSize={bitstrSize} solutions={sol} />
			<MeasurementPlot
				className="benchmark-bot"
				data={dataPoints}
				setHisGen={setWhichSolutionsToDraw}
			/>
		</div>
	);
}
