import {MantineProvider, Stack, Title, Grid, NumberInput, Button, Select} from "@mantine/core";
import {useEffect, useState} from "react";
import {useNavigate} from "react-router-dom";
import {invoke} from "@tauri-apps/api/tauri";
import type {SASetupObj} from "../interfaces";
import FilePicker from "../components/FilePicker";

export default function SASetup(): JSX.Element {
	const
		navigate = useNavigate(),
		//
		// Defaul values
		defaultFilePath = "eli51.tsp",
		defaultStartTemperature = 2000,
		defaultCoolingSchedule = "linear",
		defaultMutationMethod = "2-opt",
		//
		// Set values
		[filePath, setFilePath] = useState<string>(defaultFilePath),
		[startTemperature, setStartTemperature] = useState<number>(defaultStartTemperature),
		[coolingSchedule, setCoolingSchedule] = useState<string>(defaultCoolingSchedule),
		[mutationMethod, setMutationMethod] = useState<string>(defaultMutationMethod),
		//
		// Object with user's parameters
		setupObj: SASetupObj = {
			file_path: filePath,
			start_temperature: startTemperature,
			cooling_schedule: coolingSchedule,
			mutation_method: mutationMethod
		};

	function startSA(): void {
		invoke("setup_sa", {setup: setupObj})
			.then(() => {
				console.log("Successfully sent SA request to backend.");
			})
			.catch(() => {
				console.log("Failed to send SA request to backend.");
			});
	}

	useEffect(() => {
		console.log(setupObj);
	}, [setupObj]);

	return (
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Title>SA Setup</Title>
			<Stack style={{paddingLeft: 30, paddingRight: 30, paddingBottom: 20}}>
				<FilePicker buttonText="hej" setFilePath={setFilePath} />
				<Grid>
					<Grid.Col md={6}>
						<NumberInput
							hideControls
							label="Start Temperature"
							placeholder={`Default is ${defaultStartTemperature}`}
							min={0}
							onChange={(val: number) => {
								if (val === undefined) val = defaultStartTemperature;
								setStartTemperature(val);
							}}
						/>
					</Grid.Col>
					<Grid.Col md={6}>
						<Select
							label="Cooling Schedule"
							placeholder={`Default is ${defaultCoolingSchedule}`}
							data={[
								{value: "linear", label: "linear"},
								{value: "exponential", label: "exponential"}
							]}
							onChange={(val: string) => {
								if (val === undefined) val = defaultCoolingSchedule;
								setCoolingSchedule(val);
							}}
							searchable
							nothingFound="Cooling Schedule not found"
						/>
					</Grid.Col>
					<Grid.Col md={6}>
						<Select
							label="Mutation method"
							placeholder={`Default is ${defaultMutationMethod}`}
							data={[
								{value: "2-opt", label: "2-opt"},
								{value: "exchange", label: "Exchange"},
								{value: "jump", label: "Jump"}
							]}
							onChange={(val: string) => {
								if (val === undefined) val = defaultMutationMethod;
								setMutationMethod(val);
							}}
							searchable
							nothingFound="Mutate Method not found"
						/>
					</Grid.Col>
				</Grid>
				<Button
					//style={{position: "absolute", bottom: 0}}
					variant="gradient"
					gradient={{from: "indigo", to: "purple"}}
					onClick={() => {
						startSA();
						navigate("/TSPComutation");
					}}
				>
					Start Computation
				</Button>
			</Stack>
		</MantineProvider>
	);
}
