/** File primarily written by Gustav (s204490)
 *  Styling by Mathias (s204480)
 *  Turn off computation page updating feature added by Peter (s204484)
 */
import {Stack, NumberInput, Select, Grid, Checkbox, Button} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useEffect, useState} from "react";
import type {BenchFileData, EABitsSetup, KSFileData, TSPFileData} from "../../../rustTypes";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import {crossoverFunctions, fitnessFunctions, mutationFunctions} from "../../../functions";
import FilePicker from "../../../components/FilePicker";
import {type Settings} from "../../SettingsPage";

export default function SetupBenchmarkEA(settings: Settings): JSX.Element {
	// Default values
	const defaultMu = 1;
	const defaultLambda = 1;
	const defaultBitstrSize = 24;
	const defaultFitnessFunc = fitnessFunctions[0].value;
	const defaultMutationFunc = mutationFunctions[0].value;
	const defaultMutationProbability = 0;
	const defaultCrossoverFunc = crossoverFunctions[0].value;
	const defaultIsPlusEA = true;
	const defaultAmountOfRuns = 1;
	/* Determines if the data of the run should be shown in real time or when the run is finished */
	const [turnOffComputationPage, setTurnOffComputationPage] = useState<boolean>(false);
	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(true);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/** If a file was uploaded it is stored here */
	const [fileDataIn, setFileDataIn] = useState<KSFileData | TSPFileData | BenchFileData>();
	/** Determines if a precomputed file was uploaded */
	const [preComputed, setPreComputed] = useState<boolean>(false);
	/* Object for containing all of the user's parameters. It is sent to the backend */
	const [setupObj, setSetupObj] = useState<EABitsSetup>({
		mu: defaultMu,
		lambda: defaultLambda,
		bitstrSize: defaultBitstrSize,
		fitnessFunc: defaultFitnessFunc,
		mutationFunc: defaultMutationFunc,
		mutationProbability: defaultMutationProbability,
		amountOfRuns: defaultAmountOfRuns,
		path: "",
		problemType: "benchmark",
		changeLimit: 0,
		fitnessLimit: 0,
		genCount: 0,
		timeLimit: 0,
		isPlusEa: defaultIsPlusEA,
		crossoverFunc: defaultCrossoverFunc
	});

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "EA Benchmark Setup",
		footer: {
			message: [{text: validityLabel}]
		},
		backTo: "/SetUpBenchmarkEA",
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
						console.log("Going to page: /ComputationBenchmark");
				  }
				: startEA,
			link: setupObj.amountOfRuns > 1 ? "/ComputationMultiple" : "/ComputationBenchmark",
			state: {fileDataIn, turnOffComputationPage, type: "Benchmark"},
			problem: "benchmark",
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
		if (!setupObj.isPlusEa && setupObj.mu > setupObj.lambda) {
			setValidInput(false);
			setValidityLabel(
				"The amount of offspring cannot be smaller than the population for (µ, λ) EA."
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
				buttonText="Upload precomputed file"
				setFilePath={(val: string) => {
					setSetupObj((previousSetupObj) => ({...previousSetupObj, filePath: val}));
				}}
				setProblem={(val: string) => {
					setSetupObj((previousSetupObj) => ({...previousSetupObj, problemType: val}));
				}}
				defaultFilePath={""}
				setJSON={setFileDataIn}
				setFileIsPreComputed={setPreComputed}
			/>
			<Grid>
				<Grid.Col md={6}>
					<NumberInput
						id="mu"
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
						label={<TextWithTooltip label="λ (lambda)" info="Amount of offsprings" />}
						placeholder={String(defaultLambda)}
						min={1}
						onChange={(val: number) => {
							setSetupObj({...setupObj, lambda: val ?? defaultLambda});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="bitStrSize"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Bitstring size"
								info="The amount of bits solutions consist of."
							/>
						}
						placeholder={String(defaultBitstrSize)}
						min={1}
						onChange={(val: number) => {
							setSetupObj({...setupObj, bitstrSize: val ?? defaultBitstrSize});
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
								info="Pick which mutation function should be used."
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
					<Select
						id="fitnessFunc"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Fitness function"
								info="Pick which fitness function to use."
							/>
						}
						placeholder={defaultFitnessFunc}
						data={[fitnessFunctions[0], fitnessFunctions[1]]}
						onChange={(val: string) => {
							setSetupObj({...setupObj, fitnessFunc: val ?? defaultFitnessFunc});
						}}
						searchable
						nothingFound="That function was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="eaType"
						disabled={preComputed}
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
