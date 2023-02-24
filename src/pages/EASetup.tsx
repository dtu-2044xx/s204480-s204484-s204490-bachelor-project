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

/* Interface for the data the backend needs to start an EA computation */
interface EASetupObj {
	/* The amount of generations to create */
	genCount: number | undefined;
	/* The size of the starting population */
	mu: number | undefined;
	/* The amount of offspring to make */
	lambda: number | undefined;
	/* The mutation method that should be used, can be none */
	mutateMethod: string | null | undefined;
	/* The cross-over method thaat should be used, can be none */
	crossMethod: string | null | undefined;
	/* The type of EA that should be used */
	eaType: string;
	/* A CPU time limit that, when reached, stops the computation. Can be disabled */
	timeLimit: number;
	/* A a fitness value that, when reached, stops the computation. Can be disabled */
	fitnessLimit: number;
	/* If a certain amount of generations does not change the best solution, then stop the computation. Can be disabled */
	changeLimit: number;
}

export default function EASetup(): JSX.Element {
	const [genCount, setGenCount] = useState<number>();
	const [mu, setMu] = useState<number>();
	const [lambda, setLambda] = useState<number>();
	const [mutateMethod, setMutateMethod] = useState<string | null>();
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

	/* Object for containing all of the user's parameters */
	const setupObj: EASetupObj = {
		genCount,
		mu,
		lambda,
		mutateMethod,
		crossMethod,
		eaType,
		timeLimit,
		fitnessLimit,
		changeLimit
	};

	function startEA(): void {
		invoke("setup_ea", {setup: setupObj})
			.then(() => {
				console.log("sent");
			})
			.catch(() => {
				console.log("failed");
			});
	}

	/* Sets the validInput and validityLabel variables to what is appropiate, depending on the user's current input */
	function checkInput(): void {
		if (setupObj.genCount === undefined) {
			setValidInput(false);
			setValidityLabel("A generation count must be given.");
		} else if (setupObj.mu === undefined) {
			setValidInput(false);
			setValidityLabel("A µ (mu) value must be given.");
		} else if (setupObj.lambda === undefined) {
			setValidInput(false);
			setValidityLabel("A λ (lambda) value must be given.");
		} else if (setupObj.mutateMethod === undefined) {
			setValidInput(false);
			setValidityLabel("A mutation method must be selected.");
		} else if (setupObj.crossMethod === undefined) {
			setValidInput(false);
			setValidityLabel("A cross-over method must be selected.");
		} else if (
			setupObj.mutateMethod === "none" &&
			setupObj.crossMethod === "none"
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
