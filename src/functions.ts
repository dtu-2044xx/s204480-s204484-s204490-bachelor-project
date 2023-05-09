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
