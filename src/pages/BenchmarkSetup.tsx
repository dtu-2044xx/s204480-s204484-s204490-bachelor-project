import {MantineProvider, Title, Stack, NumberInput, Select, Button} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import {useNavigate} from "react-router-dom";
import type {EABenchSetup} from "../interfaces";

export default function BenchmarkSetup(): JSX.Element {
	const defaultMu = 1,
		defaultLambda = 1,
		defaultBitstrSize = 24,
		defaultFitnessFunction = "OneMax",
		defaultMutationFunction = "EqualDistFlip",
		[setupObj, setSetupObj] = useState<EABenchSetup>({
			mu: defaultMu,
			lambda: defaultLambda,
			bitstrSize: defaultBitstrSize,
			fitnessFunc: defaultFitnessFunction,
			mutationFunc: defaultMutationFunction
		}),
		/* Used to change the page to render */
		navigate = useNavigate();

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
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Stack>
				<Title order={1} id="title">
					Benchmark Setup
				</Title>
				<NumberInput
					id="muBox"
					label="Population size ('µ' or 'mu')"
					placeholder={`Amount of individuals in the population. Default is ${defaultMu}.`}
					min={1}
					onChange={(val: number) => {
						if (val === undefined) val = defaultMu;
						setSetupObj({...setupObj, mu: val});
					}}
					hideControls
				/>
				<NumberInput
					label="Offspring count ('λ' or 'lambda')"
					placeholder={`Amount of offspring created each generation. Default is ${defaultLambda}.`}
					min={1}
					onChange={(val: number) => {
						if (val === undefined) val = defaultLambda;
						setSetupObj({...setupObj, lambda: val});
					}}
					hideControls
				/>
				<NumberInput
					label="Bitstring size"
					placeholder="The amount of bits solutions consist of"
					min={1}
					onChange={(val: number) => {
						if (val === undefined) val = defaultBitstrSize;
						setSetupObj({...setupObj, bitstrSize: val});
					}}
					hideControls
				/>
				<Select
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
				<Select
					label="Fitness function"
					placeholder="Function used to determine the fitness of solutions"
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
						setSetupObj({...setupObj, fitnessFunc: val});
					}}
					searchable
					nothingFound="That method was not found"
				/>
				<Button
					variant="gradient"
					gradient={{from: "indigo", to: "purple"}}
					onClick={() => {
						startEA();
						navigate("/BenchmarkCompute");
					}}
				>
					Start Computation
				</Button>
			</Stack>
		</MantineProvider>
	);
}
