import {useState, useEffect} from "react";
import {type TSPFileData} from "./computation/TSP";

interface t {
	TSPFiles: TSPFileData[];
}

export default function ClusterResults(): JSX.Element {
	const [files, setFiles] = useState<TSPFileData[]>([]);

	const ws = new WebSocket("ws://127.0.0.1:5556");

	useEffect(() => {
		ws.onopen = () => {
			// eslint-disable-next-line @typescript-eslint/quotes
			ws.send('"AskedForTSP"');
			console.log("Sent setup");
		};

		ws.onmessage = function (event) {
			try {
				const json: t = JSON.parse(event.data);
				setFiles(json.TSPFiles);
			} catch (err) {}
		};
	}, []);

	const fileList = files.map((item, index) => {
		const jsonString = `data:text/json;chatset=utf-8,${encodeURIComponent(
			JSON.stringify(item)
		)}`;
		console.log(files);
		console.log(item);
		console.log(item.bestFitness);
		return (
			<div key={index}>
				<a href={jsonString} download={String(item.bestFitness) + ".json"}>
					{item.bestFitness}
				</a>
			</div>
		);
	});

	return <div>{fileList}</div>;
}
