/** File written by Gustav (s204490) */
import {useState, useEffect} from "react";
import {type TSPFileData} from "./computation/TSP";
import {type BenchFileData} from "./computation/Benchmark";
import {type KSFileData} from "./computation/KS";
import {appShellPropsSetter} from "../components/AppShellProps";

/* Interfaces for the data structure received by Central */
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
	/* Arrays for containing all the files */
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
		/* Upon establishing a connection, the page asks for the files Central currently has stored */
		ws.onopen = () => {
			ws.send('"AskedForTSP"');
			ws.send('"AskedForBench"');
			ws.send('"AskedForKS"');
			console.log("Asked for files");
		};

		/* When Central response with the files, their data structure is checked in order to save the files in the correct array */
		ws.onmessage = function (event) {
			const tspJSON: tsp = JSON.parse(event.data);
			if ("TSPFiles" in tspJSON) setTspFiles(tspJSON.TSPFiles);

			const benchJSON: bench = JSON.parse(event.data);
			if ("BenchFiles" in benchJSON) setBenchFiles(benchJSON.BenchFiles);

			const ksJSON: ks = JSON.parse(event.data);
			if ("KSFiles" in benchJSON) setKsFiles(ksJSON.KSFiles);
		};
	}, []);

	/* For all the files a downloadable link HTML element is added to a list, which is then rendered. Thereby allowing the user to download any of the received files */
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
