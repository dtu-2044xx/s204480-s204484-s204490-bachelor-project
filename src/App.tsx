import {useState, useEffect} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import "./App.css";
import {LineChart, Line, Tooltip, XAxis, YAxis} from "recharts";

interface data_point {
	genS: string;
	fitness: number;
}

function App(): JSX.Element {
	const [data, setData] = useState<data_point[]>([]);
	const [num, setNum] = useState(1);
	const [gen, setGen] = useState(1);

	useEffect(() => {
		const interval = setInterval(async () => {
			if (num !== 255) {
				const res: [number, number] = await invoke("one_max", {num});
				setNum(res[0]);
				setData([...data, {genS: gen.toString(), fitness: res[1]}]);
				setGen((prev) => prev + 1);
			} else clearInterval(interval);
		}, 100);
		return () => {
			clearInterval(interval);
		};
	});

	const renderLineChart = (
		<LineChart width={700} height={300} data={data}>
			<Line type="linear" dataKey="fitness" stroke="#8884d8" />
			<XAxis dataKey="genS" />
			<YAxis />
			<Tooltip />
		</LineChart>
	);

	return <div className="container">{renderLineChart}</div>;
}

export default App;
