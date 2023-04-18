import {Stack, NumberInput, Select} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import type {EABenchSetup} from "../../../RustTypes";
import {appShellPropsSetter} from "../../../components/AppShellProps";

export default function SetupBenchmarkEA(): JSX.Element {
	const defaultMu = 1;
	const defaultLambda = 1;
	const defaultBitstrSize = 24;
	const defaultFitnessFunc = "OneMax";
	const defaultMutationFunc = "EqualDistFlip";
	const defaultAmountOfRuns = 1;
	const [setupObj, setSetupObj] = useState<EABenchSetup>({
		mu: 1,
		lambda: 1,
		bitstrSize: 24,
		fitnessFunc: "OneMax",
		mutationFunc: "EqualDistFlip",
		amountOfRuns: 1
	});

	appShellPropsSetter({
		headerText: "EA Benchmark Setup",
		backTo: "/SetUpBenchmarkEA",
		aside: {
			data: Object.entries(setupObj).map((element) => {
				return {description: element[0], value: element[1]};
			})
		},
		hide: {
			burger: false,
			aside: true,
			startComputation: false,
			navBar: false,
			BackToSetup: true
		},
		computation: {
			validInput: true,
			start: startEA,
			link:
				setupObj.amountOfRuns > 1
					? "/ComputationBenchmarkMultiple"
					: "/ComputationBenchmark"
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

	/* The HTML for the page */
	return (
		<Stack>
			<NumberInput
				id="mu"
				label="µ (mu)"
				placeholder={`Population size. Default is ${defaultMu}.`}
				min={1}
				onChange={(val: number) => {
					if (val === undefined) val = defaultMu;
					setSetupObj({...setupObj, mu: val});
				}}
			/>
			<NumberInput
				id="lambda"
				hideControls
				label="λ (lambda)"
				placeholder={`Offspring size. Default is ${defaultLambda}.`}
				min={1}
				onChange={(val: number) => {
					if (val === undefined) val = defaultLambda;
					setSetupObj({...setupObj, lambda: val});
				}}
			/>
			<NumberInput
				id="bitStrSize"
				hideControls
				label="Bitstring size"
				placeholder={`The amount of bits solutions consist of. Default is ${defaultBitstrSize}.`}
				min={1}
				onChange={(val: number) => {
					if (val === undefined) val = defaultBitstrSize;
					setSetupObj({...setupObj, bitstrSize: val});
				}}
			/>
			<Select
				id="mutateMethod"
				label="Mutation method"
				placeholder={`Pick which mutation method should be used. Default is ${defaultMutationFunc}.`}
				data={[
					{
						value: "EqualDistFlip",
						label: "All bits have equal probability of flipping"
					}
				]}
				onChange={(val: string) => {
					if (val === undefined) val = defaultMutationFunc;
					setSetupObj({...setupObj, mutationFunc: val});
				}}
				searchable
				nothingFound="That method was not found"
			/>
			<Select
				id="fitnessFunc"
				label="Fitness function"
				placeholder={`Pick which fitness function to use. Default is ${defaultFitnessFunc}.`}
				data={[
					{
						value: "OneMax",
						label: "Fitness is measured by amount of 1-bits"
					},
					{
						value: "LeadingOnes",
						label: "Fitness is measured by amount of 1-bits before the first 0-bit"
					}
				]}
				onChange={(val: string) => {
					if (val === undefined) val = defaultFitnessFunc;
					setSetupObj({...setupObj, fitnessFunc: val});
				}}
				searchable
				nothingFound="That method was not found"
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
