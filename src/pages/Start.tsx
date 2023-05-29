/** Primarily written by Mathias (s204480) */
import {Stack, Title} from "@mantine/core";
import {appShellPropsSetter} from "../components/AppShellProps";

export default function Start(): JSX.Element {
	appShellPropsSetter({
		headerText: "Welcome to VENOM",
		hide: {
			burger: false,
			activeNav: true,
			startComputation: true,
			navBar: false,
			BackToSetup: true
		}
	});

	return (
		<Stack id="start-page" style={{height: "100%"}}>
			<Title>Welcome to Venom</Title>
		</Stack>
	);
}
