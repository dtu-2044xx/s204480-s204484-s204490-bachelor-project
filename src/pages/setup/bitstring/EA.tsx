/** File primarily written by Gustav (s204490)
 *  Styling by Mathias (s204480)
 *  Turn off computation page updating feature added by Peter (s204484)
 */
import {Stack, NumberInput, Select, Grid, TextInput, Checkbox, Button} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useEffect, useState} from "react";
import type {BenchFileData, EABitsSetup, KSFileData, TSPFileData} from "../../../rustTypes";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import {
	convertTimeLimit,
	crossoverFunctions,
	mutationFunctions,
	premadeBitstringFiles,
	bitstringProblems
} from "../../../functions";
import FilePicker from "../../../components/FilePicker";
import {type Settings} from "../../SettingsPage";

export default function SetupBitstringEA(settings: Settings): JSX.Element {
	// Default values
	const defaultMu = 1;
	const defaultLambda = 1;
	const defaultMutationFunc = mutationFunctions[0].value;
	const defaultMutationProbability = 0;
	const defaultCrossoverFunc = crossoverFunctions[0].value;
	const defaultAmountOfRuns = 1;
	const defaultFilePath = "test.ks";
	const defaultProblem = bitstringProblems.ks;
	const defaultGenCount = 2_000;
	const defaultTimeLimit = 0;
	const defaultFitnessLimit = 0;
	const defaultChangeLimit = 0;
	const defaultIsPlusEA = true;
	const dirBitLib = "BitLib/";
	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(true);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Determines if the data of the run should be shown in real time or when the run is finished */
	const [turnOffComputationPage, setTurnOffComputationPage] = useState<boolean>(false);
	/** Name of the chosen premade problem file */
	const [premadeFile, setPremadeFile] = useState<string | null>(null);
	/** If a file was uploaded it is stored here */
	const [fileDataIn, setFileDataIn] = useState<KSFileData | TSPFileData | BenchFileData>();
	/** Determines if a precomputed file was uploaded */
	const [preComputed, setPreComputed] = useState<boolean>(false);
	/* Object for containing all of the user's parameters. It is sent to the backend */
	const [setupObj, setSetupObj] = useState<EABitsSetup>({
		mu: defaultMu,
		lambda: defaultLambda,
		bitstrSize: 0,
		fitnessFunc: "",
		mutationFunc: defaultMutationFunc,
		mutationProbability: defaultMutationProbability,
		amountOfRuns: defaultAmountOfRuns,
		path: dirBitLib + defaultFilePath,
		problemType: defaultProblem,
		changeLimit: defaultChangeLimit,
		fitnessLimit: defaultFitnessLimit,
		genCount: defaultGenCount,
		timeLimit: defaultTimeLimit,
		isPlusEa: defaultIsPlusEA,
		crossoverFunc: defaultCrossoverFunc
	});

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "EA Bitstring Setup",
		footer: {
			message: [{text: validityLabel}]
		},
		backTo: "/SetupBitstringEA",
		aside: {
			data: Object.entries(setupObj).map((element) => {
				return {description: element[0], value: element[1]};
			})
		},
		asideExtra: (
			<Stack>
				<Checkbox
					id="turnOffComputationPage"
					disabled={preComputed}
					label="Turn off computation page"
					checked={turnOffComputationPage}
					onChange={(event) => {
						setTurnOffComputationPage(event.currentTarget.checked);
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
										"ws://" + settings.settingsParam.centralIp
									);

									ws.onopen = () => {
										ws.send(
											'{"SetupObj":{"BitsSetup":{"EABitsSetup":' +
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
				: startEA,
			link:
				setupObj.amountOfRuns > 1 && !preComputed
					? "/ComputationMultiple"
					: "/Computation" + String(setupObj.problemType.toUpperCase()),
			state: {fileDataIn, turnOffComputationPage, type: "Bitstring"},
			problem: setupObj.problemType,
			preComputed
		}
	});

	/* When called it starts the EA computation with the user's parameters. */
	function startEA(): void {
		invoke("setup_bit_ea", {setup: setupObj})
			.then(() => {
				console.log("Successfully sent EA benchmark request to backend.");
			})
			.catch(() => {
				console.log("Failed to send EA benchmark request to backend.");
			});
	}

	/* Sets the validInput and validityLabel variables to what is appropiate, depending on the user's current input */
	function checkInput(): void {
		if (!((setupObj.problemType as bitstringProblems) in bitstringProblems)) {
			setValidInput(false);
			setValidityLabel(
				"You have choosen a problem that is not supported for this bitstring algorithm"
			);
		} else if (setupObj.timeLimit === -1) {
			setValidInput(false);
			setValidityLabel("That is not a valid time limit.");
		} else if (
			setupObj.mutationFunc === "EqualDistFlipImproved" &&
			(setupObj.mu !== 1 || setupObj.lambda !== 1)
		) {
			setValidInput(false);
			setValidityLabel("Improved Equal Distribution Flipping only works for (1 + 1) EA");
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
		} else if (
			setupObj.crossoverFunc !== "none" &&
			setupObj.mu !== undefined &&
			setupObj.mu < 2
		) {
			setValidInput(false);
			setValidityLabel("To use crossover, a population size of at least 2 is required.");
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
					<TextWithTooltip label="Premade files" info="Premade bitstring problem files" />
				}
				placeholder={setupObj.path.slice(
					setupObj.path.lastIndexOf("/") + 1,
					setupObj.path.lastIndexOf(".")
				)}
				data={premadeBitstringFiles}
				onChange={(val: string) => {
					setPremadeFile(val);
					setPreComputed(false);
					setSetupObj({
						...setupObj,
						path: dirBitLib + val ?? defaultFilePath,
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
						// label="Generation count"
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
						id="mu"
						disabled={preComputed}
						label={<TextWithTooltip label="µ (mu)" info="Population size." />}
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
						disabled={preComputed}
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
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Mutation function"
								info="Function used for mutating offspring"
							/>
						}
						placeholder={defaultMutationFunc}
						data={[mutationFunctions[0], mutationFunctions[1], mutationFunctions[2]]}
						onChange={(val: string) => {
							setSetupObj({...setupObj, mutationFunc: val ?? defaultMutationFunc});
						}}
						searchable
						nothingFound="That function was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="mutatationProbability"
						disabled={
							setupObj.mutationFunc !== mutationFunctions[0].value &&
							setupObj.mutationFunc !== mutationFunctions[1].value
						}
						label={
							<TextWithTooltip
								label="Mutation Probability"
								info={`Probability of flipping each bit. Only used with "${
									mutationFunctions[0].label === undefined
										? mutationFunctions[0].value
										: mutationFunctions[0].label
								}" and "${
									mutationFunctions[1].label === undefined
										? mutationFunctions[1].value
										: mutationFunctions[1].label
								}"`}
								important="0 sets it to default."
							/>
						}
						placeholder={String(defaultMutationProbability)}
						min={0}
						max={1}
						precision={3}
						onChange={(val: number) => {
							setSetupObj({
								...setupObj,
								mutationProbability: val ?? defaultMutationProbability
							});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="crossoverMethod"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Crossover function"
								info="Function used for mixing parents to create offspring"
							/>
						}
						placeholder={defaultCrossoverFunc}
						data={[crossoverFunctions[0], crossoverFunctions[1]]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								crossoverFunc: val ?? defaultCrossoverFunc
							});
						}}
						searchable
						nothingFound="That function was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="numberOfRuns"
						disabled={preComputed}
						hideControls
						label={
							<TextWithTooltip
								label="Amount of Runs"
								info="The amount of times to run these configurations concurrently."
							/>
						}
						placeholder={String(defaultAmountOfRuns)}
						min={1}
						onChange={(val: number) => {
							setSetupObj({...setupObj, amountOfRuns: val ?? defaultAmountOfRuns});
						}}
					/>
				</Grid.Col>
			</Grid>
		</Stack>
	);
}
