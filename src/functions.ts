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
