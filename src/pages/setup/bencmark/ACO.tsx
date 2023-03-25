import {Stack} from "@mantine/core";
import {appShellPropsSetter} from "../../../components/AppShellProps";

export default function SetupBencmarkACO(): JSX.Element {
	appShellPropsSetter({
		headerText: "ACO Benchmark Setup",
		backTo: "SetupBenchmarkACO",
		hide: {burger: false, startComputation: false, navBar: false, BackToSetup: true},
	});
	return <Stack></Stack>;
}
