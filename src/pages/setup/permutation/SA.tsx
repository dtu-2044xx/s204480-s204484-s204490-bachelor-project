import {Stack, Grid, NumberInput, Select, Checkbox} from "@mantine/core";
import {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import type {SAPermSetup} from "../../../rustTypes";
import FilePicker from "../../../components/FilePicker";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import {coolingSchedules, mutationMethods, premadeFiles} from "../../../functions";
import {permutationProblems} from "../../../interfaces";
import {type TSPFileData} from "../../computation/TSP";

export default function SetupPermutationSA(): JSX.Element {
	// Default values
	const defaultFilePath = "eil51.tsp";
	const defaultStartTemperature = 0;
	const defaultCoolingSchedule = coolingSchedules[0].value;
	const defaultMutationMethod = mutationMethods[4].value;
	const defaultAmountOfRuns = 1;
	const defaultProblem = permutationProblems.tsp;
	const defaultDeterministicSearch = false;
	const dirPermLib = "PermLib/";

	// Object with user's parameters
	const [setupObj, setSetupObj] = useState<SAPermSetup>({
		filePath: dirPermLib + defaultFilePath,
		startTemperature: defaultStartTemperature,
		coolingSchedule: defaultCoolingSchedule,
		mutationMethod: defaultMutationMethod,
		amountOfRuns: defaultAmountOfRuns,
		deterministicSearch: defaultDeterministicSearch,
		problemType: defaultProblem
	});

	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(true);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Determines if the data of the run should be shown in real time or when the run is finished */
	const [turnOffComputationPage, setTurnOffComputationPage] = useState<boolean>(false);
	const [premadeFile, setPremadeFile] = useState<string | null>(null);
	const [fileDataIn, setFileDataIn] = useState<TSPFileData>();
	const [preComputed, setPreComputed] = useState<boolean>(false);

	appShellPropsSetter({
		headerText: "SA Permutation Setup",
		footer: {
			message: [{text: validityLabel}]
		},
		backTo: "/SetupPermutationSA",
		aside: {
			data: Object.entries(setupObj).map((element) => {
				return {description: element[0], value: element[1]};
			})
		},
		asideExtra: (
			<Stack>
				<Checkbox
					id="turnOffComputationPage"
					label="Turn off computation page"
					disabled={preComputed}
					checked={turnOffComputationPage}
					onChange={(event) => {
						setTurnOffComputationPage(event.currentTarget.checked);
					}}
				/>
			</Stack>
		),
		hide: {
			burger: false,
			startComputation: false,
			navBar: false,
			BackToSetup: true,
			aside: false,
			asideData: true
		},
		computation: {
			validInput,
			start: preComputed
				? () => {
						console.log(
							"Going to page: ",
							"/Computation" + setupObj.problemType.toUpperCase()
						);
				  }
				: startSA,
			link:
				setupObj.amountOfRuns > 1 && !preComputed
					? "/ComputationPermMultiple"
					: "/Computation" + setupObj.problemType.toUpperCase(),
			state: {fileDataIn, turnOffComputationPage},
			problem: setupObj.problemType,
			preComputed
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

	/* Sets the validInput and validityLabel variables to what is appropiate, depending on the user's current input */
	function checkInput(): void {
		if (!((setupObj.problemType as permutationProblems) in permutationProblems)) {
			setValidInput(false);
			setValidityLabel(
				"You have choosen a problem that is not supported for this permutation algorithm"
			);
		} else {
			setValidInput(true);
			setValidityLabel("");
		}
	}

	useEffect(() => {
		checkInput();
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
				setJSON={setFileDataIn}
				setFileIsPreComputed={setPreComputed}
			/>
			<Select
				value={premadeFile}
				id="ressourceFileSelect"
				label={
					<TextWithTooltip
						text="Premade files"
						info="Premade permutation problem files. It includes TSPLib"
					/>
				}
				placeholder={setupObj.filePath.slice(
					setupObj.filePath.lastIndexOf("/") + 1,
					setupObj.filePath.lastIndexOf(".")
				)}
				data={premadeFiles}
				onChange={(val: string) => {
					setPremadeFile(val);
					setPreComputed(false);
					setSetupObj({
						...setupObj,
						filePath: dirPermLib + val ?? defaultFilePath,
						problemType: val.replace(/^.*\./, "")
					});
					const filePickerText: HTMLElement | null =
						document.querySelector("#filePickerText");
					filePickerText && (filePickerText.innerHTML = "Choose Problem");

					const filePickerAlert: HTMLElement | null =
						document.querySelector("#filePickerAlert");
					filePickerAlert?.setAttribute("hidden", "true");
				}}
				searchable
				nothingFound="That file was not found"
			/>
			<Grid>
				<Grid.Col md={6}>
					<NumberInput
						id="StartTemperature"
						disabled={preComputed}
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
						disabled={preComputed}
						label={
							<TextWithTooltip
								text="Cooling Schedule"
								info="Method used for decreasing the temperature"
							/>
						}
						placeholder={defaultCoolingSchedule}
						data={[coolingSchedules[0], coolingSchedules[1]]}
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
						disabled={preComputed}
						label={
							<TextWithTooltip
								text="Mutation method"
								info="Method used for mutating offspring"
							/>
						}
						placeholder={defaultMutationMethod}
						data={[
							mutationMethods[4],
							mutationMethods[5],
							mutationMethods[6],
							mutationMethods[7]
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
						disabled={preComputed}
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
						disabled={preComputed}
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
