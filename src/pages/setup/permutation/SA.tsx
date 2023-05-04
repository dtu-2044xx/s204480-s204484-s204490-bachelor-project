import {Stack, Grid, NumberInput, Select} from "@mantine/core";
import {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import type {SAPermSetup} from "../../../rustTypes";
import FilePicker from "../../../components/FilePicker";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";

export default function SetupPermutationSA(): JSX.Element {
	// Default values
	const defaultFilePath = "eil51.tsp";
	const defaultStartTemperature = 0;
	const defaultCoolingSchedule = "exponential";
	const defaultMutationMethod = "2-opt-normal";
	const defaultAmountOfRuns = 1;

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const [filePath, setFilePath] = useState<string>(defaultFilePath);
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const [problem, setProblem] = useState<string>();

	// Object with user's parameters
	const [setupObj, setSetupObj] = useState<SAPermSetup>({
		filePath: defaultFilePath,
		startTemperature: defaultStartTemperature,
		coolingSchedule: defaultCoolingSchedule,
		mutationMethod: defaultMutationMethod,
		amountOfRuns: defaultAmountOfRuns
	});

	appShellPropsSetter({
		headerText: "SA Permutation Setup",
		backTo: "/SetupPermutationSA",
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
			link: setupObj.amountOfRuns > 1 ? "/ComputationTSPMultiple" : "/ComputationTSP"
		}
	});

	function startSA(): void {
		invoke("setup_perm_sa", {setup: setupObj})
			.then(() => {
				console.log("Successfully sent SA request to backend.");
			})
			.catch((err) => {
				console.log(err);
			});
	}

	useEffect(() => {
		// checkInput() <- TODO add check input
	}, [setupObj]);

	return (
		<Stack>
			<FilePicker
				buttonText="Choose Problem"
				setFilePath={setFilePath}
				setProblem={setProblem}
				defaultFilePath={defaultFilePath}
			/>
			<Grid>
				<Grid.Col md={6}>
					<NumberInput
						id="StartTemperature"
						className="test"
						label={
							<TextWithTooltip
								text="Start Temperature"
								important="A start temperature of 0 sets the start temperature to the number of cities squared."
							/>
						}
						placeholder={String(defaultStartTemperature)}
						min={0}
						onChange={(val: number) => {
							if (val === undefined) val = defaultStartTemperature;
							setSetupObj({...setupObj, startTemperature: val});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="CoolingSchedule"
						label={<TextWithTooltip text="Cooling Schedule" info="Write info here" />}
						placeholder={defaultCoolingSchedule}
						data={[
							{value: "linear", label: "linear"},
							{value: "exponential", label: "exponential"}
						]}
						onChange={(val: string) => {
							if (val === undefined) val = defaultCoolingSchedule;
							setSetupObj({...setupObj, coolingSchedule: val});
						}}
						searchable
						nothingFound="Cooling Schedule not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="MutationMethod"
						label={<TextWithTooltip text="Mutation method" info="Write info here" />}
						placeholder={defaultMutationMethod}
						data={[
							{value: "2-opt-normal", label: "2-opt-normal"},
							{value: "2-opt-cheats", label: "2-opt-cheats"},
							{value: "exchange", label: "Exchange"},
							{value: "jump", label: "Jump"}
						]}
						onChange={(val: string) => {
							if (val === undefined) val = defaultMutationMethod;
							setSetupObj({...setupObj, mutationMethod: val});
						}}
						searchable
						nothingFound="Mutate Method not found"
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
							if (val === undefined) val = defaultAmountOfRuns;
							setSetupObj({...setupObj, amountOfRuns: val});
						}}
					/>
				</Grid.Col>
			</Grid>
		</Stack>
	);
}
