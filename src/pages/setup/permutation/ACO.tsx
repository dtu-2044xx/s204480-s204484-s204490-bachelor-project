import {
	Button,
	NumberInput,
	SegmentedControl,
	Title,
	Text,
	Stack,
	TextInput,
	createStyles,
	Grid
} from "@mantine/core";
import {useEffect, useState} from "react";
import {useNavigate} from "react-router-dom";
import {invoke} from "@tauri-apps/api/tauri";
import type {ACOPermSetup} from "../../../RustTypes";
import FilePicker from "../../../components/FilePicker";

const useStyles = createStyles((theme) => ({
	root: {
		position: "relative"
	},

	input: {
		boxShadow: "none",
		borderRadius: 0
	},

	label: {
		pointerEvents: "none",
		fontSize: theme.fontSizes.sm,
		paddingLeft: 4,
		paddingBottom: 4,
		zIndex: 1
	}
}));

export default function SetupPermutationACO(): JSX.Element {
	const defaultGenCount = 2_000,
		defaultEvaporation = 0.5,
		defaultMMASTypeStr = "Star",
		defaultAlpha = 1,
		defaultBeta = 1,
		defaultTimeLimit = 0,
		defaultFitnessLimit = 0,
		defaultChangeLimit = 0,
		defaultFilePath = "eil51.tsp",
		[genCount, setGenCount] = useState<number>(defaultGenCount),
		[alpha, setAlpha] = useState<number>(defaultAlpha),
		[beta, setBeta] = useState<number>(defaultBeta),
		[evaporation, setEvaporation] = useState<number>(defaultEvaporation),
		[mmasTypeStr, setMMASTypeStr] = useState<string>(defaultMMASTypeStr),
		[timeLimit, setTimeLimit] = useState<number>(defaultTimeLimit),
		[fitnessLimit, setFitnessLimit] = useState<number>(defaultFitnessLimit),
		[changeLimit, setChangeLimit] = useState<number>(defaultChangeLimit),
		/* Determines if the user's input is valid or not */
		[validInput, setValidInput] = useState<boolean>(true),
		/* A label that says what the user needs to do in order to make their input valid */
		[validityLabel, setValidityLabel] = useState<string>(""),
		/* Used to change the page to render */
		navigate = useNavigate(),
		[filePath, setFilePath] = useState<string>(defaultFilePath),
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		[problem, setProblem] = useState<string>(),
		{classes} = useStyles(),
		/* Object for containing all of the user's parameters */
		setupObj: ACOPermSetup = {
			filePath,
			genCount,
			timeLimit,
			fitnessLimit,
			changeLimit,
			alpha,
			beta,
			evaporation,
			mmasTypeStr
		};

	/* When called it starts the ACO computation with the user's parameters. */
	function startPermACO(): void {
		invoke("setup_perm_aco", {setup: setupObj})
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
		} else {
			setValidInput(true);
			setValidityLabel("");
		}
	}

	/* Checks the input everytime the user changes it */
	useEffect(() => {
		console.log(setupObj);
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
			<Title id="title" order={1}>
				ACO Permutation Setup
			</Title>
			<FilePicker
				buttonText="Choose Problem"
				setFilePath={setFilePath}
				setProblem={setProblem}
				defaultFilePath={defaultFilePath}
			/>
			<Grid>
				<Grid.Col md={6}>
					<NumberInput
						id="genCount"
						hideControls
						label="Generation count"
						placeholder={`Amount of generations to create before stopping the computaion. Default is ${defaultGenCount}. 0 disables this option.`}
						withAsterisk
						min={0}
						onChange={(val: number) => {
							if (val === undefined) val = defaultGenCount;
							setGenCount(val);
						}}
						classNames={classes}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<TextInput
						id="timeLimit"
						label="Time limit"
						placeholder="Time before stopping the computation. Leave blank to disable this option. Examples: '5s', '1h1m5s'."
						min={1}
						onChange={(event) => {
							const val = event.currentTarget.value;
							let timeLimit: number;
							if (val === "") timeLimit = defaultTimeLimit;
							else timeLimit = convertTimeLimit(val);
							setTimeLimit(timeLimit);
						}}
						classNames={classes}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="fitnessLimit"
						hideControls
						label="Desired fitness value"
						placeholder="Fitness value to reach to stop the computation. Leave blank to disable this option."
						min={0}
						onChange={(val: number) => {
							if (val === undefined) val = defaultFitnessLimit;
							setFitnessLimit(val);
						}}
						classNames={classes}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="changeLimit"
						hideControls
						label="Limit without change"
						placeholder="Amount of generations created without an improvement before stopping the computation. Leave blank to disable this option."
						min={0}
						onChange={(val: number) => {
							if (val === undefined) val = defaultChangeLimit;
							setChangeLimit(val);
						}}
						classNames={classes}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="alpha"
						hideControls
						label="Alpha parameter"
						placeholder={`How much the pheromone weight statistically. Default is ${defaultAlpha}.`}
						withAsterisk
						min={0.01}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							if (val === undefined) val = defaultAlpha;
							setAlpha(val);
						}}
						classNames={classes}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="beta"
						hideControls
						label="Beta parameter"
						placeholder={`How much the edge length weight statistically. Default is ${defaultBeta}.`}
						withAsterisk
						min={0.01}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							if (val === undefined) val = defaultBeta;
							setBeta(val);
						}}
						classNames={classes}
					/>
				</Grid.Col>
				<Grid.Col md={6}>
					<NumberInput
						id="evaporation"
						hideControls
						label="Evaporation parameter"
						placeholder={`How much the pheromone evaporates each generation. Default is ${defaultEvaporation}.`}
						withAsterisk
						min={0.01}
						step={0.01}
						precision={2}
						onChange={(val: number) => {
							if (val === undefined) val = defaultEvaporation;
							setEvaporation(val);
						}}
						classNames={classes}
					/>
				</Grid.Col>
			</Grid>
			<SegmentedControl
				id="mmasType"
				data={[
					{label: "MMAS*", value: "Star"},
					{label: "MMAS", value: "NonStar"}
				]}
				onChange={setMMASTypeStr}
			/>
			<Button
				id="startBtn"
				variant="gradient"
				gradient={{from: "indigo", to: "purple"}}
				onClick={() => {
					startPermACO();
					navigate("/ComputationTSP");
				}}
				disabled={!validInput}
			>
				Start computation
			</Button>
			<Text id="validity" ta="center">
				{validityLabel}
			</Text>
		</Stack>
	);
}
