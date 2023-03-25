import {Stack} from "@mantine/core";
import {appShellPropsSetter} from "../../../components/AppShellProps";

export default function SetupPermutationACO(): JSX.Element {
	appShellPropsSetter({
		headerText: "ACO Permutation Setup",
		backTo: "/",
		hide: {burger: false, startComputation: true, navBar: false, BackToSetup: true}
	});
	return <Stack></Stack>;
}
