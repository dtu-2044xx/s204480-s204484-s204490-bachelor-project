/** Primarily written by Mathias (s204480) */
import {Button, Stack} from "@mantine/core";
import {appShellPropsSetter} from "../components/AppShellProps";
import FilePicker from "../components/FilePicker";
import {useState} from "react";
import {Link} from "react-router-dom";
import {type TSPFileData} from "./computation/TSP";
import {permutationProblems} from "../functions";
import {type KSFileData} from "./computation/KS";
import {type BenchFileData} from "./computation/Benchmark";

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

	const [problemType, setProblemType] = useState<string>(permutationProblems.tsp);
	const [preComputed, setPreComputed] = useState<boolean>(false);
	const [fileDataIn, setFileDataIn] = useState<TSPFileData | KSFileData | BenchFileData>();

	return (
		<Stack>
			<FilePicker
				setJSON={setFileDataIn}
				setProblem={setProblemType}
				setFileIsPreComputed={setPreComputed}
			/>
			<Button<typeof Link>
				to={"/Computation" + problemType.toUpperCase()}
				state={{fileDataIn}}
				component={Link}
				disabled={!preComputed}
			>
				GO
			</Button>
		</Stack>
	);
}
