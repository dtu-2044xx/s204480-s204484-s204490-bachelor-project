/** File written by everyone */
import {type SelectItem} from "@mantine/core";
import type {BenchDatafile, KSDatafile, TSPDatafile} from "./rustTypes";

/** Convert string containing a binary number into an array of integers, with a given size.
 * Function written by Gustav (s204490)
 */
export function strToBits(str: string, size: number): number[] {
	const res: number[] = Array<number>(str.length).fill(0);
	for (let i = 0; i < str.length; i++) {
		if (str.charAt(i) === "1") res[i] = 1;
	}
	if (str.length < size) {
		const tmp: number[] = Array<number>(size - str.length).fill(0);
		return tmp.concat(res);
	} else if (str.length > size) {
		return res.slice(0, size);
	} else {
		return res;
	}
}

/**
 * Function written by Peter (s204484)
 * Takes a string as argument and returns a boolean an integer being the amount of seconds specified in the string.
 * @param input The input that should be parsed to a time in seconds
 * @returns An array of two elements. The first being whether or not the input was valid, and the second being the time limit in seconds.
 * Example inputs: '5', '5s', '1h1m5s'.
 */
export function convertTimeLimit(input: string): [boolean, number] {
	input = input.replaceAll(/\s/g, "");
	// If input is simply a number, assume it's a time in seconds
	if (!isNaN(parseInt(input)) && input.length === parseInt(input).toString().length) {
		return [true, parseInt(input)];
	}
	// Parse hours and remove from original input
	let tmp: string[] | null = input.match(/\d*h/);
	const [newInput, hours] = timeLimitHelper(input, tmp);
	input = newInput;

	// Parse minutes and remove from original input
	tmp = input.match(/\d*m/);
	const [newInput2, minutes] = timeLimitHelper(input, tmp);
	input = newInput2;

	// Parse seconds and remove from original input
	tmp = input.match(/\d*s/);
	const [newInput3, seconds] = timeLimitHelper(input, tmp);
	input = newInput3;

	const timeInSeconds = 3600 * hours + 60 * minutes + seconds;
	const valid = input === "" && timeInSeconds !== 0 && !isNaN(timeInSeconds);
	return [valid, timeInSeconds];
}
/**
 * Function written by Peter (s204484)
 * Helper function for `convertTimeLimit`
 * @param input The string including the value to find
 * @param regEx The regEx used to search the input
 * @returns An array of two elements. The first being the provided input without the matched regEx, and the second being the value that was matched without the time unit
 */
function timeLimitHelper(input: string, regEx: string[] | null): [string, number] {
	let value: number = 0;
	if (regEx !== null) {
		input = input.replace(regEx.toString(), "");
		value = parseInt(regEx.toString());
	}
	return [input, value];
}

export const premadeFiles = [
	{value: "a280.tsp", label: "a280 (TSP)"},
	{value: "berlin52.tsp", label: "berlin52 (TSP)"},
	{value: "bier127.tsp", label: "bier127 (TSP)"},
	{value: "brd14051.tsp", label: "brd14051 (TSP)"},
	{value: "ch130.tsp", label: "ch130 (TSP)"},
	{value: "ch150.tsp", label: "ch150 (TSP)"},
	{value: "d1291.tsp", label: "d1291 (TSP)"},
	{value: "d15112.tsp", label: "d15112 (TSP)"},
	{value: "d1655.tsp", label: "d1655 (TSP)"},
	{value: "d18512.tsp", label: "d18512 (TSP)"},
	{value: "d198.tsp", label: "d198 (TSP)"},
	{value: "d2103.tsp", label: "d2103 (TSP)"},
	{value: "d493.tsp", label: "d493 (TSP)"},
	{value: "d657.tsp", label: "d657 (TSP)"},
	{value: "eil101.tsp", label: "eil101 (TSP)"},
	{value: "eil51.tsp", label: "eil51 (TSP)"},
	{value: "eil76.tsp", label: "eil76 (TSP)"},
	{value: "fl1400.tsp", label: "fl1400 (TSP)"},
	{value: "fl1577.tsp", label: "fl1577 (TSP)"},
	{value: "fl3795.tsp", label: "fl3795 (TSP)"},
	{value: "fl417.tsp", label: "fl417 (TSP)"},
	{value: "fnl4461.tsp", label: "fnl4461 (TSP)"},
	{value: "gil262.tsp", label: "gil262 (TSP)"},
	{value: "kroA100.tsp", label: "kroA100 (TSP)"},
	{value: "kroA150.tsp", label: "kroA150 (TSP)"},
	{value: "kroA200.tsp", label: "kroA200 (TSP)"},
	{value: "kroB100.tsp", label: "kroB100 (TSP)"},
	{value: "kroB150.tsp", label: "kroB150 (TSP)"},
	{value: "kroB200.tsp", label: "kroB200 (TSP)"},
	{value: "kroC100.tsp", label: "kroC100 (TSP)"},
	{value: "kroD100.tsp", label: "kroD100 (TSP)"},
	{value: "kroE100.tsp", label: "kroE100 (TSP)"},
	{value: "lin105.tsp", label: "lin105 (TSP)"},
	{value: "lin318.tsp", label: "lin318 (TSP)"},
	{value: "linhp318.tsp", label: "linhp318 (TSP)"},
	{value: "nrw1379.tsp", label: "nrw1379 (TSP)"},
	{value: "p654.tsp", label: "p654 (TSP)"},
	{value: "pcb1173.tsp", label: "pcb1173 (TSP)"},
	{value: "pcb3038.tsp", label: "pcb3038 (TSP)"},
	{value: "pcb442.tsp", label: "pcb442 (TSP)"},
	{value: "pr1002.tsp", label: "pr1002 (TSP)"},
	{value: "pr107.tsp", label: "pr107 (TSP)"},
	{value: "pr124.tsp", label: "pr124 (TSP)"},
	{value: "pr136.tsp", label: "pr136 (TSP)"},
	{value: "pr144.tsp", label: "pr144 (TSP)"},
	{value: "pr152.tsp", label: "pr152 (TSP)"},
	{value: "pr226.tsp", label: "pr226 (TSP)"},
	{value: "pr2392.tsp", label: "pr2392 (TSP)"},
	{value: "pr264.tsp", label: "pr264 (TSP)"},
	{value: "pr299.tsp", label: "pr299 (TSP)"},
	{value: "pr439.tsp", label: "pr439 (TSP)"},
	{value: "pr76.tsp", label: "pr76 (TSP)"},
	{value: "rat195.tsp", label: "rat195 (TSP)"},
	{value: "rat575.tsp", label: "rat575 (TSP)"},
	{value: "rat783.tsp", label: "rat783 (TSP)"},
	{value: "rat99.tsp", label: "rat99 (TSP)"},
	{value: "rd100.tsp", label: "rd100 (TSP)"},
	{value: "rd400.tsp", label: "rd400 (TSP)"},
	{value: "rl11849.tsp", label: "rl11849 (TSP)"},
	{value: "rl1304.tsp", label: "rl1304 (TSP)"},
	{value: "rl1323.tsp", label: "rl1323 (TSP)"},
	{value: "rl1889.tsp", label: "rl1889 (TSP)"},
	{value: "rl5915.tsp", label: "rl5915 (TSP)"},
	{value: "rl5934.tsp", label: "rl5934 (TSP)"},
	{value: "st70.tsp", label: "st70 (TSP)"},
	{value: "ts225.tsp", label: "ts225 (TSP)"},
	{value: "tsp225.tsp", label: "tsp225 (TSP)"},
	{value: "u1060.tsp", label: "u1060 (TSP)"},
	{value: "u1432.tsp", label: "u1432 (TSP)"},
	{value: "u159.tsp", label: "u159 (TSP)"},
	{value: "u1817.tsp", label: "u1817 (TSP)"},
	{value: "u2152.tsp", label: "u2152 (TSP)"},
	{value: "u2319.tsp", label: "u2319 (TSP)"},
	{value: "u574.tsp", label: "u574 (TSP)"},
	{value: "u724.tsp", label: "u724 (TSP)"},
	{value: "usa13509.tsp", label: "usa13509 (TSP)"},
	{value: "vm1084.tsp", label: "vm1084 (TSP)"},
	{value: "vm1748.tsp", label: "vm1748 (TSP)"}
];

export const premadeBitstringFiles = [{value: "test.ks", label: "test (KS)"}];

/**
 * Function written by Gustav (s204490)
 * IP address regex from https://stackoverflow.com/a/27434991
 * Port regex was created by https://3widgets.com/
 * @param ipaddress The IP address to validate
 * @returns An empty string if valid, otherwise a string saying it is invalid
 */
export function ValidateIPaddress(ipaddress: string): string {
	if (
		/^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?):([1-9]|[1-9]\d{1,3}|[1-5]\d{4}|6[0-4]\d{3}|65[0-4]\d{2}|655[0-2]\d|6553[0-5])$/.test(
			ipaddress
		)
	) {
		return "";
	} else {
		return "The IP address is invalid";
	}
}
/** Contains the different mutation functions our program supports. It is possible to pick and choose which one a setup page should contain */
export const mutationFunctions: SelectItem[] = [
	{
		value: "EqualDistFlip",
		label: "Equal Distribution Flip"
	},
	{
		value: "EqualDistFlipImproved",
		label: "Equal Distribution Flip (improved)"
	},
	{
		value: "RLS",
		label: "RLS, every generation one bit is flipped"
	},
	{value: "none", label: "None"},
	{value: "2-opt", label: "2-opt"},
	{
		value: "Deterministic Local Search",
		label: "Deterministic local search"
	},
	{value: "exchange", label: "Exchange"},
	{value: "jump", label: "Jump"}
];

/** Contains the different crossover functions our program supports. It is possible to pick and choose which one a setup page should contain */
export const crossoverFunctions: SelectItem[] = [
	{value: "none", label: "None (clone an individual)"},
	{value: "onepoint", label: "One-point crossover"},
	{value: "order", label: "Order crossover"}
];

/** Contains the different fitness functions our program supports. It is possible to pick and choose which one a setup page should contain */
export const fitnessFunctions: SelectItem[] = [
	{value: "OneMax", label: "OneMax"},
	{value: "LeadingOnes", label: "LeadingOnes"}
];

/** Contains the different cooling schedules our program supports. It is possible to pick and choose which one a setup page should contain */
export const coolingSchedules: SelectItem[] = [
	{value: "exponential", label: "Exponential"},
	{value: "linear", label: "Linear"}
];

/** Function for creating a download link for a computation page's datafile
 *  Inspiration from https://codesandbox.io/s/4t2xb?file=/src/App.js
 *  Function written by Gustav (s204490)
 */
export const exportData = (datafileOut: KSDatafile | TSPDatafile | BenchDatafile): void => {
	const jsonString = `data:text/json;chatset=utf-8,${encodeURIComponent(
		JSON.stringify(datafileOut)
	)}`;
	const link = document.createElement("a");
	link.href = jsonString;
	link.download = "data.venom.json";
	link.click();
};

/* Enumerator for the different permutation problems our program supports */
export enum permutationProblems {
	tsp = "tsp"
}

/* Enumerator for the different bitstring problems our program supports */
export enum bitstringProblems {
	ks = "ks"
}
