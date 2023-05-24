import {Button, Stack} from "@mantine/core";
import {appShellPropsSetter} from "../components/AppShellProps";
// import FilePicker from "../components/FilePicker";
// import {useState} from "react";
import {Link} from "react-router-dom";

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

	/* const [JSON, setJSON] = useState<JSON>();
	const [problem, setProblem] = useState<string>(""); */

	return (
		<Stack>
			{/* <FilePicker setJSON={setJSON} setProblem={setProblem} /> */}
			<Button<typeof Link>
				to="/ComputationTSP"
				state={{fileDataIn: JSON}}
				component={Link}
				/* disabled={problem !== "json"} */
			>
				GO
			</Button>
		</Stack>
	);
}
