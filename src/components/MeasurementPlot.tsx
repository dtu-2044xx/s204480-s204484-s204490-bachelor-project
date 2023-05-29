/** File written by Mathias (s204480) */
import {LineChart, Line, Tooltip, XAxis, YAxis, ResponsiveContainer} from "recharts";
import {type DataPoint} from "../rustTypes";

/* A method for updating the computation statistics is passed as a prop */
interface props {
	data: DataPoint[];
	setHisGen?: React.Dispatch<React.SetStateAction<number>>;
	className?: string;
}

function MeasurementPlot({data, setHisGen = () => {}, className}: props): JSX.Element {
	/* ReChart component */
	const renderLineChart = (
		<div className={className}>
			<ResponsiveContainer>
				<LineChart
					data={data}
					// When moving the mouse along the graph, the index of the solution the cursor is hovering is given to setHisGen, which can be used in the computation page for e.g. visualizing a specific solution
					onMouseMove={(data) => {
						if (data?.activePayload && data.activePayload.length > 0) {
							setHisGen?.(data.activePayload[0].payload.xAxis);
						}
					}}
					onMouseLeave={() => {
						setHisGen?.(-1);
					}}
				>
					{/* <Line dot={false} type="linear" dataKey="fitness" stroke="#8884d8" /> */}
					<Line dot={false} type="monotone" dataKey="measurement" stroke="#ff7300" />
					<XAxis dataKey="xAxis" />
					<YAxis />
					<Tooltip />
				</LineChart>
			</ResponsiveContainer>
		</div>
	);

	return renderLineChart;
}

export default MeasurementPlot;
