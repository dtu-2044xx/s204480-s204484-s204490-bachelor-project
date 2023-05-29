import {NumberInput, Select, Stack, TextInput, Grid, Checkbox, Button} from "@mantine/core";
import {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import type {BenchFileData, KSFileData, MMASPermSetup, TSPFileData} from "../../../rustTypes";
import FilePicker from "../../../components/FilePicker";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import {premadeFiles, permutationProblems, convertTimeLimit} from "../../../functions";
import TSPMaker from "../../../components/TSPMaker";
import {type Settings} from "../../SettingsPage";

export default function SetupPermutationMMAS(settings: Settings): JSX.Element {
	const defaultGenCount = 2_000;
	const defaultEvaporation = 0.5;
	const defaultMMASTypeStr = "Star";
	const defaultAnts = navigator.hardwareConcurrency ?? 4;
	const defaultAlpha = 1;
	const defaultBeta = 1;
	const defaultTimeLimit = 0;
	const defaultFitnessLimit = 0;
	const defaultChangeLimit = 0;
	const defaultFilePath = "eil51.tsp";
	const defaultClusterComputation = false;
	const defaultMaxPhero = 0;
	const defaultMinPhero = 0;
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
	/** Name of the chosen premade problem file */
	const [premadeFile, setPremadeFile] = useState<string | null>(null);
	/** If a file was uploaded it is stored here */
	const [fileDataIn, setFileDataIn] = useState<KSFileData | TSPFileData | BenchFileData>();
	/** Determines if a precomputed file was uploaded */
	const [preComputed, setPreComputed] = useState<boolean>(false);
	/* Object for containing all of the user's parameters. It is sent to the backend */
	const [setupObj, setSetupObj] = useState<MMASPermSetup>({
		filePath: dirPermLib + defaultFilePath,
		genCount: defaultGenCount,
		timeLimit: defaultTimeLimit,
		fitnessLimit: defaultFitnessLimit,
		changeLimit: defaultChangeLimit,
		ants: defaultAnts,
		alpha: defaultAlpha,
		beta: defaultBeta,
		evaporation: defaultEvaporation,
		mmasTypeStr: defaultMMASTypeStr,
		clusterComputation: defaultClusterComputation,
		deterministicSearch: defaultDeterministicSearch,
		maxPhero: defaultMaxPhero,
		minPhero: defaultMinPhero,
		amountOfRuns: defaultAmountOfRuns,
		problemType: defaultProblem
	});

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "MMAS Permutation Setup",
		backTo: "/SetupPermutationMMAS",
		aside: {
			data: Object.entries(setupObj).map((element) => {
				return {description: element[0], value: element[1]};
			})
		},
		asideExtra: (
			<Stack>
				<Checkbox
					disabled={preComputed || setupObj.amountOfRuns > 1}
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
					id="turnOffComputationPage"
					label="Turn off computation page"
					disabled={preComputed}
					checked={turnOffComputationPage}
					onChange={(event) => {
						setTurnOffComputationPage(event.currentTarget.checked);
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
					disabled={preComputed || setupObj.amountOfRuns > 1}
					onClick={() => {
						invoke<boolean>("check_cluster_status")
							.then((clusterReady) => {
								if (!clusterReady) {
									setValidityLabel(
										"Make sure the cluster is online, that the correct IP address is being used and that it has workers connected"
									);
								} else {
									const ws = new WebSocket(
										"ws://" + String(settings.settingsParam.centralIp)
									);

									ws.onopen = () => {
										ws.send(
											'{"SetupObj":{"PermSetup":{"MMASPermSetup":' +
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
			start: preComputed
				? () => {
						console.log(
							"Going to page: ",
							"/Computation" + setupObj.problemType.toUpperCase()
						);
				  }
				: startPermMMAS,
			link:
				setupObj.amountOfRuns > 1 && !preComputed
					? "/ComputationMultiple"
					: "/Computation" + setupObj.problemType.toUpperCase(),
			state: {fileDataIn, turnOffComputationPage, type: "Permutation"},
			problem: setupObj.problemType,
			preComputed
		},
		footer: {message: [{text: validityLabel}]}
	});

	/* When called it starts the MMAS computation with the user's parameters. */
	function startPermMMAS(): void {
		invoke("setup_perm_mmas", {setup: setupObj})
			.then(() => {
				console.log("Successfully started perm MMAS");
			})
			.catch((err) => {
				console.log(err);
			});
	}

	/* Sets the validInput and validityLabel variables to what is appropiate, depending on the user's current parameters */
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
		} else if (setupObj.clusterComputation) {
			invoke<boolean>("check_cluster_status")
				.then((clusterReady) => {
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
		<Stack>
			<FilePicker
				buttonText="Upload problem or precomputed file"
				setFilePath={(val: string) => {
					setSetupObj((previousSetupObj) => ({...previousSetupObj, filePath: val}));
				}}
				setProblem={(val: string) => {
					setSetupObj((previousSetupObj) => ({...previousSetupObj, problemType: val}));
				}}
				defaultFilePath={defaultFilePath}
				SetRessourceFileSelect={setPremadeFile}
				setJSON={setFileDataIn}
				setFileIsPreComputed={setPreComputed}
			/>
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
					setPreComputed(false);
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
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Generation count"
								info="Amount of generations to create before stopping the computaion"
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
						disabled={preComputed}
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
						disabled={preComputed}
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
						id="ants"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Number of ants"
								info="The number of ants that traverse each generation. One for every logical CPU"
							/>
						}
						placeholder={String(defaultAnts)}
						min={1}
						step={1}
						precision={0}
						onChange={(val: number) => {
							setSetupObj({...setupObj, ants: val ?? defaultAnts});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="alpha"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Alpha parameter"
								info="How much the pheromone weight statistically."
							/>
						}
						placeholder={String(defaultAlpha)}
						min={0.01}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							setSetupObj({...setupObj, alpha: val ?? defaultAlpha});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="beta"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Beta parameter"
								info="How much the edge length weight statistically."
							/>
						}
						placeholder={String(defaultBeta)}
						min={0.01}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							setSetupObj({...setupObj, beta: val ?? defaultBeta});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="evaporation"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Evaporation parameter"
								info="How much the pheromone evaporates each generation."
							/>
						}
						placeholder={String(defaultEvaporation)}
						min={0.01}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							setSetupObj({...setupObj, evaporation: val ?? defaultEvaporation});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="mmasType"
						disabled={preComputed}
						label={
							<TextWithTooltip label="MMAS type" info="Which type of MMAS to use" />
						}
						placeholder={defaultMMASTypeStr}
						data={[
							{label: "MMAS*", value: "Star"},
							{label: "MMAS", value: "NonStar"}
						]}
						onChange={(val: string) => {
							setSetupObj({...setupObj, mmasTypeStr: val ?? defaultMMASTypeStr});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="maxPhero"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Maximum pheromone value"
								info="The highest possible pheromone value."
								important="If 0 is given, then the value becomes 1 - 1/(number of nodes)"
							/>
						}
						placeholder={String(defaultMaxPhero)}
						min={0.0}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							if (val === undefined) val = defaultMaxPhero;
							setSetupObj({...setupObj, maxPhero: val});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="minPhero"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Minimum pheromone value"
								info="The lowest possible pheromone value."
								important="If 0 is given, then the value becomes 1/(number of nodes^2)"
							/>
						}
						placeholder={String(defaultMinPhero)}
						min={0.0}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							if (val === undefined) val = defaultMinPhero;
							setSetupObj({...setupObj, minPhero: val});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="numberOfRuns"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Amount of Runs"
								info="The amount of times to run this set of parameters concurrently."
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
			<TSPMaker
				algorithmToRun="setup_perm_mmas"
				setupObj={setupObj}
				validInput={validInput}
			/>
		</Stack>
	);
}
