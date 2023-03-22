import {Title, Stack, NumberInput, Select, Button} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import {useNavigate} from "react-router-dom";
import type {EABenchSetup} from "../../../RustTypes";

export default function SetupBenchmarkEA(): JSX.Element {
	const [setupObj, setSetupObj] = useState<EABenchSetup>({
			mu: 1,
			lambda: 1,
			bitstrSize: 24,
			fitnessFunc: "OneMax",
			mutationFunc: "EqualDistFlip"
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
		<Stack>
			<Title id="title" order={1}>
				EA Benchmark Setup
			</Title>
			<NumberInput
				id="mu"
				hideControls
				label="µ (mu)"
				placeholder="Population size"
				withAsterisk
				min={1}
				onChange={(val: number) => {
					setSetupObj({...setupObj, mu: val});
				}}
			/>
			<NumberInput
				id="lambda"
				label="λ (lambda)"
				placeholder="Offspring size"
				withAsterisk
				min={1}
				onChange={(val: number) => {
					setSetupObj({...setupObj, lambda: val});
				}}
			/>
			<NumberInput
				id="bitStrSize"
				label="Bitstring size"
				placeholder="The amount of bits solutions consists of"
				withAsterisk
				min={1}
				onChange={(val: number) => {
					setSetupObj({...setupObj, bitstrSize: val});
				}}
			/>
			<Select
				id="mutateMethod"
				label="Mutation method"
				placeholder="Pick which mutation method should be used"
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
				withAsterisk
			/>
			<Select
				id="fitnessFunc"
				label="Fitness function"
				placeholder="Pick which fitness function to use"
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
				withAsterisk
			/>
			<Button
				id="startBtn"
				variant="gradient"
				gradient={{from: "indigo", to: "purple"}}
				onClick={() => {
					startEA();
					navigate("/ComputationBenchmark");
				}}
			>
				Start computation
			</Button>
		</Stack>
	);
}
