import {Stack, NumberInput, Select, Grid, Checkbox, Button} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import {type MMASBitsSetup} from "../../../rustTypes";
import {fitnessFunctions} from "../../../functions";
import {type BenchFileData} from "../../computation/Benchmark";
import {type KSFileData} from "../../computation/KS";
import {type TSPFileData} from "../../computation/TSP";
import FilePicker from "../../../components/FilePicker";

export default function SetupBencmarkACO(): JSX.Element {
	const defaultEvaporation = 0.5;
	const defaultBitstrSize = 24;
	const defaultMMASTypeStr = "Star";
	const defaultFitnessFunc = fitnessFunctions[0].value;
	const defaultAmountOfRuns = 1;
	/* Determines if the data of the run should be shown in real time or when the run is finished */
	const [turnOffComputationPage, setTurnOffComputationPage] = useState<boolean>(false);
	const [setupObj, setSetupObj] = useState<MMASBitsSetup>({
		evaporation: defaultEvaporation,
		bitstrSize: defaultBitstrSize,
		mmasTypeStr: defaultMMASTypeStr,
		fitnessFuncStr: defaultFitnessFunc,
		amountOfRuns: defaultAmountOfRuns
	});
	const [, setPremadeFile] = useState<string | null>(null);
	const [fileDataIn, setFileDataIn] = useState<KSFileData | TSPFileData | BenchFileData>();
	const [preComputed, setPreComputed] = useState<boolean>(false);

	appShellPropsSetter({
		headerText: "ACO Benchmark Setup",
		backTo: "SetupBenchmarkACO",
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
					onClick={() => {
						const ws = new WebSocket("ws://127.0.0.1:5556");

						ws.onopen = () => {
							ws.send(
								// eslint-disable-next-line @typescript-eslint/quotes
								'{"SetupObj":{"MMASBits":' + JSON.stringify(setupObj) + "}}"
							);
						};
					}}
				>
					Send to cluster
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
				: startACO,
			link: setupObj.amountOfRuns > 1 ? "/ComputationMultiple" : "/ComputationBenchmark",
			state: {fileDataIn, turnOffComputationPage, type: "Benchmark"},
			problem: "benchmark",
			preComputed
		}
	});

	/* When called it starts the EA computation with the user's parameters. */
	function startACO(): void {
		invoke("setup_bit_mmas", {setup: setupObj})
			.then(() => {
				console.log("Successfully sent ACO benchmark request to backend.");
			})
			.catch(() => {
				console.log("Failed to send ACO benchmark request to backend.");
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
				SetRessourceFileSelect={setPremadeFile}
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
								info="How much pheromone that is evaporated each generation."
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
							<TextWithTooltip label="ACO type" info="Which type of MMAS to use" />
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
						id="numberOfRuns"
						disabled={preComputed}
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
