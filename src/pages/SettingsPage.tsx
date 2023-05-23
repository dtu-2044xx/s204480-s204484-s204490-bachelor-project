import {useState} from "react";
import {appShellPropsSetter} from "../components/AppShellProps";
import {Button, Select, Stack, TextInput} from "@mantine/core";
// import {invoke} from "@tauri-apps/api/tauri";
import {ValidateIPaddress} from "../functions";
import axios from "axios";

export interface SettingsParam {
	color?: string;
	hotKeys?: string;
	centralIp: string;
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
				label="Central cluster node ip address"
				defaultValue={settings.settingsParam.centralIp}
				onChange={(event) => {
					settings.setSettings({
						color: settings.settingsParam.color,
						centralIp: event.currentTarget.value
					});
				}}
				error={validIp}
				rightSection={
					<Button
						onClick={() => {
							const valid = ValidateIPaddress(settings.settingsParam.centralIp);
							if (valid === "") {
								setValidIp("");
								// invoke("set_central_ip", {ip: settings.settingsParam.centralIp})
								axios
									.post<string>(
										"http://127.0.0.1:8000/setup_perm_ea",
										settings.settingsParam.centralIp
									)
									.then(() => {
										console.log("Successfully changed the ip.");
									})
									.catch(() => {
										console.log("Failed to change the ip.");
									});
							} else {
								setValidIp(valid);
							}
						}}
					>
						Set
					</Button>
				}
			/>
		</Stack>
	);
}
