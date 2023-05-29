/** File primarily written by Peter (s204484)
 *  Styling by Mathias (s204480)
 *  Cluster features add by Gustav (s204490)
 */
import {Stack, NumberInput, Select, Grid, Checkbox, Button} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import type {BenchFileData, KSFileData, SABitsSetup, TSPFileData} from "../../../rustTypes";
import {TextWithTooltip} from "../../../components/Tooltip";
import {coolingSchedules, fitnessFunctions, mutationFunctions} from "../../../functions";
import FilePicker from "../../../components/FilePicker";
import {type Settings} from "../../SettingsPage";

export default function SetupBenchmarkSA(settings: Settings): JSX.Element {
	// Default values
	const defaultStartTemperature = 0;
	const defaultCoolingSchedule = coolingSchedules[0].value;
	const defaultBitstrSize = 24;
	const defaultFitnessFunction = fitnessFunctions[0].value;
	const defaultMutationFunction = mutationFunctions[2].value;
	const defaultAmountOfRuns = 1;
	const defaultMutationProbability = 0;
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Determines if the data of the run should be shown in real time or when the run is finished */
	const [turnOffComputationPage, setTurnOffComputationPage] = useState<boolean>(false);
	/** If a file was uploaded it is stored here */
	const [fileDataIn, setFileDataIn] = useState<KSFileData | TSPFileData | BenchFileData>();
	/** Determines if a precomputed file was uploaded */
	const [preComputed, setPreComputed] = useState<boolean>(false);
	/* Object for containing all of the user's parameters. It is sent to the backend */
	const [setupObj, setSetupObj] = useState<SABitsSetup>({
		startTemperature: defaultStartTemperature,
		coolingSchedule: defaultCoolingSchedule,
		bitstrSize: defaultBitstrSize,
		fitnessFunc: defaultFitnessFunction,
		mutationFunc: defaultMutationFunction,
		mutationProbability: defaultMutationProbability,
		amountOfRuns: defaultAmountOfRuns,
		path: "",
		problemType: "benchmark"
	});

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "SA Benchmark Setup",
		backTo: "/SetupBenchmarkSA",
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
											'{"SetupObj":{"BitsSetup":{"SABitsSetup":' +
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
			validInput: true,
			start: preComputed
				? () => {
						console.log("Going to page: /ComputationBenchmark");
				  }
				: startSA,
			link: setupObj.amountOfRuns > 1 ? "/ComputationMultiple" : "/ComputationBenchmark",
			state: {fileDataIn, turnOffComputationPage, type: "Benchmark"},
			problem: "benchmark",
			preComputed
		}
	});

	/* When called it starts the SA computation with the user's parameters. */
	function startSA(): void {
		invoke("setup_bit_sa", {setup: setupObj})
			.then(() => {
				console.log("Successfully sent SA benchmark request to backend.");
			})
			.catch(() => {
				console.log("Failed to send SA benchmark request to backend.");
			});
	}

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
						id="startTemperature"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Start Temperature"
								info="A start temperature of 0 sets the start temperature to the number of bits squared"
							/>
						}
						placeholder={String(defaultStartTemperature)}
						min={0}
						precision={2}
						onChange={(val: number) => {
							setSetupObj({
								...setupObj,
								startTemperature: val ?? defaultStartTemperature
							});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="cooling"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Cooling Schedule"
								info="Function used for decreasing the temperature."
							/>
						}
						placeholder={String(defaultCoolingSchedule)}
						data={[coolingSchedules[0], coolingSchedules[1]]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								coolingSchedule: val ?? defaultCoolingSchedule
							});
						}}
						searchable
						nothingFound="That function was not found"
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
						id="fitnessFunc"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Fitness function"
								info="Function used to determine the fitness of solutions."
							/>
						}
						placeholder={defaultFitnessFunction}
						data={[fitnessFunctions[0], fitnessFunctions[1]]}
						onChange={(val: string) => {
							setSetupObj({...setupObj, fitnessFunc: val ?? defaultFitnessFunction});
						}}
						searchable
						nothingFound="That function was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="mutateMethod"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Mutation function"
								info="Function used for mutating offspring."
							/>
						}
						placeholder={defaultMutationFunction}
						data={[mutationFunctions[2], mutationFunctions[0], mutationFunctions[1]]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								mutationFunc: val ?? defaultMutationFunction
							});
						}}
						searchable
						nothingFound="That function was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="mutatationProbability"
						disabled={
							preComputed ||
							(setupObj.mutationFunc !== mutationFunctions[0].value &&
								setupObj.mutationFunc !== mutationFunctions[1].value)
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
