import {NumberInput, SegmentedControl, Select, Stack, TextInput, Grid} from "@mantine/core";
import {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import type {EAPermSetup} from "../../../RustTypes";
import FilePicker from "../../../components/FilePicker";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";

export default function SetupPermutationEA(): JSX.Element {
	// Default values
	const defaultGenCount = 2_000;
	const defaultMu = 1;
	const defaultLambda = 1;
	const defaultMutateMethod = "2-opt-normal";
	const defaultCrossoverMethod = "none";
	const defaultEAType = "+";
	const defaultTimeLimit = 0;
	const defaultFitnessLimit = 0;
	const defaultChangeLimit = 0;
	const defaultFilePath = "eil51.tsp";
	// Set states
	const [genCount, setGenCount] = useState<number>(defaultGenCount);
	const [mu, setMu] = useState<number>(defaultMu);
	const [lambda, setLambda] = useState<number>(defaultLambda);
	const [mutateMethod, setMutateMethod] = useState<string>(defaultMutateMethod);
	const [crossMethod, setCrossMethod] = useState<string>(defaultCrossoverMethod);
	const [eaType, setEAType] = useState<string>(defaultEAType);
	const [timeLimit, setTimeLimit] = useState<number>(defaultTimeLimit);
	const [fitnessLimit, setFitnessLimit] = useState<number>(defaultFitnessLimit);
	const [changeLimit, setChangeLimit] = useState<number>(defaultChangeLimit);
	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(true);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Used to change the page to render */
	const [filePath, setFilePath] = useState<string>(defaultFilePath);
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const [problem, setProblem] = useState<string>();
	// Object for containing all of the user's parameters
	const setupObj: EAPermSetup = {
		filePath,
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

	appShellPropsSetter({
		headerText: "EA Permutation Setup",
		footer: {
			message: [{text: validityLabel}]
		},
		aside: {
			data: Object.entries(setupObj).map((element) => {
				return {description: element[0], value: element[1]};
			})
		},
		backTo: "/SetupPermutationEA",
		hide: {
			burger: false,
			startComputation: false,
			navBar: false,
			BackToSetup: true
		},
		computation: {validInput, start: startPermEA, link: "/ComputationTSP"}
	});

	/* When called it starts the EA computation with the user's parameters. */
	function startPermEA(): void {
		invoke("setup_perm_ea", {setup: setupObj})
			.then(() => {
				console.log("Successfully started perm EA");
			})
			.catch((err) => {
				console.log(err);
			});
	}

	/* Sets the validInput and validityLabel variables to what is appropiate, depending on the user's current input */
	function checkInput(): void {
		if (setupObj.genCount === 0 && setupObj.timeLimit === 0 && setupObj.changeLimit === 0) {
			setValidInput(false);
			if (setupObj.fitnessLimit === 0) setValidityLabel("An end condition has to be chosen.");
			else
				setValidityLabel(
					"Desired fitness cannot be the only end condition as it might not be possible to reach."
				);
		} else if (setupObj.mutateMethod === "none" && setupObj.crossMethod === "none") {
			setValidInput(false);
			setValidityLabel("Method for mutation and crossover cannot both be none.");
		} else if (
			setupObj.crossMethod !== "none" &&
			setupObj.mu !== undefined &&
			setupObj.mu < 2
		) {
			setValidInput(false);
			setValidityLabel("To use crossover, a population size of at least 2 is required.");
		} else if (setupObj.eaType === "," && setupObj.mu > setupObj.lambda) {
			setValidInput(false);
			setValidityLabel(
				"The amount of offspring cannot be smaller than the population for (µ,λ) EA."
			);
		} else if (setupObj.crossMethod === "position") {
			setValidInput(false);
			setValidityLabel(
				"Position based crossover has not been implemented yet, so please choose another crossover method."
			);
		} else {
			setValidInput(true);
			setValidityLabel("");
		}
	}

	/* Checks the input everytime the user changes it */
	useEffect(() => {
		checkInput();
	}, [setupObj]);

	/**
	 * Takes a string as argument and returns an integer being the amount of seconds specified in the string.
	 * Example inputs: '5s', '1h1m5s'.
	 * Could probably be done in a better way.
	 * Either improve by better handling weird input or make the input field for Time Limit a NumberField again and make the user type in the duration in seconds instead.
	 * Optimally, it should accept solely a number as well (assume it's a duration in seconds)
	 * Currently disregards multiple instances having the same unit of time (ex. '5s10s' would be read as '5s')
	 */
	function convertTimeLimit(val: string): number {
		val = val.replaceAll(/\s/g, "");
		let tmp: string[] | null = val.match(/\d*h/);
		const hours: number = tmp === null ? 0 : parseInt(tmp.toString());
		tmp = val.match(/\d*m/);
		const minutes: number = tmp === null ? 0 : parseInt(tmp.toString());
		tmp = val.match(/\d*s/);
		const seconds: number = tmp === null ? 0 : parseInt(tmp.toString());
		return 3600 * hours + 60 * minutes + seconds;
	}

	/* The HTML for the page */
	return (
		<Stack className="page">
			<FilePicker
				buttonText="Choose Problem"
				setFilePath={setFilePath}
				setProblem={setProblem}
				defaultFilePath={defaultFilePath}
			/>
			<Grid>
				<Grid.Col md={6}>
					<NumberInput
						id="genCount"
						// label="Generation count"
						label={
							<TextWithTooltip
								text="Generation count"
								info="Amount of generations to create before stopping the
								computaion."
								important="0 disables this option"
							/>
						}
						placeholder={String(defaultGenCount)}
						min={0}
						onChange={(val: number) => {
							if (val === undefined) val = defaultGenCount;
							setGenCount(val);
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<TextInput
						id="timeLimit"
						label={
							<TextWithTooltip
								text="Time limit"
								info="Time before stopping the computation."
								important="Leave blank to disable this option."
								example="Examples: '5s', '1h1m5s'."
							/>
						}
						placeholder={String(timeLimit)}
						min={1}
						onChange={(event) => {
							const val = event.currentTarget.value;
							let timeLimit: number;
							if (val === "") timeLimit = defaultTimeLimit;
							else timeLimit = convertTimeLimit(val);
							setTimeLimit(timeLimit);
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="fitnessLimit"
						label={
							<TextWithTooltip
								text="Desired fitness value."
								info="Fitness value to reach to stop the computation."
								important="Leave blank to disable this option."
							/>
						}
						placeholder={String(fitnessLimit)}
						min={0}
						onChange={(val: number) => {
							if (val === undefined) val = defaultFitnessLimit;
							setFitnessLimit(val);
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="changeLimit"
						label={
							<TextWithTooltip
								text="Limit without change."
								info="Amount of generations created without an improvement before stopping the computation."
								important="Leave blank to disable this option."
							/>
						}
						placeholder={String(changeLimit)}
						min={0}
						onChange={(val: number) => {
							if (val === undefined) val = defaultChangeLimit;
							setChangeLimit(val);
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="mu"
						label={
							<TextWithTooltip
								text="Population size ('µ' or 'mu')"
								info="Amount of individuals in the population"
							/>
						}
						placeholder={String(mu)}
						min={1}
						onChange={(val: number) => {
							if (val === undefined) val = defaultMu;
							setMu(val);
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="lambda"
						label={
							<TextWithTooltip
								text="Offspring count ('λ' or 'lambda')"
								info="Amount of offspring created each generation"
							/>
						}
						placeholder={String(lambda)}
						min={1}
						onChange={(val: number) => {
							if (val === undefined) val = defaultLambda;
							setLambda(val);
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="mutateMethod"
						label={
							<TextWithTooltip
								text="Mutation method"
								info="Method used for mutating offspring"
							/>
						}
						placeholder={mutateMethod}
						data={[
							{value: "none", label: "None"},
							{value: "2-opt-normal", label: "2-opt-normal"},
							{value: "2-opt-cheats", label: "2-opt-cheats"},
							{value: "exchange", label: "Exchange"},
							{value: "jump", label: "Jump"}
						]}
						onChange={(val: string) => {
							if (val === undefined) val = defaultMutateMethod;
							setMutateMethod(val);
						}}
						searchable
						nothingFound="That method was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="crossoverMethod"
						label={
							<TextWithTooltip
								text="Crossover method"
								info="Method used for mixing parents to create offspring"
							/>
						}
						placeholder={crossMethod}
						data={[
							{value: "none", label: "None (clone an individual)"},
							{value: "order", label: "Order crossover"},
							{value: "position", label: "Position based crossover"}
						]}
						onChange={(val: string) => {
							if (val === undefined) val = defaultCrossoverMethod;
							setCrossMethod(val);
						}}
						searchable
						nothingFound="That method was not found"
					/>
				</Grid.Col>
			</Grid>
			<SegmentedControl
				id="eaType"
				data={[
					{label: "(µ+λ)", value: "+"},
					{label: "(µ,λ)", value: ","}
				]}
				onChange={setEAType}
			/>
		</Stack>
	);
}
