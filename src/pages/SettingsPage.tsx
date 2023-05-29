/** Primarily written by Mathias (s204480)
 *  IP setting added by Gustav (s204490)
 */
import {useState} from "react";
import {appShellPropsSetter} from "../components/AppShellProps";
import {Select, Stack, TextInput} from "@mantine/core";
import {ValidateIPaddress} from "../functions";
import axios from "axios";

export interface SettingsParam {
	color?: string;
	hotKeys?: string;
	centralIp: string;
}

export interface Settings {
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

	const [validIp, setValidIp] = useState<string>(
		ValidateIPaddress(settings.settingsParam.centralIp)
	);

	return (
		<Stack>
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
					settings.setSettings({color, centralIp: settings.settingsParam.centralIp});
				}}
			/>
			<TextInput
				label="Central cluster node ip address. If no error is shown then it was changed successfully"
				defaultValue={settings.settingsParam.centralIp}
				onChange={(event) => {
					const valid = ValidateIPaddress(event.currentTarget.value);
					if (valid === "") {
						setValidIp("");
						axios
							.post("http://127.0.0.1:8000/set_central_ip", event.currentTarget.value)
							.then(() => {
								console.log("Successfully changed the ip.");
							})
							.catch(() => {
								console.log("Failed to change the ip");
							});
						settings.setSettings({
							color: settings.settingsParam.color,
							centralIp: event.currentTarget.value
						});
					} else {
						setValidIp(valid);
					}
				}}
				error={validIp}
			/>
		</Stack>
	);
}
