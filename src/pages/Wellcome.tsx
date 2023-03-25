import {appShellPropsSetter, currentAppShellProps} from "../components/AppShellProps";
import {Select} from "@mantine/core";
import {useState} from "react";

export default function Wellcome(): JSX.Element {
	const [color, setColor] = useState<string | undefined>();

	appShellPropsSetter({
		headerText: "Wellcome",
		hide: {burger: false, startComputation: true, navBar: false, BackToSetup: true},
		color
	});

	return (
		<Select
			label="Color"
			defaultValue={currentAppShellProps.color}
			data={[
				{label: "blue", value: "blue"},
				{label: "cyan", value: "cyan"},
				{label: "dark", value: "dark"},
				{label: "grape", value: "grape"},
				{label: "gray", value: "gray"},
				{label: "green", value: "green"},
				{label: "indigo", value: "indigo"},
				{label: "lime", value: "lime"},
				{label: "orange", value: "orange"},
				{label: "pink", value: "pink"},
				{label: "red", value: "red"},
				{label: "teal", value: "teal"},
				{label: "violet", value: "violet"},
				{label: "yellow", value: "yellow"}
			]}
			searchable
			onChange={(color: string) => {
				setColor(color);
			}}
		/>
	);
}

// grape, gray, green, indigo, lime,orange,pink,red,teal,violet,yellow
