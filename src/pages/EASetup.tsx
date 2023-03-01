import {
	Button,
	MantineProvider,
	NumberInput,
	SegmentedControl,
	Select,
	Title,
	Text,
	Stack
} from "@mantine/core";
import {useEffect, useState} from "react";
import {useNavigate} from "react-router-dom";
import {invoke} from "@tauri-apps/api/tauri";
import type {EASetupObj} from "../interfaces";
import { open } from '@tauri-apps/api/dialog';

export default function EASetup(): JSX.Element {
	const [genCount, setGenCount] = useState<number>();
	const [mu, setMu] = useState<number>();
	const [lambda, setLambda] = useState<number>();
	const [mutateMethod, setMutateMethod] = useState<string>("");
	const [crossMethod, setCrossMethod] = useState<string | null>();
	const [eaType, setEAType] = useState<string>("+");
	const [timeLimit, setTimeLimit] = useState<number>(0);
	const [fitnessLimit, setFitnessLimit] = useState<number>(0);
	const [changeLimit, setChangeLimit] = useState<number>(0);
	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(false);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Used to change the page to render */
	const navigate = useNavigate();

	const [filePath, setFilePath] = useState<string>();

	/* Object for containing all of the user's parameters */
	const setupObj: EASetupObj = {
		file_path: filePath,
		gen_count: genCount,
		mu,
		lambda,
		mutate_method: mutateMethod,
		cross_method: crossMethod,
		ea_type: eaType,
		time_limit: timeLimit,
		fitness_limit: fitnessLimit,
		change_limit: changeLimit
	};

	const getFilepath = async () => {
		try {
			const selectedPath = await open({
				multiple: false,
				title: "Open Text File",
			});
			console.log(selectedPath);
			if (!selectedPath) return;
			setFilePath(selectedPath as string);
		} catch (err) {
			console.log(err);
		}

	}


	/* When called it starts the EA computation with the user's parameters. */
	function startEA(): void {
		console.log(setupObj);
		invoke("setup_ea", {setup: setupObj})
			.then(() => {
				console.log("Successfully sent EA request to backend.");
			})
			.catch(() => {
				console.log("Failed to send EA request to backend.");
			});
	}

	/* Sets the validInput and validityLabel variables to what is appropiate, depending on the user's current input */
	function checkInput(): void {
		if (setupObj.file_path === undefined) {
			setValidInput(false);
			setValidityLabel("A TSP file must be given")
		}else if (setupObj.gen_count === undefined) {
			setValidInput(false);
			setValidityLabel("A generation count must be given.");
		} else if (setupObj.mu === undefined) {
			setValidInput(false);
			setValidityLabel("A µ (mu) value must be given.");
		} else if (setupObj.lambda === undefined) {
			setValidInput(false);
			setValidityLabel("A λ (lambda) value must be given.");
		} else if (setupObj.mutate_method === undefined) {
			setValidInput(false);
			setValidityLabel("A mutation method must be selected.");
		} else if (setupObj.cross_method === undefined) {
			setValidInput(false);
			setValidityLabel("A cross-over method must be selected.");
		} else if (
			setupObj.mutate_method === "none" &&
			setupObj.cross_method === "none"
		) {
			setValidInput(false);
			setValidityLabel(
				"Mutation and cross-over method can not both be none"
			);
		} else {
			setValidInput(true);
			setValidityLabel("The chosen parameters are valid.");
		}
	}

	/* Checks the input everytime the user changes it */
	useEffect(() => {
		checkInput();
	}, [setupObj]);

	/* The HTML for the page */
	return (
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Stack>
				<Title order={1}>EA Setup</Title>

				<button onClick={getFilepath}>Select TSP File</button>

				<NumberInput
					label="Generation count"
					placeholder="How many generations should be created?"
					withAsterisk
					min={0}
					onChange={(val: number) => {
						setGenCount(val);
					}}
				/>
				<NumberInput
					label="CPU timit limit"
					placeholder="A time limit for the computation. 0 or blank disables this limit"
					min={1}
					onChange={(val: number) => {
						setTimeLimit(val);
					}}
				/>
				<NumberInput
					label="Desired fitness value"
					placeholder="Stop computation when a certain fitness value is reached. 0 or blank disables this limit"
					min={1}
					onChange={(val: number) => {
						setFitnessLimit(val);
					}}
				/>
				<NumberInput
					label="Stop if no change is happening"
					placeholder="If the fitness value does not change after X generations, then stop the computation. 0 or blank disables this limit"
					min={0}
					onChange={(val: number) => {
						setChangeLimit(val);
					}}
				/>
				<NumberInput
					label="µ (mu)"
					placeholder="Population size"
					withAsterisk
					min={1}
					onChange={(val: number) => {
						setMu(val);
					}}
				/>
				<NumberInput
					label="λ (lambda)"
					placeholder="Offspring size"
					withAsterisk
					min={1}
					onChange={(val: number) => {
						setLambda(val);
					}}
				/>
				<Select
					label="Mutation method"
					placeholder="Pick which mutation method should be used, if any"
					data={[
						{value: "none", label: "None"},
						{value: "exchange", label: "Exchange"},
						{value: "jump", label: "Jump"}
					]}
					onChange={setMutateMethod}
					searchable
					nothingFound="That method was not found"
					withAsterisk
				/>
				<Select
					label="Crossover method"
					placeholder="Pick which crossover method should be used, if any"
					data={[
						{label: "None", value: "none"},
						{label: "Ordered crossover", value: "Ordered"},
						{label: "Position based crossover", value: "Position"}
					]}
					onChange={setCrossMethod}
					searchable
					nothingFound="That method was not found"
					withAsterisk
				/>
				<SegmentedControl
					data={[
						{label: "(µ+λ)", value: "+"},
						{label: "(µ,λ)", value: ","}
					]}
					onChange={setEAType}
				/>
				<Button
					variant="gradient"
					gradient={{from: "indigo", to: "purple"}}
					onClick={() => {
						startEA();
						navigate("/TSPComputation");
					}}
					disabled={!validInput}
				>
					Start computation
				</Button>
				<Text ta="center">{validityLabel}</Text>
			</Stack>
		</MantineProvider>
	);
}
