import {Stack, NumberInput, Select, Grid, Checkbox} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import type {SABitsSetup} from "../../../rustTypes";
import {TextWithTooltip} from "../../../components/Tooltip";
import {coolingSchedules, fitnessFunctions, mutationMethods} from "../../../functions";

export default function SetupBenchmarkSA(): JSX.Element {
	const defaultStartTemperature = 0;
	const defaultCoolingSchedule = coolingSchedules[0].value;
	const defaultBitstrSize = 24;
	const defaultFitnessFunction = fitnessFunctions[0].value;
	const defaultMutationFunction = mutationMethods[2].value;
	const defaultAmountOfRuns = 1;
	const defaultMutationProbability = 0;
	/* Determines if the data of the run should be shown in real time or when the run is finished */
	const [turnOffComputationPage, setTurnOffComputationPage] = useState<boolean>(false);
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

	appShellPropsSetter({
		headerText: "SA Benchmark Setup",
		backTo: "/SetupBenchmarkSA",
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
			start: startSA,
			link:
				setupObj.amountOfRuns > 1
					? "/ComputationBenchmarkMultiple"
					: "/ComputationBenchmark",
			state: {turnOffComputationPage}
		}
	});

	/* When called it starts the EA computation with the user's parameters. */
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
			<Grid>
				<Grid.Col md={6}>
					<NumberInput
						id="startTemperature"
						label={
							<TextWithTooltip
								text="Start Temperature"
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
						label={
							<TextWithTooltip
								text="Cooling Schedule"
								info="Method used for decreasing the temperature."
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
						nothingFound="That method was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="bitStrSize"
						label={
							<TextWithTooltip
								text="Bitstring size"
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
						label={
							<TextWithTooltip
								text="Fitness function"
								info="Function used to determine the fitness of solutions."
							/>
						}
						placeholder={defaultFitnessFunction}
						data={[fitnessFunctions[0], fitnessFunctions[1]]}
						onChange={(val: string) => {
							setSetupObj({...setupObj, fitnessFunc: val ?? defaultFitnessFunction});
						}}
						searchable
						nothingFound="That method was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="mutateMethod"
						label={
							<TextWithTooltip
								text="Mutation method"
								info="Method used for mutating offspring."
							/>
						}
						placeholder={defaultMutationFunction}
						data={[mutationMethods[2], mutationMethods[0], mutationMethods[1]]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								mutationFunc: val ?? defaultMutationFunction
							});
						}}
						searchable
						nothingFound="That method was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="mutatationProbability"
						disabled={
							setupObj.mutationFunc !== mutationMethods[0].value &&
							setupObj.mutationFunc !== mutationMethods[1].value
						}
						label={
							<TextWithTooltip
								text="Mutation Probability"
								info={`Probability of flipping each bit. Only used with "${
									mutationMethods[0].label === undefined
										? mutationMethods[0].value
										: mutationMethods[0].label
								}" and "${
									mutationMethods[1].label === undefined
										? mutationMethods[1].value
										: mutationMethods[1].label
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
						hideControls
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
