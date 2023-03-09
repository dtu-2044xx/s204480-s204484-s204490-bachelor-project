import {
	Button,
	MantineProvider,
	NumberInput,
	SegmentedControl,
	Select,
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
import type {EASetupObj} from "../interfaces";
import {open} from "@tauri-apps/api/dialog";

const useStyles = createStyles((theme) => ({
	root: {
		position: "relative"
	},

	input: {
		// height: 'auto',
		// paddingTop: 18,
		boxShadow: "none",
		borderRadius: 0
		// fontSize: theme.fontSizes.sm
	},

	label: {
		// position: 'absolute',
		pointerEvents: "none",
		fontSize: theme.fontSizes.sm,
		paddingLeft: 4,
		paddingBottom: 4,
		// paddingTop: theme.spacing.md,
		zIndex: 1
	}
}));

export default function EASetup(): JSX.Element {
	const defaultGenCount = 2_000,
		defaultMu = 1,
		defaultLambda = 1,
		defaultMutateMethod = "2-opt",
		defaultCrossoverMethod = "none",
		defaultEAType = "+",
		defaultTimeLimit = 0,
		defaultFitnessLimit = 0,
		defaultChangeLimit = 0,
		defaultFilePath = "eil51.tsp",
		filePathInfo = "Select TSP File. Default is " + defaultFilePath,
		[genCount, setGenCount] = useState<number>(defaultGenCount),
		[mu, setMu] = useState<number>(defaultMu),
		[lambda, setLambda] = useState<number>(defaultLambda),
		[mutateMethod, setMutateMethod] = useState<string>(defaultMutateMethod),
		[crossMethod, setCrossMethod] = useState<string>(defaultCrossoverMethod),
		[eaType, setEAType] = useState<string>(defaultEAType),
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
		[textFilePath, setTextFilePath] = useState<string>(filePathInfo),
		{classes} = useStyles(),
		/* Object for containing all of the user's parameters */
		setupObj: EASetupObj = {
			file_path: filePath,
			gen_count: genCount,
			mu,
			lambda,
			mutate_method: mutateMethod,
			cross_method: crossMethod,
			ea_type: eaType,
			time_limit: timeLimit,
			fitness_limit: fitnessLimit,
			change_limit: changeLimit
		},
		getFilepath = async (): Promise<void> => {
			try {
				const selectedPath = await open({
					multiple: false,
					title: "Open Text File",
					filters: [
						{
							name: "Document",
							extensions: ["tsp"]
						}
					]
				});
				console.log(selectedPath);
				if (selectedPath === null) return;
				const path = selectedPath as string;
				setFilePath(path);
				setTextFilePath(path.replace(/^.*[\\/]/, ""));
			} catch (err) {
				console.log(err);
			}
		};

	/* When called it starts the EA computation with the user's parameters. */
	function startEA(): void {
		invoke("setup_ea", {setup: setupObj})
			.then(() => {
				console.log("Successfully sent EA request to backend.");
			})
			.catch(() => {
				console.log("Failed to send EA request to backend.");
			});
	}

	/* Sets the validInput and validityLabel variables to what is appropiate, depending on the user's current input */
	function checkInput(): void {
		if (setupObj.gen_count === 0 && setupObj.time_limit === 0 && setupObj.change_limit === 0) {
			setValidInput(false);
			if (setupObj.fitness_limit === 0)
				setValidityLabel("An end condition has to be chosen.");
			else
				setValidityLabel(
					"Desired fitness cannot be the only end condition as it might not be possible to reach."
				);
		} else if (setupObj.mutate_method === "none" && setupObj.cross_method === "none") {
			setValidInput(false);
			setValidityLabel("Method for mutation and crossover cannot both be none.");
		} else if (
			setupObj.cross_method !== "none" &&
			setupObj.mu !== undefined &&
			setupObj.mu < 2
		) {
			setValidInput(false);
			setValidityLabel("To use crossover, a population size of at least 2 is required.");
		} else if (setupObj.ea_type === ",") {
			setValidInput(false);
			setValidityLabel(
				"(µ,λ)-EA has not been implemented yet, so please choose (µ+λ)-EA instead."
			);
		} else if (setupObj.cross_method === "position") {
			setValidInput(false);
			setValidityLabel(
				"Position based crossover has not been implemented yet, so please choose another crossover method."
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
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Stack style={{paddingLeft: 30, paddingRight: 30, paddingBottom: 20}}>
				<Title id="title" order={1}>
					EA Setup
				</Title>
				<Grid>
					<Button id="fileBtn" fullWidth radius={0} variant="white" onClick={getFilepath}>
						{textFilePath}
					</Button>
				</Grid>
				<Grid>
					<Grid.Col md={6}>
						<NumberInput
							id="genCount"
							hideControls
							label="Generation count"
							placeholder={`Amount of generations to create before stopping the computaion. Default is ${defaultGenCount}. 0 disables this option.`}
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
							id="mu"
							hideControls
							label="Population size ('µ' or 'mu')"
							placeholder={`Amount of individuals in the population. Default is ${defaultMu}.`}
							min={1}
							onChange={(val: number) => {
								if (val === undefined) val = defaultMu;
								setMu(val);
							}}
							classNames={classes}
						/>
					</Grid.Col>
					<Grid.Col md={6}>
						<NumberInput
							id="lambda"
							hideControls
							label="Offspring count ('λ' or 'lambda')"
							placeholder={`Amount of offspring created each generation. Default is ${defaultLambda}.`}
							min={1}
							onChange={(val: number) => {
								if (val === undefined) val = defaultLambda;
								setLambda(val);
							}}
							classNames={classes}
						/>
					</Grid.Col>
					<Grid.Col md={6}>
						<Select
							id="mutateMethod"
							label="Mutation method"
							placeholder={`Method used for mutating offspring. Default is ${defaultMutateMethod}.`}
							data={[
								{value: "none", label: "None"},
								{value: "2-opt", label: "2-opt"},
								{value: "exchange", label: "Exchange"},
								{value: "jump", label: "Jump"}
							]}
							onChange={(val: string) => {
								setMutateMethod(val);
							}}
							searchable
							nothingFound="That method was not found"
							classNames={classes}
						/>
					</Grid.Col>
					<Grid.Col md={6}>
						<Select
							id="crossoverMethod"
							label="Crossover method"
							placeholder={`Method used for mixing parents to create offspring. Default is ${defaultCrossoverMethod}.`}
							data={[
								{value: "none", label: "None (clone an individual)"},
								{value: "order", label: "Order crossover"},
								{value: "position", label: "Position based crossover"}
							]}
							onChange={(val: string) => {
								setCrossMethod(val);
							}}
							searchable
							nothingFound="That method was not found"
							classNames={classes}
						/>
					</Grid.Col>
				</Grid>
				<SegmentedControl
					id="eaType"
					data={[
						{label: "(µ+λ)", value: "+"},
						{label: "(µ,λ)", value: ","}
					]}
					onChange={setEAType}
				/>
				<Button
					id="startBtn"
					variant="gradient"
					gradient={{from: "indigo", to: "purple"}}
					onClick={() => {
						startEA();
						navigate("/TSPComputation");
					}}
					disabled={!validInput}
				>
					Start computation
				</Button>
				<Text id="validity" ta="center">
					{validityLabel}
				</Text>
			</Stack>
		</MantineProvider>
	);
}
