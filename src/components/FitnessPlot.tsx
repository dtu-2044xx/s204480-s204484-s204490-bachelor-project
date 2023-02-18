import {useState, useEffect} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import {LineChart, Line, Tooltip, XAxis, YAxis} from "recharts";

/* Interface for a (x,y) point on the fitness plot */
interface data_point {
	genS: string;
	fitness: number;
}

/* A method for updating the computation statistics is passed as a prop */
interface props {
	updateStats: ([fitness, generation]: [number, number]) => void;
}

function FitnessPlot({updateStats}: props): JSX.Element {
	/* A list of all (x,y) points in the plot */
	const [data, setData] = useState<data_point[]>([]);
	/* The number that the oneMax function is using (a solution) */
	const [num, setNum] = useState(1);
	/* The current generation number */
	const [gen, setGen] = useState(1);
	/* The best-so-far fitness value */
	const [best, setBest] = useState(0);
	/* Run Call function immediately after rendering the component */
	useEffect(() => {
		/* Call this function every 100 ms */
		const interval = setInterval(async () => {
			/* While the largest 1 byte number has not been reached. 11111111 is the optimal solution in oneMax */
			if (num !== 255) {
				/* Call the oneMax function in the backend */
				const res: [number, number] = await invoke("one_max", {num});
				/* Store the next number that oneMax gets next generation */
				setNum(res[0]);
				/* Add the generation and fitness value to the (x,y) list */
				setData([...data, {genS: gen.toString(), fitness: res[1]}]);
				setGen((prev) => prev + 1);
				/* Update the statistics, which is used in the parent component */
				updateStats([best, gen]);
				if (res[1] > best) {
					setBest(res[1]);
					updateStats([res[1], gen]);
				}
			} else clearInterval(interval);
		}, 100);
		return () => {
			clearInterval(interval);
		};
	});

	/* ReChart component */
	const renderLineChart = (
		<LineChart width={700} height={300} data={data}>
			<Line type="linear" dataKey="fitness" stroke="#8884d8" />
			<XAxis dataKey="genS" />
			<YAxis />
			<Tooltip />
		</LineChart>
	);

	return renderLineChart;
}

export default FitnessPlot;
