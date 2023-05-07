import {
	NumberInput,
	SegmentedControl,
	Select,
	Stack,
	TextInput,
	Grid,
	Checkbox
} from "@mantine/core";
import {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import type {EAPermSetup} from "../../../rustTypes";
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
	const defaultLocalComputation = true;
	const defaultAmountOfRuns = 1;

	// Object for containing all of the user's parameters
	const [setupObj, setSetupObj] = useState<EAPermSetup>({
		filePath: defaultFilePath,
		genCount: defaultGenCount,
		mu: defaultMu,
		lambda: defaultLambda,
		mutateMethod: defaultMutateMethod,
		crossMethod: defaultCrossoverMethod,
		eaType: defaultEAType,
		timeLimit: defaultTimeLimit,
		fitnessLimit: defaultFitnessLimit,
		changeLimit: defaultChangeLimit,
		localComputation: defaultLocalComputation,
		amountOfRuns: defaultAmountOfRuns
	});

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const [filePath, setFilePath] = useState<string>(defaultFilePath);
	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(true);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Determines if the computation should be local or on a cluster */
	const [localComputation, setLocalComputation] = useState<boolean>(true);
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const [problem, setProblem] = useState<string>();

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
		computation: {
			validInput,
			start: startPermEA,
			link: setupObj.amountOfRuns > 1 ? "/ComputationTSPMultiple" : "/ComputationTSP"
		}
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
							setSetupObj({...setupObj, genCount: val});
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
						placeholder={String(defaultTimeLimit)}
						min={1}
						onChange={(event) => {
							const val = event.currentTarget.value;
							let timeLimit: number;
							if (val === "") timeLimit = defaultTimeLimit;
							else timeLimit = convertTimeLimit(val);
							setSetupObj({...setupObj, timeLimit});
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
						placeholder={String(defaultFitnessLimit)}
						min={0}
						onChange={(val: number) => {
							if (val === undefined) val = defaultFitnessLimit;
							setSetupObj({...setupObj, fitnessLimit: val});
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
						placeholder={String(defaultChangeLimit)}
						min={0}
						onChange={(val: number) => {
							if (val === undefined) val = defaultChangeLimit;
							setSetupObj({...setupObj, changeLimit: val});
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
						placeholder={String(defaultMu)}
						min={1}
						onChange={(val: number) => {
							if (val === undefined) val = defaultMu;
							setSetupObj({...setupObj, mu: val});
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
						placeholder={String(defaultLambda)}
						min={1}
						onChange={(val: number) => {
							if (val === undefined) val = defaultLambda;
							setSetupObj({...setupObj, lambda: val});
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
						placeholder={defaultMutateMethod}
						data={[
							{value: "none", label: "None"},
							{value: "2-opt-normal", label: "2-opt-normal"},
							{value: "2-opt-cheats", label: "2-opt-cheats"},
							{value: "exchange", label: "Exchange"},
							{value: "jump", label: "Jump"}
						]}
						onChange={(val: string) => {
							if (val === undefined) val = defaultMutateMethod;
							setSetupObj({...setupObj, mutateMethod: val});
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
						placeholder={defaultCrossoverMethod}
						data={[
							{value: "none", label: "None (clone an individual)"},
							{value: "order", label: "Order crossover"},
							{value: "position", label: "Position based crossover"}
						]}
						onChange={(val: string) => {
							if (val === undefined) val = defaultCrossoverMethod;
							setSetupObj({...setupObj, crossMethod: val});
						}}
						searchable
						nothingFound="That method was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="numberOfRuns"
						label={
							<TextWithTooltip
								text="Amount of Runs"
								info="The amount of times to run these configurations concurrently."
							/>
						}
						placeholder={String(defaultAmountOfRuns)}
						min={1}
						onChange={(val: number) => {
							if (val === undefined) val = defaultAmountOfRuns;
							if (val > 1) {
								setLocalComputation(true);
								setSetupObj({
									...setupObj,
									localComputation: true,
									amountOfRuns: val
								});
							} else {
								setSetupObj({...setupObj, amountOfRuns: val});
							}
						}}
					/>
				</Grid.Col>
			</Grid>
			<SegmentedControl
				id="eaType"
				data={[
					{label: "(µ+λ)", value: "+"},
					{label: "(µ,λ)", value: ","}
				]}
				onChange={(val: string) => {
					if (val === undefined) val = defaultEAType;
					setSetupObj({...setupObj, eaType: val});
				}}
			/>
			<Checkbox
				disabled={setupObj.amountOfRuns > 1}
				label="Use local computation"
				checked={localComputation}
				onChange={(event) => {
					const checked = event.currentTarget.checked;
					invoke<boolean>("check_cluster_status")
						.then((clusterReady) => {
							if (!checked && clusterReady) {
								setLocalComputation(false);
								setSetupObj({
									...setupObj,
									localComputation: false
								});
							} else {
								setLocalComputation(true);
								setSetupObj({
									...setupObj,
									localComputation: true
								});
							}
						})
						.catch((err) => {
							console.log("Failed to check status of cluster: ", err);
						});
				}}
			/>
		</Stack>
	);
}
