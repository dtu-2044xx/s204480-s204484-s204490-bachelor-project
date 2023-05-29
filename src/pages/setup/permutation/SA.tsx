/** File primarily written by Peter (s204484)
 *  Styling by Mathias (s204480)
 *  Cluster features add by Gustav (s204490)
 */
import {Stack, Grid, NumberInput, Select, Checkbox, Button} from "@mantine/core";
import {useEffect, useState} from "react";
import {invoke} from "@tauri-apps/api/tauri";
import type {BenchFileData, KSFileData, SAPermSetup, TSPFileData} from "../../../rustTypes";
import FilePicker from "../../../components/FilePicker";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import {TextWithTooltip} from "../../../components/Tooltip";
import {
	coolingSchedules,
	mutationFunctions,
	premadeFiles,
	permutationProblems
} from "../../../functions";
import {type Settings} from "../../SettingsPage";
import TSPMaker from "../../../components/TSPMaker";

export default function SetupPermutationSA(settings: Settings): JSX.Element {
	// Default values
	const defaultFilePath = "eil51.tsp";
	const defaultStartTemperature = 0;
	const defaultCoolingSchedule = coolingSchedules[0].value;
	const defaultMutationFunc = mutationFunctions[4].value;
	const defaultAmountOfRuns = 1;
	const defaultProblem = permutationProblems.tsp;
	const defaultDeterministicSearch = false;
	const dirPermLib = "PermLib/";

	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(true);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Determines if the data of the run should be shown in real time or when the run is finished */
	const [turnOffComputationPage, setTurnOffComputationPage] = useState<boolean>(false);
	/** Name of the chosen premade problem file */
	const [premadeFile, setPremadeFile] = useState<string | null>(null);
	/** If a file was uploaded it is stored here */
	const [fileDataIn, setFileDataIn] = useState<KSFileData | TSPFileData | BenchFileData>();
	/** Determines if a precomputed file was uploaded */
	const [preComputed, setPreComputed] = useState<boolean>(false);
	/* Object for containing all of the user's parameters. It is sent to the backend */
	const [setupObj, setSetupObj] = useState<SAPermSetup>({
		filePath: dirPermLib + defaultFilePath,
		startTemperature: defaultStartTemperature,
		coolingSchedule: defaultCoolingSchedule,
		mutationMethod: defaultMutationFunc,
		amountOfRuns: defaultAmountOfRuns,
		deterministicSearch: defaultDeterministicSearch,
		problemType: defaultProblem
	});

	/** Gives the app shell the appropiate parameters for this page */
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
				<Checkbox
					id="deterministicSearch"
					label={
						<TextWithTooltip
							label="Local Search"
							info="Whether or not deterministic, local search should be done after reaching an end condition."
						/>
					}
					checked={setupObj.deterministicSearch}
					onChange={(event) => {
						setSetupObj({
							...setupObj,
							deterministicSearch: event.currentTarget.checked
						});
					}}
				/>
				<Button
					disabled={preComputed || setupObj.amountOfRuns > 1}
					onClick={() => {
						invoke<boolean>("check_cluster_status")
							.then((clusterReady) => {
								if (!clusterReady) {
									setValidityLabel(
										"Make sure the cluster is online, that the correct IP address is being used and that it has workers connected"
									);
								} else {
									const ws = new WebSocket(
										"ws://" + String(settings.settingsParam.centralIp)
									);

									ws.onopen = () => {
										ws.send(
											'{"SetupObj":{"PermSetup":{"SAPermSetup":' +
												JSON.stringify(setupObj) +
												"}}}"
										);
									};
									setValidityLabel(
										"Parameters was sent to cluster. The results will be shown in the Results page when its done"
									);
								}
							})
							.catch((err) => {
								console.log("Failed to check status of cluster: ", err);
							});
					}}
				>
					Execute run on cluster
				</Button>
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
					? "/ComputationMultiple"
					: "/Computation" + setupObj.problemType.toUpperCase(),
			state: {fileDataIn, turnOffComputationPage, type: "Permutation"},
			problem: setupObj.problemType,
			preComputed
		}
	});

	/* When called it starts the SA computation with the user's parameters. */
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

	/* Checks the input everytime the user changes it */
	useEffect(() => {
		checkInput();
	}, [setupObj]);

	return (
		<Stack>
			<FilePicker
				buttonText="Upload problem or precomputed file"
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
						label="Premade files"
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
						id="startTemperature"
						disabled={preComputed}
						className="test"
						label={
							<TextWithTooltip
								label="Start Temperature"
								important="A start temperature of 0 sets the start temperature to the number of cities squared."
							/>
						}
						placeholder={String(defaultStartTemperature)}
						min={0}
						precision={2}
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
								label="Cooling Schedule"
								info="Function used for decreasing the temperature"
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
								label="Mutation function"
								info="Function used for mutating offspring"
							/>
						}
						placeholder={defaultMutationFunc}
						data={[
							mutationFunctions[4],
							mutationFunctions[5],
							mutationFunctions[6],
							mutationFunctions[7]
						]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								mutationMethod: val ?? defaultMutationFunc
							});
						}}
						searchable
						nothingFound="That function was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="numberOfRuns"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Amount of Runs"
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
			<TSPMaker algorithmToRun="setup_perm_sa" setupObj={setupObj} validInput={validInput} />
		</Stack>
	);
}
