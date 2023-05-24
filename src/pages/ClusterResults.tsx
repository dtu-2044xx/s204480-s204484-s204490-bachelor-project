import {useState, useEffect} from "react";

interface T {
	hello: string;
	there: string;
}

export default function ClusterResults(): JSX.Element {
	// give an initial state so that the data won't be undefined at start
	const [bids, setBids] = useState<T[]>([]);

	const ws = new WebSocket("ws://127.0.0.1:5556");

	useEffect(() => {
		ws.onopen = () => {
			ws.send(JSON.stringify("WorkerConnected"));
		};

		ws.onmessage = function (event) {
			const json: T[] = JSON.parse(event.data);
			console.log(json);
			try {
				setBids(json);
			} catch (err) {
				console.log(err);
			}
		};
	}, []);

	// map the first 5 bids
	const firstBids = bids.map((item, index) => {
		const jsonString = `data:text/json;chatset=utf-8,${encodeURIComponent(
			JSON.stringify(item)
		)}`;
		const link = document.createElement("a");
		link.href = jsonString;
		link.download = "data.venom.json";
		return (
			<div key={index}>
				<a href={jsonString} download="data.json">
					{item.there}
				</a>
			</div>
		);
	});

	return <div>{firstBids}</div>;
}
