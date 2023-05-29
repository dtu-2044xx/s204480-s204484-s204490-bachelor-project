/** File primarily written by Gustav (s204490)
 *  Styling by Mathias (s204480)
 *  Turn off computation page updating feature added by Peter (s204484)
 */
import {Stack, NumberInput, Select, Grid, Checkbox, Button} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import type {KSFileData, TSPFileData, MMASBitsSetup, BenchFileData} from "../../../rustTypes";
import {fitnessFunctions} from "../../../functions";
import FilePicker from "../../../components/FilePicker";
import {type Settings} from "../../SettingsPage";

export default function SetupBencmarkMMAS(settings: Settings): JSX.Element {
	/** Default parameter values */
	const defaultEvaporation = 0.5;
	const defaultBitstrSize = 24;
	const defaultMMASTypeStr = "Star";
	const defaultFitnessFunc = fitnessFunctions[0].value;
	const defaultAmountOfRuns = 1;
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Determines if the data of the run should be shown in real time or when the run is finished */
	const [turnOffComputationPage, setTurnOffComputationPage] = useState<boolean>(false);
	/** If a file was uploaded it is stored here */
	const [fileDataIn, setFileDataIn] = useState<KSFileData | TSPFileData | BenchFileData>();
	/** Determines if a precomputed file was uploaded */
	const [preComputed, setPreComputed] = useState<boolean>(false);
	/* Object for containing all of the user's parameters. It is sent to the backend */
	const [setupObj, setSetupObj] = useState<MMASBitsSetup>({
		evaporation: defaultEvaporation,
		bitstrSize: defaultBitstrSize,
		mmasTypeStr: defaultMMASTypeStr,
		fitnessFuncStr: defaultFitnessFunc,
		amountOfRuns: defaultAmountOfRuns
	});

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "MMMAS Benchmark Setup",
		backTo: "SetupBenchmarkMMAS",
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
											'{"SetupObj":{"BitsSetup":{"MMASBitsSetup":' +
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
				: startMMAS,
			link: setupObj.amountOfRuns > 1 ? "/ComputationMultiple" : "/ComputationBenchmark",
			state: {fileDataIn, turnOffComputationPage, type: "Benchmark"},
			problem: "benchmark",
			preComputed
		}
	});

	/* When called it starts the MMAS computation with the user's parameters. */
	function startMMAS(): void {
		invoke("setup_bit_mmas", {setup: setupObj})
			.then(() => {
				console.log("Successfully sent MMAS benchmark request to backend.");
			})
			.catch(() => {
				console.log("Failed to send MMAS benchmark request to backend.");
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
						id="bitStrSize"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Bitstring size"
								info="The amount of bits solutions consists of"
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
					<NumberInput
						id="evaporation"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Evaporation factor"
								info="How much the pheromone evaporates each generation."
							/>
						}
						placeholder={String(defaultEvaporation)}
						min={0.01}
						precision={2}
						step={0.01}
						onChange={(val: number) => {
							setSetupObj({...setupObj, evaporation: val ?? defaultEvaporation});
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
								info="Pick which fitness function to use"
							/>
						}
						placeholder={defaultFitnessFunc}
						data={[fitnessFunctions[0], fitnessFunctions[1]]}
						onChange={(val: string) => {
							setSetupObj({...setupObj, fitnessFuncStr: val ?? defaultFitnessFunc});
						}}
						searchable
						nothingFound="That method was not found"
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
						searchable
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
							setSetupObj({...setupObj, amountOfRuns: val ?? defaultAmountOfRuns});
						}}
					/>
				</Grid.Col>
			</Grid>
		</Stack>
	);
}
