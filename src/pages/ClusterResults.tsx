import {useState, useEffect} from "react";
import {type TSPFileData} from "./computation/TSP";
import {type BenchFileData} from "./computation/Benchmark";
import {type KSFileData} from "./computation/KS";
import {appShellPropsSetter} from "../components/AppShellProps";

interface tsp {
	TSPFiles: TSPFileData[];
}

interface bench {
	BenchFiles: BenchFileData[];
}

interface ks {
	KSFiles: KSFileData[];
}

export default function ClusterResults(): JSX.Element {
	const [tspFiles, setTspFiles] = useState<TSPFileData[]>([]);
	const [benchFiles, setBenchFiles] = useState<BenchFileData[]>([]);
	const [ksFiles, setKsFiles] = useState<KSFileData[]>([]);

	const ws = new WebSocket("ws://127.0.0.1:5556");

	appShellPropsSetter({
		headerText: "Results",
		hide: {
			burger: true,
			aside: true,
			startComputation: true
		}
	});

	useEffect(() => {
		ws.onopen = () => {
			// eslint-disable-next-line @typescript-eslint/quotes
			ws.send('"AskedForTSP"');
			// eslint-disable-next-line @typescript-eslint/quotes
			ws.send('"AskedForBench"');
			// eslint-disable-next-line @typescript-eslint/quotes
			ws.send('"AskedForKS"');
			console.log("Asked for files");
		};

		ws.onmessage = function (event) {
			const tspJSON: tsp = JSON.parse(event.data);
			if ("TSPFiles" in tspJSON) setTspFiles(tspJSON.TSPFiles);

			const benchJSON: bench = JSON.parse(event.data);
			if ("BenchFiles" in benchJSON) setBenchFiles(benchJSON.BenchFiles);

			const ksJSON: ks = JSON.parse(event.data);
			if ("KSFiles" in benchJSON) setKsFiles(ksJSON.KSFiles);
		};
	}, []);

	const fileList: JSX.Element[][] = [];

	fileList.push(
		benchFiles.map((item, index) => {
			const jsonString = `data:text/json;chatset=utf-8,${encodeURIComponent(
				JSON.stringify(item)
			)}`;
			return (
				<div key={index}>
					<a href={jsonString} download={String(item.bestFitness) + ".json"}>
						{item.bestFitness}
					</a>
				</div>
			);
		})
	);
	fileList.push(
		tspFiles.map((item, index) => {
			const jsonString = `data:text/json;chatset=utf-8,${encodeURIComponent(
				JSON.stringify(item)
			)}`;
			console.log(item.bestFitness);
			return (
				<div key={index}>
					<a href={jsonString} download={String(item.bestFitness) + ".json"}>
						{item.bestFitness}
					</a>
				</div>
			);
		})
	);
	fileList.push(
		ksFiles.map((item, index) => {
			const jsonString = `data:text/json;chatset=utf-8,${encodeURIComponent(
				JSON.stringify(item)
			)}`;
			console.log(item.bestFitness);
			return (
				<div key={index}>
					<a href={jsonString} download={String(item.bestFitness) + ".json"}>
						{item.bestFitness}
					</a>
				</div>
			);
		})
	);

	return <div>{fileList}</div>;
}
