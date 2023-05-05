import {appShellPropsSetter} from "../components/AppShellProps";
import {Select} from "@mantine/core";

export interface SettingsParam {
	color?: string;
	hotKeys?: string;
}

interface Settings {
	setSettings: (val: SettingsParam | ((prevState: SettingsParam) => SettingsParam)) => void;
	settingsParam: SettingsParam;
}

export default function SettingsPage(settings: Settings): JSX.Element {
	appShellPropsSetter({
		headerText: "Settings",
		hide: {
			burger: false,
			activeNav: true,
			startComputation: true,
			navBar: false,
			BackToSetup: true
		}
	});

	return (
		<Select
			label="Color"
			defaultValue={settings.settingsParam.color}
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
				settings.setSettings({color});
			}}
		/>
	);
}
