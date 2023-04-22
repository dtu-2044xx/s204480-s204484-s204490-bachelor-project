import {Stack, NumberInput, Select} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import type {SABenchSetup} from "../../../RustTypes";

export default function SetupBenchmarkSA(): JSX.Element {
	const defaultStartTemperature = 0;
	const defaultCoolingSchedule = "exponential";
	const defaultBitstrSize = 24;
	const defaultFitnessFunction = "OneMax";
	const defaultMutationFunction = "EqualDistFlip";
	const defaultAmountOfRuns = 1;
	const defaultMutationProbability = 0; // gets set in backend to 1 / bitstring-size, if probability is 0
	const [setupObj, setSetupObj] = useState<SABenchSetup>({
		startTemperature: defaultStartTemperature,
		coolingSchedule: defaultCoolingSchedule,
		bitstrSize: defaultBitstrSize,
		fitnessFunc: defaultFitnessFunction,
		mutationFunc: defaultMutationFunction,
		mutationProbability: defaultMutationProbability,
		amountOfRuns: 1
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
					: "/ComputationBenchmark"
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
			<NumberInput
				id="temp"
				label="Start Temperature"
				placeholder={`Default is ${defaultStartTemperature}. A start temperature of 0 sets the start temperature to the number of bits squared`}
				min={0}
				onChange={(val: number) => {
					if (val === undefined) val = defaultStartTemperature;
					setSetupObj({...setupObj, startTemperature: val});
				}}
			/>
			<Select
				id="cooling"
				label="Cooling Schedule"
				placeholder={`Method used for decreasing the temperature. Default is ${defaultCoolingSchedule}.`}
				data={[
					{value: "exponential", label: "Exponential"},
					{value: "linear", label: "Linear"}
				]}
				onChange={(val: string) => {
					setSetupObj({...setupObj, coolingSchedule: val});
				}}
				searchable
				nothingFound="That method was not found"
			/>
			<NumberInput
				id="bitStrSize"
				label="Bitstring size"
				placeholder={`The amount of bits solutions consist of. Default is ${defaultBitstrSize}.`}
				min={1}
				onChange={(val: number) => {
					if (val === undefined) val = defaultBitstrSize;
					setSetupObj({...setupObj, bitstrSize: val});
				}}
			/>
			<Select
				id="fitnessFunc"
				label="Fitness function"
				placeholder={`Function used to determine the fitness of solutions. Default is ${defaultFitnessFunction}.`}
				data={[
					{value: "OneMax", label: "OneMax"},
					{value: "LeadingOnes", label: "LeadingOnes"}
				]}
				onChange={(val: string) => {
					setSetupObj({...setupObj, fitnessFunc: val});
				}}
				searchable
				nothingFound="That method was not found"
			/>
			<Select
				id="mutateMethod"
				label="Mutation method"
				placeholder={`Method used for mutating offspring. Default is ${defaultMutationFunction}.`}
				data={[
					{
						value: "EqualDistFlip",
						label: "All bits have equal probability of flipping"
					}
				]}
				onChange={(val: string) => {
					setSetupObj({...setupObj, mutationFunc: val});
				}}
				searchable
				nothingFound="That method was not found"
			/>
			<NumberInput
				id="mutateProb"
				label="Mutation Probability"
				placeholder="Probability of flipping each bit. Default is 1 / bitstring-size. 0 sets it to default."
				min={0}
				onChange={(val: number) => {
					if (val === undefined) val = 0;
					setSetupObj({...setupObj, mutationProbability: val});
				}}
			/>
			<NumberInput
				id="numberOfRuns"
				hideControls
				label="Amount of Runs"
				placeholder={`The amount of times to run these configurations concurrently. Default is ${defaultAmountOfRuns}.`}
				min={1}
				onChange={(val: number) => {
					if (val === undefined) val = defaultAmountOfRuns;
					setSetupObj({...setupObj, amountOfRuns: val});
				}}
			/>
		</Stack>
	);
}
