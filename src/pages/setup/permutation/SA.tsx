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
	const defaultMutationMethod = "2-opt";
	const defaultAmountOfRuns = 1;
	const defaultProblem = "tsp";
	const defaultDeterministicSearch = false;
	const dirTSPLib = "TSPLib/";

	// Object with user's parameters
	const [setupObj, setSetupObj] = useState<SAPermSetup>({
		filePath: defaultFilePath,
		startTemperature: defaultStartTemperature,
		coolingSchedule: defaultCoolingSchedule,
		mutationMethod: defaultMutationMethod,
		amountOfRuns: defaultAmountOfRuns,
		deterministicSearch: defaultDeterministicSearch,
		problemType: defaultProblem
	});

	const [premadeFile, setPremadeFile] = useState<string | null>(null);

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
				setFilePath={(val: string) => {
					setSetupObj((previousSetupObj) => ({...previousSetupObj, filePath: val}));
				}}
				setProblem={(val: string) => {
					setSetupObj((previousSetupObj) => ({...previousSetupObj, problemType: val}));
				}}
				defaultFilePath={defaultFilePath}
				SetRessourceFileSelect={setPremadeFile}
			/>
			<Select
				value={premadeFile}
				id="ressourceFileSelect"
				label={
					<TextWithTooltip text="Premade files" info="Premade TSP files from TSPLib" />
				}
				placeholder={setupObj.filePath.slice(
					setupObj.filePath.lastIndexOf("/") + 1,
					setupObj.filePath.lastIndexOf(".")
				)}
				data={[
					{value: "a280.tsp", label: "a280"},
					{value: "berlin52.tsp", label: "berlin52"},
					{value: "bier127.tsp", label: "bier127"},
					{value: "brd14051.tsp", label: "brd14051"},
					{value: "ch130.tsp", label: "ch130"},
					{value: "ch150.tsp", label: "ch150"},
					{value: "d1291.tsp", label: "d1291"},
					{value: "d15112.tsp", label: "d15112"},
					{value: "d1655.tsp", label: "d1655"},
					{value: "d18512.tsp", label: "d18512"},
					{value: "d198.tsp", label: "d198"},
					{value: "d2103.tsp", label: "d2103"},
					{value: "d493.tsp", label: "d493"},
					{value: "d657.tsp", label: "d657"},
					{value: "eil101.tsp", label: "eil101"},
					{value: "eil51.tsp", label: "eil51"},
					{value: "eil76.tsp", label: "eil76"},
					{value: "fl1400.tsp", label: "fl1400"},
					{value: "fl1577.tsp", label: "fl1577"},
					{value: "fl3795.tsp", label: "fl3795"},
					{value: "fl417.tsp", label: "fl417"},
					{value: "fnl4461.tsp", label: "fnl4461"},
					{value: "gil262.tsp", label: "gil262"},
					{value: "kroA100.tsp", label: "kroA100"},
					{value: "kroA150.tsp", label: "kroA150"},
					{value: "kroA200.tsp", label: "kroA200"},
					{value: "kroB100.tsp", label: "kroB100"},
					{value: "kroB150.tsp", label: "kroB150"},
					{value: "kroB200.tsp", label: "kroB200"},
					{value: "kroC100.tsp", label: "kroC100"},
					{value: "kroD100.tsp", label: "kroD100"},
					{value: "kroE100.tsp", label: "kroE100"},
					{value: "lin105.tsp", label: "lin105"},
					{value: "lin318.tsp", label: "lin318"},
					{value: "linhp318.tsp", label: "linhp318"},
					{value: "nrw1379.tsp", label: "nrw1379"},
					{value: "p654.tsp", label: "p654"},
					{value: "pcb1173.tsp", label: "pcb1173"},
					{value: "pcb3038.tsp", label: "pcb3038"},
					{value: "pcb442.tsp", label: "pcb442"},
					{value: "pr1002.tsp", label: "pr1002"},
					{value: "pr107.tsp", label: "pr107"},
					{value: "pr124.tsp", label: "pr124"},
					{value: "pr136.tsp", label: "pr136"},
					{value: "pr144.tsp", label: "pr144"},
					{value: "pr152.tsp", label: "pr152"},
					{value: "pr226.tsp", label: "pr226"},
					{value: "pr2392.tsp", label: "pr2392"},
					{value: "pr264.tsp", label: "pr264"},
					{value: "pr299.tsp", label: "pr299"},
					{value: "pr439.tsp", label: "pr439"},
					{value: "pr76.tsp", label: "pr76"},
					{value: "rat195.tsp", label: "rat195"},
					{value: "rat575.tsp", label: "rat575"},
					{value: "rat783.tsp", label: "rat783"},
					{value: "rat99.tsp", label: "rat99"},
					{value: "rd100.tsp", label: "rd100"},
					{value: "rd400.tsp", label: "rd400"},
					{value: "rl11849.tsp", label: "rl11849"},
					{value: "rl1304.tsp", label: "rl1304"},
					{value: "rl1323.tsp", label: "rl1323"},
					{value: "rl1889.tsp", label: "rl1889"},
					{value: "rl5915.tsp", label: "rl5915"},
					{value: "rl5934.tsp", label: "rl5934"},
					{value: "st70.tsp", label: "st70"},
					{value: "ts225.tsp", label: "ts225"},
					{value: "tsp225.tsp", label: "tsp225"},
					{value: "u1060.tsp", label: "u1060"},
					{value: "u1432.tsp", label: "u1432"},
					{value: "u159.tsp", label: "u159"},
					{value: "u1817.tsp", label: "u1817"},
					{value: "u2152.tsp", label: "u2152"},
					{value: "u2319.tsp", label: "u2319"},
					{value: "u574.tsp", label: "u574"},
					{value: "u724.tsp", label: "u724"},
					{value: "usa13509.tsp", label: "usa13509"},
					{value: "vm1084.tsp", label: "vm1084"},
					{value: "vm1748.tsp", label: "vm1748"}
				]}
				onChange={(val: string) => {
					setPremadeFile(val);

					setSetupObj({...setupObj, filePath: dirTSPLib + val ?? defaultFilePath});
					const filePickerText: HTMLElement | null =
						document.querySelector("#filePickerText");
					filePickerText && (filePickerText.innerHTML = "Choose Problem");

					const filePickerAlert: HTMLElement | null =
						document.querySelector("#filePickerAlert");
					filePickerAlert?.setAttribute("hidden", "true");
				}}
				searchable
				nothingFound="That method was not found"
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
							setSetupObj({
								...setupObj,
								startTemperature: val ?? defaultStartTemperature
							});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="CoolingSchedule"
						label={
							<TextWithTooltip
								text="Cooling Schedule"
								info="Method used for decreasing the temperature"
							/>
						}
						placeholder={defaultCoolingSchedule}
						data={[
							{value: "linear", label: "linear"},
							{value: "exponential", label: "exponential"}
						]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								coolingSchedule: val ?? defaultCoolingSchedule
							});
						}}
						searchable
						nothingFound="Cooling Schedule not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="MutationMethod"
						label={
							<TextWithTooltip
								text="Mutation method"
								info="Method used for mutating offspring"
							/>
						}
						placeholder={defaultMutationMethod}
						data={[
							{value: "2-opt", label: "2-opt"},
							{
								value: "Deterministic Local Search",
								label: "Deterministic, local search"
							},
							{value: "exchange", label: "Exchange"},
							{value: "jump", label: "Jump"}
						]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								mutationMethod: val ?? defaultMutationMethod
							});
						}}
						searchable
						nothingFound="Mutate Method not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="deterministicSearch"
						label={
							<TextWithTooltip
								text="Local Search"
								info="Whether or not deterministic, local search should be done after reaching end condition."
							/>
						}
						placeholder={defaultDeterministicSearch ? "Yes" : "No"}
						data={[
							{value: "Yes", label: "Yes"},
							{value: "No", label: "No"}
						]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								deterministicSearch: val === "Yes" ?? defaultDeterministicSearch
							});
						}}
						searchable
						nothingFound="That method was not found"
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
