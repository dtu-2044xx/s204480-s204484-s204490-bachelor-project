import Sketch from "react-p5";
import type p5Types from "p5";

interface props {
	bitstrSize: number;
	solutions: number[][];
	optimalSol: number[];
	done: boolean;
}

export default function BenchmarkGraph({
	bitstrSize,
	solutions,
	optimalSol,
	done
}: props): JSX.Element {
	/** Calculates the y coordinate of the given bitstring */
	function calcY(b: number[]): number {
		let sum: number = 0;
		b.forEach((bit) => {
			if (bit === 1) sum += 1;
		});
		return sum;
	}

	/** Calculates the x coordinate of the given bitstring */
	function calcX(b: number[]): number {
		let sumL: number = 0;
		for (let index = 0; index < Math.floor(b.length / 2); index++) {
			if (b[index] === 1) sumL += 1 * (index + 1);
		}
		let sumR: number = 0;
		for (let index = Math.floor(b.length / 2); index < b.length; index++) {
			if (b[index] === 1) sumR += 1 * (index + 1 - Math.floor(b.length / 2));
		}
		return sumR - sumL;
	}

	/** Maps a value from range [x1;y1] to range [x2;y2] */
	function map(value: number, x1: number, y1: number, x2: number, y2: number): number {
		return ((value - x1) * (y2 - x2)) / (y1 - x1) + x2;
	}

	// Calculate the highest and lowest values of the x- and y-ranges.
	const lowY = 0,
		highY = bitstrSize,
		R = Array<number>(bitstrSize).fill(0);
	R.fill(1, Math.floor(R.length / 2));
	const L = Array<number>(bitstrSize).fill(0);
	L.fill(1, 0, Math.floor(L.length / 2));
	const highX = calcX(R),
		lowX = calcX(L),
		setup = (p5: p5Types, canvasParentRef: Element): void => {
			p5.createCanvas(500, 500).parent(canvasParentRef);
			p5.background(255);
		},
		draw = (p5: p5Types): void => {
			if (done) p5.noLoop();
			p5.clear();
			p5.fill(0, 0, 0);
			// Draw the all zeros bitstring.
			const b: number[] = Array<number>(bitstrSize).fill(0);
			p5.ellipse(map(calcX(b), -10, 10, 10, 490), 500 - map(calcY(b), 0, 8, 10, 490), 10);
			// Draw the left half of the hypercube.
			for (let i = 0; i < b.length; i++) {
				b[i] = 1;
				p5.ellipse(
					map(calcX(b), lowX, highX, 10, 490),
					500 - map(calcY(b), lowY, highY, 10, 490),
					10
				);
			}
			// Draw the right half of the hypercube.
			b.fill(0);
			for (let i = b.length - 1; i >= 0; i--) {
				b[i] = 1;
				p5.ellipse(
					map(calcX(b), lowX, highX, 10, 490),
					500 - map(calcY(b), lowY, highY, 10, 490),
					10
				);
			}
			// Draw the x- and y-axes.
			p5.line(
				map(lowX, lowX, highX, 10, 490),
				map(Math.floor(bitstrSize / 2), lowY, highY, 10, 490),
				map(highX, lowX, highX, 10, 490),
				map(Math.floor(bitstrSize / 2), lowY, highY, 10, 490)
			);
			p5.line(
				map(0, lowX, highX, 10, 490),
				map(lowY, lowY, highY, 10, 490),
				map(0, lowX, highX, 10, 490),
				map(highY, lowY, highY, 10, 490)
			);
			// Draw all the solutions in blue.
			p5.fill(0, 0, 255);
			solutions.forEach((solution) => {
				p5.ellipse(
					map(calcX(solution), lowX, highX, 10, 490),
					500 - map(calcY(solution), lowY, highY, 10, 490),
					10
				);
			});
			// Draw the optimal solution in red.
			p5.fill(255, 0, 0);
			p5.ellipse(
				map(calcX(optimalSol), lowX, highX, 10, 490),
				500 - map(calcY(optimalSol), lowY, highY, 10, 490),
				10
			);
		};

	return <Sketch setup={setup} draw={draw} />;
}
