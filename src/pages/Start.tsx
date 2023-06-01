/** Primarily written by Mathias (s204480) */
import {Button, Stack} from "@mantine/core";
import {appShellPropsSetter} from "../components/AppShellProps";
import FilePicker from "../components/FilePicker";
import {useState} from "react";
import {Link} from "react-router-dom";
import {permutationProblems} from "../functions";
import type {BenchDatafile, KSDatafile, TSPDatafile} from "../rustTypes";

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
	const [datafileIn, setDatafileIn] = useState<TSPDatafile | KSDatafile | BenchDatafile>();

	return (
		<Stack id="start-page" style={{height: "100%"}}>
			<FilePicker
				setJSON={setDatafileIn}
				setProblem={setProblemType}
				setFileIsPreComputed={setPreComputed}
			/>
			<Button<typeof Link>
				to={"/Computation" + problemType.toUpperCase()}
				state={{datafileIn}}
				component={Link}
				disabled={!preComputed}
			>
				GO
			</Button>
		</Stack>
	);
}
