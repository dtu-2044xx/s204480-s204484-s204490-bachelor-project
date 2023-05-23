import {Stack, NumberInput, Select, Grid, Checkbox} from "@mantine/core";
// import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import {type MMASBitsSetup} from "../../../rustTypes";
import {fitnessFunctions} from "../../../functions";
import axios from "axios";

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
	appShellPropsSetter({
		headerText: "ACO Benchmark Setup",
		backTo: "SetupBenchmarkACO",
		aside: {
			data: Object.entries(setupObj).map((element) => {
				return {description: element[0], value: element[1]};
			})
		},
		hide: {
			burger: false,
			startComputation: false,
			navBar: false,
			BackToSetup: true
		},
		computation: {
			validInput: true,
			start: startACO,
			link:
				setupObj.amountOfRuns > 1
					? "/ComputationBenchmarkMultiple"
					: "/ComputationBenchmark",
			state: {turnOffComputationPage}
		}
	});

	/* When called it starts the EA computation with the user's parameters. */
	function startACO(): void {
		/* invoke("setup_bit_mmas", {setup: setupObj}) */
		axios
			.post<MMASBitsSetup>("http://127.0.0.1:8000/setup_bit_mmas", setupObj)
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
			<Grid>
				<Grid.Col md={6}>
					<NumberInput
						id="bitStrSize"
						label={
							<TextWithTooltip
								text="Bitstring size"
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
						label={
							<TextWithTooltip
								text="Evaporation factor"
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
						label={
							<TextWithTooltip
								text="Fitness function"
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
						label={<TextWithTooltip text="ACO type" info="Which type of MMAS to use" />}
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
						label={
							<TextWithTooltip
								text="Amount of Runs"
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
			</Grid>
		</Stack>
	);
}
