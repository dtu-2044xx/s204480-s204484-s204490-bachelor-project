import {Stack} from "@mantine/core";
import {appShellPropsSetter} from "../../../components/AppShellProps";

export default function SetupPermutationACO(): JSX.Element {
	appShellPropsSetter({headerText: "ACO Permutation Setup", footerText: "", backTo: ""});
	return <Stack></Stack>;
}
