import {LineChart, Line, Tooltip, XAxis, YAxis, ResponsiveContainer} from "recharts";
import type {data_point} from "../interfaces";

/* A method for updating the computation statistics is passed as a prop */
interface props {
	data: data_point[];
}

function FitnessPlot({data}: props): JSX.Element {
	/* ReChart component */
	const renderLineChart = (
		<ResponsiveContainer width="100%" height={300}>
			<LineChart data={data}>
				{/* <Line dot={false} type="linear" dataKey="fitness" stroke="#8884d8" /> */}
				<Line
					dot={false}
					type="monotone"
					dataKey="fitness"
					stroke="#ff7300"
					activeDot={{
						onClick: (_event, payload) => {
							console.log("payload: ", payload);
						}
					}}
				/>
				<XAxis dataKey="genS" />
				<YAxis />
				<Tooltip />
			</LineChart>
		</ResponsiveContainer>
	);

	return renderLineChart;
}

export default FitnessPlot;
