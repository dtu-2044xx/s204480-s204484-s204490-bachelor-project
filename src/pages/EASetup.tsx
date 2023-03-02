import {
	Button,
	MantineProvider,
	NumberInput,
	SegmentedControl,
	Select,
	Title,
	Text,
	Stack,
	createStyles,
	Box
} from "@mantine/core";
import {useEffect, useState} from "react";
import {useNavigate} from "react-router-dom";
import {invoke} from "@tauri-apps/api/tauri";
import type {EASetupObj} from "../interfaces";
import { open } from '@tauri-apps/api/dialog';


const useStyles = createStyles((theme) => ({
	root: {
		position: 'relative'
	},

	input: {
		//height: 'auto',
		//paddingTop: 18,
		boxShadow: 'none',
		borderRadius: 0,
		//fontSize: theme.fontSizes.sm
	},


	label: {
		// position: 'absolute',
		pointerEvents: 'none',
		fontSize: theme.fontSizes.sm,
		paddingLeft: 4,
		paddingBottom: 4,
		//paddingTop: theme.spacing.md,
		zIndex: 1,
	},
}));

export default function EASetup(): JSX.Element {
	const [filePath, setFilePath] = useState<string>();
	const [genCount, setGenCount] = useState<number>();
	const [mu, setMu] = useState<number>();
	const [lambda, setLambda] = useState<number>();
	const [mutateMethod, setMutateMethod] = useState<string | null>("");
	const [crossMethod, setCrossMethod] = useState<string | null>();
	const [eaType, setEAType] = useState<string>("+");
	const [timeLimit, setTimeLimit] = useState<number>(0);
	const [fitnessLimit, setFitnessLimit] = useState<number>(0);
	const [changeLimit, setChangeLimit] = useState<number>(0);
	/* Determines if the user's input is valid or not */
	const [validInput, setValidInput] = useState<boolean>(false);
	/* A label that says what the user needs to do in order to make their input valid */
	const [validityLabel, setValidityLabel] = useState<string>("");
	/* Used to change the page to render */
	const navigate = useNavigate();
	

	const { classes } = useStyles();

	/* Object for containing all of the user's parameters */
	const setupObj: EASetupObj = {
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
	};

	const getFilepath = async () => {
		try {
			const selectedPath = await open({
				multiple: false,
				title: "Open Text File",
				filters: [{
					name: 'Document',
					extensions: ['tsp']
				}]
			});
			console.log(selectedPath);
			if (!selectedPath) return;
			const path = selectedPath as string;
			setFilePath(path);
			setTextFilePath(path.replace(/^.*[\\\/]/,''))
			
		} catch (err) {
			console.log(err);
		}

	}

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
		if (setupObj.file_path === undefined) {
			setValidInput(false);
			setValidityLabel("A TSP file must be given")
		}else if (setupObj.gen_count === undefined) {
			setValidInput(false);
			setValidityLabel("A generation count must be given.");
		} else if (setupObj.mu === undefined) {
			setValidInput(false);
			setValidityLabel("A µ (mu) value must be given.");
		} else if (setupObj.lambda === undefined) {
			setValidInput(false);
			setValidityLabel("A λ (lambda) value must be given.");
		} else if (setupObj.mutate_method === undefined) {
			setValidInput(false);
			setValidityLabel("A mutation method must be selected.");
		} else if (setupObj.cross_method === undefined) {
			setValidInput(false);
			setValidityLabel("A cross-over method must be selected.");
		} else if (
			setupObj.mutate_method === "none" &&
			setupObj.cross_method === "none"
		) {
			setValidInput(false);
			setValidityLabel(
				"Mutation and cross-over method can not both be none"
			);
		} else {
			setValidInput(true);
			setValidityLabel("The chosen parameters are valid.");
		}
	}

	const [textFilePath, setTextFilePath] = useState<string>("Select TSP File");
	const [placeholderGenCount, setPlaceholderGenCount] = useState<string>("How many generations should be created?");
	const [placeholderMu, setPlaceholderMu] = useState<string>("Population size");
	const [PlaceholderLambda, setPlaceholderLambda] =  useState<string>("Offspring size");
	const [PlaceholderMutateMethod, setPlaceholderMutateMethod] = useState<string>("Pick which mutation method should be used, if any");
	const [PlaceholderCrossMethod, setPlaceholderCrossMethod] = useState<string>("Pick which crossover method should be used, if any");
	/*
	const [PlaceHOlderEaType, setPlaceholderEAType] = useState<string>("");
	const [PlaceholderTimeLimit, setPlaceholderTimeLimit] = useState<string>("");
	const [PlaceholderFitnessLimit, setPlaceholderFitnessLimit] = useState<string>("");
	const [PlaceholderChangeLimit, setPlaceholderChangeLimit] = useState<string>("");
	const [PlaceholderFilePath, setPlaceholderFilePath] = useState<string>("");	
	*/
	
	function setDefaultValues():void {

		if(filePath === undefined || filePath === "eli51.tsp") {
			setTextFilePath("eil51.tsp");
			setFilePath("eil51.tsp");
		}

		if (!genCount){
			setPlaceholderGenCount("500");
			setGenCount(500);
		}
		if (!mu){
			setPlaceholderMu("50");
			setMu(50);
		}
		if (!lambda){
			setPlaceholderLambda("50");
			setLambda(50);
		}
		if (!mutateMethod){
			setPlaceholderMutateMethod("Jump");
			setMutateMethod("jump");
		}
		if (!crossMethod){
			setPlaceholderCrossMethod("None")
			setCrossMethod("none")	
		}
	}

	/* Checks the input everytime the user changes it */
	useEffect(() => {
		console.log(setupObj);
		checkInput();
	}, [setupObj]);

	/* The HTML for the page */
	return (
		<div style={{ marginLeft: 30, marginRight: 30 }}>

		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Stack>
				<Title order={1}>EA Setup</Title>

				<Button
					variant="white"
					onClick={setDefaultValues}>Set Values
				</Button>

				<Button 
					variant="white"
					onClick={getFilepath}>{textFilePath}
				</Button>
				
				<NumberInput
					hideControls
					label="Generation count"
					placeholder={placeholderGenCount}
					withAsterisk
					min={0}
					onChange={(val: number) => {
						setGenCount(val);
						setPlaceholderGenCount("How many generations should be created?");
					}}
					classNames={classes}
				/>
				<NumberInput
					hideControls
					label="CPU timit limit"
					placeholder="A time limit for the computation. 0 or blank disables this limit"
					min={1}
					onChange={(val: number) => {
						setTimeLimit(val);
					}}
					classNames={classes}
				/>
				<NumberInput
					hideControls
					label="Desired fitness value"
					placeholder="Stop computation when a certain fitness value is reached. 0 or blank disables this limit"
					min={1}
					onChange={(val: number) => {
						setFitnessLimit(val);
					}}
					classNames={classes}
				/>
				<NumberInput
					hideControls
					label="Stop if no change is happening"
					placeholder="If the fitness value does not change after X generations, then stop the computation. 0 or blank disables this limit"
					min={0}
					onChange={(val: number) => {
						setChangeLimit(val);
					}}
					classNames={classes}
				/>
				<NumberInput
					hideControls
					label="µ (mu)"
					placeholder={placeholderMu}
					withAsterisk
					min={1}
					onChange={(val: number) => {
						setMu(val);
						setPlaceholderMu("Population size");
					}}
					classNames={classes}
				/>
				<NumberInput
					hideControls
					label="λ (lambda)"
					placeholder={PlaceholderLambda}
					withAsterisk
					min={1}
					onChange={(val: number) => {
						setLambda(val);
						setPlaceholderLambda("Offspring size")
					}}
					classNames={classes}
				/>
				<Select
					label="Mutation method"
					placeholder={PlaceholderMutateMethod}
					data={[
						{value: "none", label: "None"},
						{value: "exchange", label: "Exchange"},
						{value: "jump", label: "Jump"}
					]}
					onChange={setMutateMethod}
					searchable
					nothingFound="That method was not found"
					withAsterisk
					classNames={classes}
				/>
				<Select
					label="Crossover method"
					placeholder={PlaceholderCrossMethod}
					data={[
						{label: "None", value: "none"},
						{label: "Ordered crossover", value: "Ordered"},
						{label: "Position based crossover", value: "Position"}
					]}
					onChange={setCrossMethod}
					searchable
					nothingFound="That method was not found"
					withAsterisk
					classNames={classes}
				/>
				<SegmentedControl
					data={[
						{label: "(µ+λ)", value: "+"},
						{label: "(µ,λ)", value: ","}
					]}
					onChange={setEAType}
				/>
				<Button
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
				<Text ta="center">{validityLabel}</Text>
				
			</Stack>
		</MantineProvider>
		</div>
	);
}
