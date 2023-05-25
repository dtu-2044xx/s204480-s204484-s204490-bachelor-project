import {LineChart, Line, Tooltip, XAxis, YAxis, ResponsiveContainer} from "recharts";
import type {data_point} from "../interfaces";

/* A method for updating the computation statistics is passed as a prop */
interface props {
	data: data_point[];
	setHisGen?: React.Dispatch<React.SetStateAction<number>>;
}

function FitnessPlot({data, setHisGen = () => {}}: props): JSX.Element {
	/* ReChart component */
	const renderLineChart = (
		<ResponsiveContainer width="100%" height="95%">
			<LineChart
				data={data}
				onMouseMove={(data) => {
					if (data?.activePayload && data.activePayload.length > 0) {
						setHisGen?.(data.activePayload[0].payload.genS);
					}
				}}
				onMouseLeave={() => {
					setHisGen?.(-1);
				}}
			>
				{/* <Line dot={false} type="linear" dataKey="fitness" stroke="#8884d8" /> */}
				<Line dot={false} type="monotone" dataKey="fitness" stroke="#ff7300" />
				<XAxis dataKey="genS" />
				<YAxis />
				<Tooltip />
			</LineChart>
		</ResponsiveContainer>
	);

	return renderLineChart;
}

export default FitnessPlot;
