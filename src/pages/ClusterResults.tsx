import {useState, useEffect} from "react";
import {type TSPFileData} from "./computation/TSP";
import {type BenchFileData} from "./computation/Benchmark";

interface tsp {
	TSPFiles: TSPFileData[];
}

interface bench {
	BenchFiles: BenchFileData[];
}

export default function ClusterResults(): JSX.Element {
	const [tspFiles, setTspFiles] = useState<TSPFileData[]>([]);
	const [benchFiles, setBenchFiles] = useState<BenchFileData[]>([]);

	const ws = new WebSocket("ws://127.0.0.1:5556");

	useEffect(() => {
		ws.onopen = () => {
			// eslint-disable-next-line @typescript-eslint/quotes
			ws.send('"AskedForTSP"');
			// eslint-disable-next-line @typescript-eslint/quotes
			ws.send('"AskedForBench"');
			console.log("Asked for files");
		};

		ws.onmessage = function (event) {
			const tspJSON: tsp = JSON.parse(event.data);
			if ("TSPFiles" in tspJSON) setTspFiles(tspJSON.TSPFiles);

			const benchJSON: bench = JSON.parse(event.data);
			if ("BenchFiles" in benchJSON) setBenchFiles(benchJSON.BenchFiles);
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

	return <div>{fileList}</div>;
}
