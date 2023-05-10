import {NumberInput, Select, Stack, TextInput, Grid, Checkbox} from "@mantine/core";
import {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import type {MMASPermSetup} from "../../../rustTypes";
import FilePicker from "../../../components/FilePicker";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";

export default function SetupPermutationACO(): JSX.Element {
	const defaultGenCount = 2_000;
	const defaultEvaporation = 0.5;
	const defaultMMASTypeStr = "Star";
	const defaultAnts = navigator.hardwareConcurrency ?? 4;
	const defaultAlpha = 1;
	const defaultBeta = 1;
	const defaultTimeLimit = 0;
	const defaultFitnessLimit = 0;
	const defaultChangeLimit = 0;
	const defaultFilePath = "eil51.tsp";
	const defaultClusterComputation = false;
	const defaultMaxPhero = 0;
	const defaultMinPhero = 0;
	const defaultAmountOfRuns = 1;
	const defaultProblem = "tsp";
	const defaultDeterministicSearch = false;
	const dirTSPLib = "TSPLib/";

	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(true);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Determines if the computation should be local or on a cluster */
	const [clusterComputation, setClusterComputation] =
		useState<boolean>(defaultClusterComputation);
	const [premadeFile, setPremadeFile] = useState<string | null>(null);

	/* Object for containing all of the user's parameters */
	const [setupObj, setSetupObj] = useState<MMASPermSetup>({
		filePath: defaultFilePath,
		genCount: defaultGenCount,
		timeLimit: defaultTimeLimit,
		fitnessLimit: defaultFitnessLimit,
		changeLimit: defaultChangeLimit,
		ants: defaultAnts,
		alpha: defaultAlpha,
		beta: defaultBeta,
		evaporation: defaultEvaporation,
		mmasTypeStr: defaultMMASTypeStr,
		clusterComputation: defaultClusterComputation,
		deterministicSearch: defaultDeterministicSearch,
		maxPhero: defaultMaxPhero,
		minPhero: defaultMinPhero,
		amountOfRuns: defaultAmountOfRuns,
		problemType: defaultProblem
	});

	appShellPropsSetter({
		headerText: "ACO Permutation Setup",
		backTo: "/SetupPermutationACO",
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
			validInput,
			start: startPermACO,
			link: setupObj.amountOfRuns > 1 ? "/ComputationTSPMultiple" : "/ComputationTSP"
		},
		footer: {message: [{text: validityLabel}]}
	});

	/* When called it starts the ACO computation with the user's parameters. */
	function startPermACO(): void {
		invoke("setup_perm_mmas", {setup: setupObj})
			.then(() => {
				console.log("Successfully started perm ACO");
			})
			.catch((err) => {
				console.log(err);
			});
	}

	/* Sets the validInput and validityLabel variables to what is appropiate, depending on the user's current input */
	function checkInput(): void {
		if (setupObj.genCount === 0 && setupObj.timeLimit === 0 && setupObj.changeLimit === 0) {
			setValidInput(false);
			if (setupObj.fitnessLimit === 0) setValidityLabel("An end condition has to be chosen.");
			else
				setValidityLabel(
					"Desired fitness cannot be the only end condition as it might not be possible to reach."
				);
		} else if (setupObj.clusterComputation) {
			invoke<boolean>("check_cluster_status")
				.then((clusterReady) => {
					if (!clusterReady) {
						setValidInput(false);
						setValidityLabel(
							"A connection to the cluster could not be made. Make sure it is online."
						);
					}
				})
				.catch((err) => {
					console.log("Failed to check status of cluster: ", err);
				});
		} else {
			setValidInput(true);
			setValidityLabel("");
		}
	}

	/* Checks the input everytime the user changes it */
	useEffect(() => {
		checkInput();
	}, [setupObj]);
	/**
	 * Takes a string as argument and returns an integer being the amount of seconds specified in the string.
	 * Example inputs: '5s', '1h1m5s'.
	 * Could probably be done in a better way.
	 * Either improve by better handling weird input or make the input field for Time Limit a NumberField again and make the user type in the duration in seconds instead.
	 * Optimally, it should accept solely a number as well (assume it's a duration in seconds)
	 * Currently disregards multiple instances having the same unit of time (ex. '5s10s' would be read as '5s')
	 */
	function convertTimeLimit(val: string): number {
		val = val.replaceAll(/\s/g, "");
		let tmp: string[] | null = val.match(/\d*h/);
		const hours: number = tmp === null ? 0 : parseInt(tmp.toString());
		tmp = val.match(/\d*m/);
		const minutes: number = tmp === null ? 0 : parseInt(tmp.toString());
		tmp = val.match(/\d*s/);
		const seconds: number = tmp === null ? 0 : parseInt(tmp.toString());
		return 3600 * hours + 60 * minutes + seconds;
	}

	/* The HTML for the page */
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
						id="genCount"
						label={
							<TextWithTooltip
								text="Generation count"
								info="Amount of generations to create before stopping the computaion"
								important="0 disables this option"
							/>
						}
						placeholder={String(defaultGenCount)}
						min={0}
						onChange={(val: number) => {
							setSetupObj({...setupObj, genCount: val ?? defaultGenCount});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<TextInput
						id="timeLimit"
						label={
							<TextWithTooltip
								text="Time limit"
								info="Time before stopping the computation."
								important="Leave blank to disable this option."
								example="Examples: '5s', '1h1m5s'."
							/>
						}
						placeholder={String(defaultTimeLimit)}
						min={1}
						onChange={(event) => {
							const val = event.currentTarget.value;
							let timeLimit: number;
							if (val === "") timeLimit = defaultTimeLimit;
							else timeLimit = convertTimeLimit(val);
							setSetupObj({...setupObj, timeLimit});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="fitnessLimit"
						label={
							<TextWithTooltip
								text="Desired fitness value"
								info="Fitness value to reach to stop the computation."
								important="Leave blank to disable this option."
							/>
						}
						placeholder={String(defaultFitnessLimit)}
						min={0}
						onChange={(val: number) => {
							setSetupObj({...setupObj, fitnessLimit: val ?? defaultFitnessLimit});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="changeLimit"
						label={
							<TextWithTooltip
								text="Limit without change"
								info="Amount of generations created without an improvement before stopping the computation."
								important="Leave blank to disable this option."
							/>
						}
						placeholder={String(defaultChangeLimit)}
						min={0}
						onChange={(val: number) => {
							setSetupObj({...setupObj, changeLimit: val ?? defaultChangeLimit});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="ants"
						label={
							<TextWithTooltip
								text="Number of ants"
								info="The number of ants that traverse each generation. One for every logical CPU"
							/>
						}
						placeholder={String(defaultAnts)}
						min={1}
						step={1}
						precision={0}
						onChange={(val: number) => {
							setSetupObj({...setupObj, ants: val ?? defaultAnts});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="alpha"
						label={
							<TextWithTooltip
								text="Alpha parameter"
								info="How much the pheromone weight statistically."
							/>
						}
						placeholder={String(defaultAlpha)}
						min={0.01}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							setSetupObj({...setupObj, alpha: val ?? defaultAlpha});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="beta"
						label={
							<TextWithTooltip
								text="Beta parameter"
								info="How much the edge length weight statistically."
							/>
						}
						placeholder={String(defaultBeta)}
						min={0.01}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							setSetupObj({...setupObj, beta: val ?? defaultBeta});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="evaporation"
						label={
							<TextWithTooltip
								text="Evaporation parameter"
								info="How much the pheromone evaporates each generation."
							/>
						}
						placeholder={String(defaultEvaporation)}
						min={0.01}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							setSetupObj({...setupObj, evaporation: val ?? defaultEvaporation});
						}}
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
						id="maxPhero"
						label={
							<TextWithTooltip
								text="Maximum pheromone value"
								info="The highest possible pheromone value."
								important="If 0 is given, then the value becomes 1 - 1/(number of nodes)"
							/>
						}
						placeholder={String(defaultMaxPhero)}
						min={0.0}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							if (val === undefined) val = defaultMaxPhero;
							setSetupObj({...setupObj, maxPhero: val});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="minPhero"
						label={
							<TextWithTooltip
								text="Minimum pheromone value"
								info="The lowest possible pheromone value."
								important="If 0 is given, then the value becomes 1/(number of nodes^2)"
							/>
						}
						placeholder={String(defaultMinPhero)}
						min={0.0}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							if (val === undefined) val = defaultMinPhero;
							setSetupObj({...setupObj, minPhero: val});
						}}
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
							if (val > 1) {
								setClusterComputation(false);
								setSetupObj({
									...setupObj,
									clusterComputation: false,
									amountOfRuns: val
								});
							} else {
								setSetupObj({...setupObj, amountOfRuns: val});
							}
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Checkbox
						id="clusterComputation"
						disabled={setupObj.amountOfRuns > 1}
						label="Use cluster computation"
						checked={clusterComputation}
						onChange={(event) => {
							setClusterComputation(event.currentTarget.checked);
							setSetupObj({
								...setupObj,
								clusterComputation: event.currentTarget.checked
							});
						}}
					/>
				</Grid.Col>
			</Grid>
		</Stack>
	);
}
