/** Convert string containing a binary number into an array of integers, with a given size. */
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
 * Takes a string as argument and returns an integer being the amount of seconds specified in the string.
 * Example inputs: '5s', '1h1m5s'.
 * Could probably be done in a better way.
 * Either improve by better handling weird input or make the input field for Time Limit a NumberField again and make the user type in the duration in seconds instead.
 * Optimally, it should accept solely a number as well (assume it's a duration in seconds)
 * Currently disregards multiple instances having the same unit of time (ex. '5s10s' would be read as '5s')
 */
export function convertTimeLimit(val: string): number {
	val = val.replaceAll(/\s/g, "");
	let tmp: string[] | null = val.match(/\d*h/);
	const hours: number = tmp === null ? 0 : parseInt(tmp.toString());
	tmp = val.match(/\d*m/);
	const minutes: number = tmp === null ? 0 : parseInt(tmp.toString());
	tmp = val.match(/\d*s/);
	const seconds: number = tmp === null ? 0 : parseInt(tmp.toString());
	return 3600 * hours + 60 * minutes + seconds;
}

export const premadeFiles = [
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
];

export const premadeBitstringFiles = [{value: "test.ks", label: "test"}];

/**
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
