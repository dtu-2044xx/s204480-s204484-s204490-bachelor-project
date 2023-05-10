import {NumberInput, Select, Stack, TextInput, Grid, Checkbox} from "@mantine/core";
import {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import type {EAPermSetup} from "../../../rustTypes";
import FilePicker from "../../../components/FilePicker";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import {convertTimeLimit} from "../../../functions";

export default function SetupPermutationEA(): JSX.Element {
	// Default values
	const defaultGenCount = 2_000;
	const defaultMu = 1;
	const defaultLambda = 1;
	const defaultMutateMethod = "2-opt";
	const defaultCrossoverMethod = "none";
	const defaultIsPlusEA = true;
	const defaultTimeLimit = 0;
	const defaultFitnessLimit = 0;
	const defaultChangeLimit = 0;
	const defaultFilePath = "eil51.tsp";
	const defaultClusterComputation = false;
	const defaultAmountOfRuns = 1;
	const defaultProblem = "tsp";
	const defaultDeterministicSearch = false;
	const dirTSPLib = "TSPLib/";

	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(true);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Determines if the computation should be local or on a cluster */
	const [clusterComputation, setClusterComputation] =
		useState<boolean>(defaultClusterComputation);
	const [premadeFile, setPremadeFile] = useState<string | null>(null);

	// Object for containing all of the user's parameters
	const [setupObj, setSetupObj] = useState<EAPermSetup>({
		filePath: dirTSPLib + defaultFilePath,
		genCount: defaultGenCount,
		mu: defaultMu,
		lambda: defaultLambda,
		mutateMethod: defaultMutateMethod,
		crossMethod: defaultCrossoverMethod,
		isPlusEa: defaultIsPlusEA,
		timeLimit: defaultTimeLimit,
		fitnessLimit: defaultFitnessLimit,
		changeLimit: defaultChangeLimit,
		clusterComputation: defaultClusterComputation,
		deterministicSearch: defaultDeterministicSearch,
		amountOfRuns: defaultAmountOfRuns,
		problemType: defaultProblem
	});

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
		} else if (!setupObj.isPlusEa && setupObj.mu > setupObj.lambda) {
			setValidInput(false);
			setValidityLabel(
				"The amount of offspring cannot be smaller than the population for (µ, λ) EA."
			);
		} else if (setupObj.crossMethod === "position") {
			setValidInput(false);
			setValidityLabel(
				"Position based crossover has not been implemented yet, so please choose another crossover method."
			);
		} else if (setupObj.clusterComputation) {
			invoke<boolean>("check_cluster_status")
				.then((clusterReady) => {
					if (!clusterReady) {
						setValidInput(false);
						setValidityLabel(
							"A connection to the cluster could not be made. Make sure it is online."
						);
					}
				})
				.catch((err) => {
					console.log("Failed to check status of cluster: ", err);
				});
		} else {
			setValidInput(true);
			setValidityLabel("");
		}
	}

	/* Checks the input everytime the user changes it */
	useEffect(() => {
		checkInput();
	}, [setupObj]);

	/* The HTML for the page */
	return (
		<Stack className="page">
			<FilePicker
				buttonText="Choose Problem"
				setFilePath={(val: string) => {
					setSetupObj((previousSetupObj) => ({...previousSetupObj, filePath: val}));
				}}
				setProblem={(val: string) => {
					setSetupObj((previousSetupObj) => ({...previousSetupObj, problemType: val}));
				}}
				defaultFilePath={defaultFilePath}
				SetRessourceFileSelect={setPremadeFile}
			/>
			<Select
				value={premadeFile}
				id="ressourceFileSelect"
				label={
					<TextWithTooltip text="Premade files" info="Premade TSP files from TSPLib" />
				}
				placeholder={setupObj.filePath.slice(
					setupObj.filePath.lastIndexOf("/") + 1,
					setupObj.filePath.lastIndexOf(".")
				)}
				data={[
					{value: "a280.tsp", label: "a280"},
					{value: "berlin52.tsp", label: "berlin52"},
					{value: "bier127.tsp", label: "bier127"},
					{value: "brd14051.tsp", label: "brd14051"},
					{value: "ch130.tsp", label: "ch130"},
					{value: "ch150.tsp", label: "ch150"},
					{value: "d1291.tsp", label: "d1291"},
					{value: "d15112.tsp", label: "d15112"},
					{value: "d1655.tsp", label: "d1655"},
					{value: "d18512.tsp", label: "d18512"},
					{value: "d198.tsp", label: "d198"},
					{value: "d2103.tsp", label: "d2103"},
					{value: "d493.tsp", label: "d493"},
					{value: "d657.tsp", label: "d657"},
					{value: "eil101.tsp", label: "eil101"},
					{value: "eil51.tsp", label: "eil51"},
					{value: "eil76.tsp", label: "eil76"},
					{value: "fl1400.tsp", label: "fl1400"},
					{value: "fl1577.tsp", label: "fl1577"},
					{value: "fl3795.tsp", label: "fl3795"},
					{value: "fl417.tsp", label: "fl417"},
					{value: "fnl4461.tsp", label: "fnl4461"},
					{value: "gil262.tsp", label: "gil262"},
					{value: "kroA100.tsp", label: "kroA100"},
					{value: "kroA150.tsp", label: "kroA150"},
					{value: "kroA200.tsp", label: "kroA200"},
					{value: "kroB100.tsp", label: "kroB100"},
					{value: "kroB150.tsp", label: "kroB150"},
					{value: "kroB200.tsp", label: "kroB200"},
					{value: "kroC100.tsp", label: "kroC100"},
					{value: "kroD100.tsp", label: "kroD100"},
					{value: "kroE100.tsp", label: "kroE100"},
					{value: "lin105.tsp", label: "lin105"},
					{value: "lin318.tsp", label: "lin318"},
					{value: "linhp318.tsp", label: "linhp318"},
					{value: "nrw1379.tsp", label: "nrw1379"},
					{value: "p654.tsp", label: "p654"},
					{value: "pcb1173.tsp", label: "pcb1173"},
					{value: "pcb3038.tsp", label: "pcb3038"},
					{value: "pcb442.tsp", label: "pcb442"},
					{value: "pr1002.tsp", label: "pr1002"},
					{value: "pr107.tsp", label: "pr107"},
					{value: "pr124.tsp", label: "pr124"},
					{value: "pr136.tsp", label: "pr136"},
					{value: "pr144.tsp", label: "pr144"},
					{value: "pr152.tsp", label: "pr152"},
					{value: "pr226.tsp", label: "pr226"},
					{value: "pr2392.tsp", label: "pr2392"},
					{value: "pr264.tsp", label: "pr264"},
					{value: "pr299.tsp", label: "pr299"},
					{value: "pr439.tsp", label: "pr439"},
					{value: "pr76.tsp", label: "pr76"},
					{value: "rat195.tsp", label: "rat195"},
					{value: "rat575.tsp", label: "rat575"},
					{value: "rat783.tsp", label: "rat783"},
					{value: "rat99.tsp", label: "rat99"},
					{value: "rd100.tsp", label: "rd100"},
					{value: "rd400.tsp", label: "rd400"},
					{value: "rl11849.tsp", label: "rl11849"},
					{value: "rl1304.tsp", label: "rl1304"},
					{value: "rl1323.tsp", label: "rl1323"},
					{value: "rl1889.tsp", label: "rl1889"},
					{value: "rl5915.tsp", label: "rl5915"},
					{value: "rl5934.tsp", label: "rl5934"},
					{value: "st70.tsp", label: "st70"},
					{value: "ts225.tsp", label: "ts225"},
					{value: "tsp225.tsp", label: "tsp225"},
					{value: "u1060.tsp", label: "u1060"},
					{value: "u1432.tsp", label: "u1432"},
					{value: "u159.tsp", label: "u159"},
					{value: "u1817.tsp", label: "u1817"},
					{value: "u2152.tsp", label: "u2152"},
					{value: "u2319.tsp", label: "u2319"},
					{value: "u574.tsp", label: "u574"},
					{value: "u724.tsp", label: "u724"},
					{value: "usa13509.tsp", label: "usa13509"},
					{value: "vm1084.tsp", label: "vm1084"},
					{value: "vm1748.tsp", label: "vm1748"}
				]}
				onChange={(val: string) => {
					setPremadeFile(val);

					setSetupObj({...setupObj, filePath: dirTSPLib + val ?? defaultFilePath});
					const filePickerText: HTMLElement | null =
						document.querySelector("#filePickerText");
					filePickerText && (filePickerText.innerHTML = "Choose Problem");

					const filePickerAlert: HTMLElement | null =
						document.querySelector("#filePickerAlert");
					filePickerAlert?.setAttribute("hidden", "true");
				}}
				searchable
				nothingFound="That method was not found"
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
							setSetupObj({...setupObj, genCount: val ?? defaultGenCount});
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
							setSetupObj({...setupObj, fitnessLimit: val ?? defaultFitnessLimit});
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
							setSetupObj({...setupObj, changeLimit: val ?? defaultChangeLimit});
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
							setSetupObj({...setupObj, mu: val ?? defaultMu});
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
							setSetupObj({...setupObj, lambda: val ?? defaultLambda});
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
							{value: "2-opt", label: "2-opt"},
							{
								value: "Deterministic Local Search",
								label: "Deterministic, local search"
							},
							{value: "exchange", label: "Exchange"},
							{value: "jump", label: "Jump"}
						]}
						onChange={(val: string) => {
							setSetupObj({...setupObj, mutateMethod: val ?? defaultMutateMethod});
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
							setSetupObj({
								...setupObj,
								crossMethod: val ?? defaultCrossoverMethod
							});
						}}
						searchable
						nothingFound="That method was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="eaType"
						searchable={true}
						label={
							<TextWithTooltip
								text="EA type"
								info="Type of EA determining if parents can be part of following generation."
							/>
						}
						placeholder={defaultIsPlusEA ? "(µ + λ)" : "(µ, λ)"}
						data={[
							{label: "(µ + λ)", value: "+"},
							{label: "(µ, λ)", value: ","}
						]}
						onChange={(val: string) => {
							setSetupObj({...setupObj, isPlusEa: val === "+" ?? defaultIsPlusEA});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="deterministicSearch"
						label={
							<TextWithTooltip
								text="Local Search"
								info="Whether or not deterministic, local search should be done after reaching end condition."
							/>
						}
						placeholder={defaultDeterministicSearch ? "Yes" : "No"}
						data={[
							{value: "Yes", label: "Yes"},
							{value: "No", label: "No"}
						]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								deterministicSearch: val === "Yes" ?? defaultDeterministicSearch
							});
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
								setClusterComputation(false);
								setSetupObj({
									...setupObj,
									clusterComputation: false,
									amountOfRuns: val
								});
							} else {
								setSetupObj({...setupObj, amountOfRuns: val});
							}
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Checkbox
						id="clusterComputation"
						disabled={setupObj.amountOfRuns > 1}
						label="Use cluster computation"
						checked={clusterComputation}
						onChange={(event) => {
							setClusterComputation(event.currentTarget.checked);
							setSetupObj({
								...setupObj,
								clusterComputation: event.currentTarget.checked
							});
						}}
					/>
				</Grid.Col>
			</Grid>
		</Stack>
	);
}
