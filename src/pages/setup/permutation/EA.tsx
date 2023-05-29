/** File primarily written by Peter (s204484)
 *  Styling by Mathias (s204480)
 *  Cluster features add by Gustav (s204490)
 */
import {NumberInput, Select, Stack, TextInput, Grid, Checkbox, Button} from "@mantine/core";
import {useEffect, useState} from "react";
import type {EAPermSetup} from "../../../rustTypes";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import {
	convertTimeLimit,
	crossoverFunctions,
	mutationFunctions,
	premadeFiles,
	permutationProblems
} from "../../../functions";
import {type Settings} from "../../SettingsPage";
import axios from "axios";

export default function SetupPermutationEA(settings: Settings): JSX.Element {
	// Default values
	const defaultGenCount = 2_000;
	const defaultMu = 1;
	const defaultLambda = 1;
	const defaultMutateFunc = mutationFunctions[4].value;
	const defaultCrossoverFunc = crossoverFunctions[0].value;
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
	/** Name of the chosen premade problem file */
	const [premadeFile, setPremadeFile] = useState<string | null>(null);
	/* Object for containing all of the user's parameters. It is sent to the backend */
	const [setupObj, setSetupObj] = useState<EAPermSetup>({
		filePath: dirPermLib + defaultFilePath,
		genCount: defaultGenCount,
		mu: defaultMu,
		lambda: defaultLambda,
		mutateMethod: defaultMutateFunc,
		crossMethod: defaultCrossoverFunc,
		isPlusEa: defaultIsPlusEA,
		timeLimit: defaultTimeLimit,
		fitnessLimit: defaultFitnessLimit,
		changeLimit: defaultChangeLimit,
		clusterComputation: defaultClusterComputation,
		deterministicSearch: defaultDeterministicSearch,
		amountOfRuns: defaultAmountOfRuns,
		problemType: defaultProblem
	});

	/** Gives the app shell the appropiate parameters for this page */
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
		asideExtra: (
			<Stack>
				<Checkbox
					disabled={setupObj.amountOfRuns > 1}
					id="clusterComputation"
					label="Use cluster computation to make solutions"
					checked={clusterComputation}
					onChange={(event) => {
						setClusterComputation(event.currentTarget.checked);
						setSetupObj({
							...setupObj,
							clusterComputation: event.currentTarget.checked
						});
					}}
				/>
				<Checkbox
					id="deterministicSearch"
					label={
						<TextWithTooltip
							label="Local Search"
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
				<Button
					disabled={setupObj.amountOfRuns > 1}
					onClick={() => {
						axios
							.post<boolean>("http://127.0.0.1:8000/check_cluster_status")
							.then((content) => {
								if (!content.data) {
									setValidityLabel(
										"Make sure the cluster is online, that the correct IP address is being used and that it has workers connected"
									);
								} else {
									const ws = new WebSocket(
										"ws://" + String(settings.settingsParam.centralIp)
									);

									ws.onopen = () => {
										ws.send(
											'{"SetupObj":{"PermSetup":{"EAPermSetup":' +
												JSON.stringify(setupObj) +
												"}}}"
										);
									};
									setValidityLabel(
										"Parameters was sent to cluster. The results will be shown in the Results page when its done"
									);
								}
							})
							.catch((err) => {
								console.log("Failed to check status of cluster: ", err);
							});
					}}
				>
					Execute run on cluster
				</Button>
			</Stack>
		),
		backTo: "/SetupPermutationEA",
		hide: {
			burger: false,
			startComputation: false,
			navBar: false,
			BackToSetup: true,
			aside: false,
			asideData: true
		},
		computation: {
			validInput,
			start: startEA,
			link:
				setupObj.amountOfRuns > 1
					? "/ComputationMultiple"
					: "/Computation" + String(setupObj.problemType.toUpperCase()),
			state: {type: "Permutation"},
			problem: setupObj.problemType
		}
	});

	/* When called it starts the EA computation with the user's parameters. */
	function startEA(): void {
		axios
			.post<EAPermSetup>("http://127.0.0.1:8000/setup_perm_ea", setupObj)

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
		} else if (setupObj.timeLimit === -1) {
			setValidInput(false);
			setValidityLabel("That is not a valid time limit.");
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
			setValidityLabel("Function for mutation and crossover cannot both be none.");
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
		} else if (setupObj.clusterComputation) {
			axios
				.post<boolean>("http://127.0.0.1:8000/check_cluster_status")
				.then((content) => {
					const clusterReady = content.data;
					if (!clusterReady) {
						setValidInput(false);
						setValidityLabel(
							"Make sure the cluster is online, that the correct IP address is being used and that it has workers connected"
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
			<Select
				value={premadeFile}
				id="ressourceFileSelect"
				label={
					<TextWithTooltip
						label="Premade files"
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
					filePickerText &&
						(filePickerText.innerHTML = "Upload problem or precomputed file");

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
						label={
							<TextWithTooltip
								label="Generation count"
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
								label="Time limit"
								info="Time before stopping the computation."
								important="Leave blank to disable this option."
								example="Examples: '5', '5s', '1h1m5s'."
							/>
						}
						placeholder={String(defaultTimeLimit)}
						min={1}
						onChange={(event) => {
							const val = event.currentTarget.value;
							let timeLimit: number;
							if (val === "") timeLimit = defaultTimeLimit;
							else {
								const [validTimeLimit, timeLimitInSeconds] = convertTimeLimit(val);
								if (validTimeLimit) {
									timeLimit = timeLimitInSeconds;
								} else {
									timeLimit = -1;
								}
							}
							setSetupObj({...setupObj, timeLimit});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="fitnessLimit"
						label={
							<TextWithTooltip
								label="Desired fitness value"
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
								label="Limit without change"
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
						label={<TextWithTooltip label="µ (mu)" info="Population size." />}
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
						label={<TextWithTooltip label="λ (lambda)" info="Amount of offsprings" />}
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
								label="Mutation function"
								info="Function used for mutating offspring"
							/>
						}
						placeholder={defaultMutateFunc}
						data={[
							mutationFunctions[3],
							mutationFunctions[4],
							mutationFunctions[5],
							mutationFunctions[6],
							mutationFunctions[7]
						]}
						onChange={(val: string) => {
							setSetupObj({...setupObj, mutateMethod: val ?? defaultMutateFunc});
						}}
						searchable
						nothingFound="That function was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="crossoverMethod"
						label={
							<TextWithTooltip
								label="Crossover function"
								info="Function used for mixing parents to create offspring"
							/>
						}
						placeholder={defaultCrossoverFunc}
						data={[crossoverFunctions[0], crossoverFunctions[2]]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								crossMethod: val ?? defaultCrossoverFunc
							});
						}}
						searchable
						nothingFound="That function was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="eaType"
						searchable={true}
						label={
							<TextWithTooltip
								label="EA type"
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
						label={
							<TextWithTooltip
								label="Amount of Runs"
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
			</Grid>
		</Stack>
	);
}
