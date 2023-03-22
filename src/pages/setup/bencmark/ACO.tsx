import {Stack} from "@mantine/core";
import {appShellPropsSetter} from "../../../components/AppShellProps";

export default function SetupBencmarkACO(): JSX.Element {
	appShellPropsSetter({headerText: "ACO Benchmark Setup", backTo: ""});
	return <Stack></Stack>;
}
