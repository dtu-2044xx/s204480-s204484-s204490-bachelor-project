import {Title, Stack, NumberInput, Select, Button, SegmentedControl} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useState} from "react";
import {useNavigate} from "react-router-dom";
import type {ACOBenchSetup} from "../../../RustTypes";

export default function SetupBencmarkACO(): JSX.Element {
	const [setupObj, setSetupObj] = useState<ACOBenchSetup>({
			evaporation: 0.5,
			bitstrSize: 24,
			mmasTypeStr: "Star",
			fitnessFuncStr: "OneMax"
		}),
		/* Used to change the page to render */
		navigate = useNavigate();

	/* When called it starts the EA computation with the user's parameters. */
	function startACO(): void {
		invoke("setup_bit_aco", {setup: setupObj})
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
			<Title id="title" order={1}>
				ACO Benchmark Setup
			</Title>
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
			<NumberInput
				id="evaporation"
				label="Evaporation factor"
				placeholder="How much pheromone that is evaporated each generation."
				withAsterisk
				min={0.01}
				precision={2}
				step={0.01}
				onChange={(val: number) => {
					setSetupObj({...setupObj, evaporation: val});
				}}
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
					setSetupObj({...setupObj, fitnessFuncStr: val});
				}}
				searchable
				nothingFound="That method was not found"
				withAsterisk
			/>
			<SegmentedControl
				id="mmasType"
				data={[
					{label: "MMAS*", value: "Star"},
					{label: "MMAS", value: "NonStar"}
				]}
				onChange={(val: string) => {
					setSetupObj({...setupObj, mmasTypeStr: val});
				}}
			/>
			<Button
				id="startBtn"
				variant="gradient"
				gradient={{from: "indigo", to: "purple"}}
				onClick={() => {
					startACO();
					navigate("/ComputationBenchmark");
				}}
			>
				Start computation
			</Button>
		</Stack>
	);
}
