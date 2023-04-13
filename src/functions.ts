/**
 * Convert string containing a binary number into an array of integers, with a given size.
 * @param str The string to convert
 * @param size The desired length of the array
 * @returns An integer array with the numbers from `str`, and possibly extra zeroes in front in order to reach length of `size`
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
 * Calculates a given bitstring's x-coordinate inside the hypercube
 * The coordinates are according to a hypercube with its wide sides being vertical. I.e. the the highest x-coordinate possible is the all-ones bitstring
 * @param b The bitstring
 * @returns The x-coordinate
 */
export function calcHyperX(b: number[]): number {
	let sum: number = 0;
	b.forEach((bit) => {
		if (bit === 1) sum += 1;
	});
	return sum;
}

/**
 * Calculates a given bitstring's y-coordinate inside the hypercube
 * The coordinates are according to a hypercube with its wide sides being vertical. I.e. the the highest y-coordinate possible is the all-ones bitstring
 * @param b The bitstring
 * @returns The y-coordinate
 */
export function calcHyperY(b: number[]): number {
	let halfwayPoint: number;
	let leftStop: number;
	let rightStart: number;
	let odd: boolean;
	if (b.length % 2 !== 0) {
		odd = true;
		halfwayPoint = Math.floor((b.length - 1) / 2);
		leftStop = halfwayPoint;
		rightStart = halfwayPoint + 1;
	} else {
		odd = false;
		halfwayPoint = Math.floor(b.length / 2);
		leftStop = halfwayPoint;
		rightStart = halfwayPoint;
	}
	let sumL: number = 0;
	for (let index = 0; index < leftStop; index++) {
		if (b[index] === 1) sumL += index + 1;
	}
	let sumR: number = 0;
	for (let index = rightStart; index < b.length; index++) {
		if (b[index] === 1) {
			if (odd) {
				sumR += index - 1 + 1 - halfwayPoint;
			} else {
				sumR += index + 1 - halfwayPoint;
			}
		}
	}
	return sumL - sumR;
}

/**
 * Maps a value from range `A = [x1;y1]` to range `B = [x2;y2]`
 * @param value A value in `A`
 * @param x1 Range `A`'s lowest possible value
 * @param y1 Range `A`'s highest possible value
 * @param x2 Range `B`'s lowest possible value
 * @param y2 Range `B`'s highest possible value
 * @returns `value`'s equivalent in `B`
 */
export function numberMapping(
	value: number,
	x1: number,
	y1: number,
	x2: number,
	y2: number
): number {
	return ((value - x1) * (y2 - x2)) / (y1 - x1) + x2;
}
