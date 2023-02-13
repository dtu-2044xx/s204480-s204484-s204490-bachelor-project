import {
	Button,
	MantineProvider,
	NumberInput,
	SegmentedControl,
	Select,
	Title
} from "@mantine/core";
import {useState} from "react";

interface EASetupObj {
	genCount: number | undefined;
	mu: number | undefined;
	lambda: number | undefined;
	mutateMethod: string | null | undefined;
	crossMethod: string | null | undefined;
	eaType: string | undefined;
	timeLimit: number | undefined;
	fitnessLimit: number | undefined;
	changeLimit: number | undefined;
}

export default function EASetup(): JSX.Element {
	const [genCount, setGenCount] = useState<number>();
	const [mu, setMu] = useState<number>();
	const [lambda, setLambda] = useState<number>();
	const [mutateMethod, setMutateMethod] = useState<string | null>();
	const [crossMethod, setCrossMethod] = useState<string | null>();
	const [eaType, setEAType] = useState<string>("+");
	const [timeLimit, setTimeLimit] = useState<number>();
	const [fitnessLimit, setFitnessLimit] = useState<number>();
	const [changeLimit, setChangeLimit] = useState<number>();

	const setupObj: EASetupObj = {
		genCount,
		mu,
		lambda,
		mutateMethod,
		crossMethod,
		eaType,
		timeLimit,
		fitnessLimit,
		changeLimit
	};

	function checkSetup(): void {
		const check =
			setupObj.genCount !== undefined &&
			setupObj.mu !== undefined &&
			setupObj.lambda !== undefined &&
			setupObj.mutateMethod !== undefined &&
			setupObj.crossMethod !== undefined &&
			!(
				setupObj.mutateMethod === "none" &&
				setupObj.crossMethod === "none"
			) &&
			setupObj.eaType !== undefined;
		console.log(check);
		console.log(setupObj);
	}

	return (
		<MantineProvider withGlobalStyles withNormalizeCSS>
			<Title order={1}>EA Setup</Title>
			<NumberInput
				label="Generation count"
				placeholder="How many generations should be created?"
				withAsterisk
				min={0}
				onChange={(val: number) => {
					setGenCount(val);
				}}
			/>
			<NumberInput
				label="CPU timit limit"
				placeholder="A time limit for the computation. 0 or blank disables this limit"
				min={1}
				onChange={(val: number) => {
					setTimeLimit(val);
				}}
			/>
			<NumberInput
				label="Desired fitness value"
				placeholder="Stop computation when a certain fitness value is reached. 0 or blank disables this limit"
				min={1}
				onChange={(val: number) => {
					setFitnessLimit(val);
				}}
			/>
			<NumberInput
				label="Stop if no change is happening"
				placeholder="If the fitness value does not change after X generations, then stop the computation. 0 or blank disables this limit"
				min={0}
				onChange={(val: number) => {
					setChangeLimit(val);
				}}
			/>
			<NumberInput
				label="µ"
				placeholder="Population size"
				withAsterisk
				min={1}
				onChange={(val: number) => {
					setMu(val);
				}}
			/>
			<NumberInput
				label="λ"
				placeholder="Offspring size"
				withAsterisk
				min={1}
				onChange={(val: number) => {
					setLambda(val);
				}}
			/>
			<Select
				label="Mutation method"
				placeholder="Pick which mutation method should be used, if any"
				data={[
					{value: "none", label: "None"},
					{value: "exchange", label: "Exchange"},
					{value: "jump", label: "Jump"}
				]}
				onChange={setMutateMethod}
				searchable
				nothingFound="That method was not found"
				withAsterisk
			/>
			<Select
				label="Crossover method"
				placeholder="Pick which crossover method should be used, if any"
				data={[
					{label: "None", value: "none"},
					{label: "Ordered crossover", value: "Ordered"},
					{label: "Position based crossover", value: "Position"}
				]}
				onChange={setCrossMethod}
				searchable
				nothingFound="That method was not found"
				withAsterisk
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
				onClick={checkSetup}
			>
				Start computation
			</Button>
		</MantineProvider>
	);
}
