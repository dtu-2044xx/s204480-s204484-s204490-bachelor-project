import {LineChart, Line, Tooltip, XAxis, YAxis} from "recharts";
import type {data_point} from "../interfaces";

/* A method for updating the computation statistics is passed as a prop */
interface props {
	data: data_point[];
}

function FitnessPlot({data}: props): JSX.Element {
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
