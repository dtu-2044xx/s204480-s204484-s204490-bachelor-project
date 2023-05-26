/** Primarily written by Mathias (s204480) */
import {Button, Stack} from "@mantine/core";
import {appShellPropsSetter} from "../components/AppShellProps";
import FilePicker from "../components/FilePicker";
import {useState} from "react";
import {Link} from "react-router-dom";
import {permutationProblems} from "../functions";
import type {BenchFileData, KSFileData, TSPFileData} from "../rustTypes";
import TSPMaker from "../components/TSPMaker";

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
		<Stack id="start-page" style={{height: "100%"}}>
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
			<TSPMaker />
		</Stack>
	);
}


