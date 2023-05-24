import {NumberInput, Select, Stack, TextInput, Grid, Checkbox, Button} from "@mantine/core";
import {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import type {EAPermSetup} from "../../../rustTypes";
import FilePicker from "../../../components/FilePicker";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import {
	convertTimeLimit,
	crossoverMethods,
	mutationMethods,
	premadeFiles
} from "../../../functions";
import {permutationProblems} from "../../../interfaces";
import {type FileData} from "../../computation/TSP";

export default function SetupPermutationEA(): JSX.Element {
	// Default values
	const defaultGenCount = 2_000;
	const defaultMu = 1;
	const defaultLambda = 1;
	const defaultMutateMethod = mutationMethods[4].value;
	const defaultCrossoverMethod = crossoverMethods[0].value;
	const defaultIsPlusEA = true;
	const defaultTimeLimit = 0;
	const defaultFitnessLimit = 0;
	const defaultChangeLimit = 0;
	const defaultFilePath = "eil51.tsp";
	const defaultClusterComputation = false;
	const defaultAmountOfRuns = 1;
	const defaultProblem = permutationProblems.tsp;
	const defaultDeterministicSearch = false;
	const dirPermLib = "PermLib/";

	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(true);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Determines if the computation should be local or on a cluster */
	const [clusterComputation, setClusterComputation] =
		useState<boolean>(defaultClusterComputation);
	/* Determines if the data of the run should be shown in real time or when the run is finished */
	const [turnOffComputationPage, setTurnOffComputationPage] = useState<boolean>(false);
	const [premadeFile, setPremadeFile] = useState<string | null>(null);
	const [fileDataIn, setJSON] = useState<JSON>();

	// Object for containing all of the user's parameters
	const [setupObj, setSetupObj] = useState<EAPermSetup>({
		filePath: dirPermLib + defaultFilePath,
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

	const preComputed = setupObj.problemType === "json";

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
			start: preComputed ? () => {} : startPermEA,
			link:
				setupObj.amountOfRuns > 1 && !preComputed
					? "/ComputationPermMultiple"
					: "/Computation" + String(setupObj.problemType.toUpperCase()),
			state: {fileDataIn, turnOffComputationPage},
			problem: setupObj.problemType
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
		if (!((setupObj.problemType as permutationProblems) in permutationProblems)) {
			setValidInput(false);
			setValidityLabel(
				"You have choosen a problem that is not supported for this permutation algorithm"
			);
		} else if (
			setupObj.genCount === 0 &&
			setupObj.timeLimit === 0 &&
			setupObj.changeLimit === 0
		) {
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
							"A connection to the cluster could not be made. Make sure it is online and that the correct IP address is being used."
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
				setJSON={setJSON}
			/>
			<Select
				value={premadeFile}
				id="ressourceFileSelect"
				label={
					<TextWithTooltip
						text="Premade files"
						info="Premade permutation problem files. It includes TSPLib"
					/>
				}
				placeholder={setupObj.filePath.slice(
					setupObj.filePath.lastIndexOf("/") + 1,
					setupObj.filePath.lastIndexOf(".")
				)}
				data={premadeFiles}
				onChange={(val: string) => {
					setPremadeFile(val);
					setSetupObj({
						...setupObj,
						filePath: dirPermLib + val ?? defaultFilePath,
						problemType: val.replace(/^.*\./, "")
					});
					const filePickerText: HTMLElement | null =
						document.querySelector("#filePickerText");
					filePickerText && (filePickerText.innerHTML = "Choose Problem");

					const filePickerAlert: HTMLElement | null =
						document.querySelector("#filePickerAlert");
					filePickerAlert?.setAttribute("hidden", "true");
				}}
				searchable
				nothingFound="That file was not found"
			/>
			<Grid>
				<Grid.Col md={6}>
					<NumberInput
						id="genCount"
						disabled={preComputed}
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
						disabled={preComputed}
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
						disabled={preComputed}
						label={
							<TextWithTooltip
								text="Desired fitness value"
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
						disabled={preComputed}
						label={
							<TextWithTooltip
								text="Limit without change"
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
						disabled={preComputed}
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
						disabled={preComputed}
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
						disabled={preComputed}
						label={
							<TextWithTooltip
								text="Mutation method"
								info="Method used for mutating offspring"
							/>
						}
						placeholder={defaultMutateMethod}
						data={[
							mutationMethods[3],
							mutationMethods[4],
							mutationMethods[5],
							mutationMethods[6],
							mutationMethods[7]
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
						disabled={preComputed}
						label={
							<TextWithTooltip
								text="Crossover method"
								info="Method used for mixing parents to create offspring"
							/>
						}
						placeholder={defaultCrossoverMethod}
						data={[crossoverMethods[0], crossoverMethods[2], crossoverMethods[3]]}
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
						disabled={preComputed}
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
					<NumberInput
						id="numberOfRuns"
						disabled={preComputed}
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
						id="deterministicSearch"
						label={
							<TextWithTooltip
								text="Local Search"
								info="Whether or not deterministic, local search should be done after reaching an end condition."
							/>
						}
						checked={setupObj.deterministicSearch}
						onChange={(event) => {
							setSetupObj({
								...setupObj,
								deterministicSearch: event.currentTarget.checked
							});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Checkbox
						id="turnOffComputationPage"
						label="Turn off computation page"
						checked={turnOffComputationPage}
						onChange={(event) => {
							setTurnOffComputationPage(event.currentTarget.checked);
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Checkbox
						disabled={preComputed || setupObj.amountOfRuns > 1}
						id="clusterComputation"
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
				<Grid.Col md={6}>
					<Button
						onClick={() => {
							const ws = new WebSocket("ws://127.0.0.1:5556");

							ws.onopen = () => {
								// eslint-disable-next-line @typescript-eslint/quotes
								ws.send('{"EAPermSetup":' + JSON.stringify(setupObj) + "}");
								console.log("Sent setup");
							};

							ws.onmessage = (event) => {
								try {
									const json: FileData = JSON.parse(event.data);
									console.log(json);
								} catch (err) {}
							};
						}}
					>
						Send to cluster
					</Button>
				</Grid.Col>
			</Grid>
		</Stack>
	);
}
