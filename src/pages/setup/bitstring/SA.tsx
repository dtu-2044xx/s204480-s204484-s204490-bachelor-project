/** File primarily written by Gustav (s204490)
 *  Styling by Mathias (s204480)
 *  Turn off computation page updating feature added by Peter (s204484)
 */
import {Stack, NumberInput, Select, Grid, Checkbox, Button} from "@mantine/core";
import {invoke} from "@tauri-apps/api/tauri";
import {useEffect, useState} from "react";
import {appShellPropsSetter} from "../../../components/AppShellProps";
import type {BenchFileData, KSFileData, SABitsSetup, TSPFileData} from "../../../rustTypes";
import {TextWithTooltip} from "../../../components/Tooltip";
import {
	coolingSchedules,
	mutationFunctions,
	premadeBitstringFiles,
	bitstringProblems
} from "../../../functions";
import FilePicker from "../../../components/FilePicker";
import {type Settings} from "../../SettingsPage";

export default function SetupBitstringSA(settings: Settings): JSX.Element {
	// Default values
	const defaultStartTemperature = 0;
	const defaultCoolingSchedule = coolingSchedules[0].value;
	const defaultMutationFunction = mutationFunctions[2].value;
	const defaultMutationProbability = 0;
	const defaultAmountOfRuns = 1;
	const defaultFilePath = "test.ks";
	const defaultProblem = bitstringProblems.ks;
	const dirBitLib = "BitLib/";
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
	const [setupObj, setSetupObj] = useState<SABitsSetup>({
		startTemperature: defaultStartTemperature,
		coolingSchedule: defaultCoolingSchedule,
		bitstrSize: 0,
		fitnessFunc: "",
		mutationFunc: defaultMutationFunction,
		mutationProbability: defaultMutationProbability,
		amountOfRuns: defaultAmountOfRuns,
		path: dirBitLib + defaultFilePath,
		problemType: defaultProblem
	});

	/** Gives the app shell the appropiate parameters for this page */
	appShellPropsSetter({
		headerText: "SA Bitstring Setup",
		footer: {
			message: [{text: validityLabel}]
		},
		backTo: "/SetupBitstringSA",
		aside: {
			data: Object.entries(setupObj).map((element) => {
				return {description: element[0], value: element[1]};
			})
		},
		asideExtra: (
			<Stack>
				<Checkbox
					id="turnOffComputationPage"
					disabled={preComputed}
					label="Turn off computation page"
					checked={turnOffComputationPage}
					onChange={(event) => {
						setTurnOffComputationPage(event.currentTarget.checked);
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
										"ws://" + settings.settingsParam.centralIp
									);

									ws.onopen = () => {
										ws.send(
											'{"SetupObj":{"BitsSetup":{"SABitsSetup":' +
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
					: "/Computation" + String(setupObj.problemType.toUpperCase()),
			state: {fileDataIn, turnOffComputationPage, type: "Bitstring"},
			problem: setupObj.problemType,
			preComputed
		}
	});

	/* When called it starts the SA computation with the user's parameters. */
	function startSA(): void {
		invoke("setup_bit_sa", {setup: setupObj})
			.then(() => {
				console.log("Successfully sent SA benchmark request to backend.");
			})
			.catch(() => {
				console.log("Failed to send SA benchmark request to backend.");
			});
	}

	/* Sets the validInput and validityLabel variables to what is appropiate, depending on the user's current input */
	function checkInput(): void {
		if (!((setupObj.problemType as bitstringProblems) in bitstringProblems)) {
			setValidInput(false);
			setValidityLabel(
				"You have choosen a problem that is not supported for this bitstring algorithm"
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

	/* The HTML for the page */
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
				setJSON={setFileDataIn}
				setFileIsPreComputed={setPreComputed}
			/>
			<Select
				value={premadeFile}
				id="ressourceFileSelect"
				label={
					<TextWithTooltip label="Premade files" info="Premade bitstring problem files" />
				}
				placeholder={setupObj.path.slice(
					setupObj.path.lastIndexOf("/") + 1,
					setupObj.path.lastIndexOf(".")
				)}
				data={premadeBitstringFiles}
				onChange={(val: string) => {
					setPremadeFile(val);
					setPreComputed(false);
					setSetupObj({
						...setupObj,
						path: dirBitLib + val ?? defaultFilePath,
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
						label={
							<TextWithTooltip
								label="Start Temperature"
								info="A start temperature of 0 sets the start temperature to the number of bits squared"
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
						id="cooling"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Cooling Schedule"
								info="Function used for decreasing the temperature."
							/>
						}
						placeholder={String(defaultCoolingSchedule)}
						data={[coolingSchedules[0], coolingSchedules[1]]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								coolingSchedule: val ?? defaultCoolingSchedule
							});
						}}
						searchable
						nothingFound="That function was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<Select
						id="mutateMethod"
						disabled={preComputed}
						label={
							<TextWithTooltip
								label="Mutation function"
								info="Function used for mutating offspring."
							/>
						}
						placeholder={defaultMutationFunction}
						data={[mutationFunctions[2], mutationFunctions[0], mutationFunctions[1]]}
						onChange={(val: string) => {
							setSetupObj({
								...setupObj,
								mutationFunc: val ?? defaultMutationFunction
							});
						}}
						searchable
						nothingFound="That function was not found"
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="mutatationProbability"
						disabled={
							setupObj.mutationFunc !== mutationFunctions[0].value &&
							setupObj.mutationFunc !== mutationFunctions[1].value
						}
						label={
							<TextWithTooltip
								label="Mutation Probability"
								info={`Probability of flipping each bit. Only used with "${
									mutationFunctions[0].label === undefined
										? mutationFunctions[0].value
										: mutationFunctions[0].label
								}" and "${
									mutationFunctions[1].label === undefined
										? mutationFunctions[1].value
										: mutationFunctions[1].label
								}"`}
								important="0 sets it to default."
							/>
						}
						placeholder={String(defaultMutationProbability)}
						min={0}
						max={1}
						precision={3}
						onChange={(val: number) => {
							setSetupObj({
								...setupObj,
								mutationProbability: val ?? defaultMutationProbability
							});
						}}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="numberOfRuns"
						disabled={preComputed}
						hideControls
						label={
							<TextWithTooltip
								label="Amount of Runs"
								info="The amount of times to run these configurations concurrently."
							/>
						}
						placeholder={String(defaultAmountOfRuns)}
						min={1}
						onChange={(val: number) => {
							setSetupObj({...setupObj, amountOfRuns: val ?? defaultAmountOfRuns});
						}}
					/>
				</Grid.Col>
			</Grid>
		</Stack>
	);
}
