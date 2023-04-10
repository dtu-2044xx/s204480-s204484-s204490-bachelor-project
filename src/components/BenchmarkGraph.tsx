import Sketch from "react-p5";
import type p5Types from "p5";

interface props {
	bitstrSize: number;
	solutions: number[][];
	optimalSol: number[];
	done: boolean;
	start: boolean;
}

const t = {
	hyper: false,
	lastLength: 0
};

export default function BenchmarkGraph({
	bitstrSize,
	solutions,
	optimalSol,
	done,
	start
}: props): JSX.Element {
	/** Calculates the y coordinate of the given bitstring */
	function calcX(b: number[]): number {
		let sum: number = 0;
		b.forEach((bit) => {
			if (bit === 1) sum += 1;
		});
		return sum;
	}

	/** Calculates the x coordinate of the given bitstring */
	function calcY(b: number[]): number {
		let sumL: number = 0;
		for (let index = 0; index < Math.floor(b.length / 2); index++) {
			if (b[index] === 1) sumL += 1 * (index + 1);
		}
		let sumR: number = 0;
		for (let index = Math.floor(b.length / 2); index < b.length; index++) {
			if (b[index] === 1) sumR += 1 * (index + 1 - Math.floor(b.length / 2));
		}
		return sumL - sumR;
	}

	/** Maps a value from range [x1;y1] to range [x2;y2] */
	function map(value: number, x1: number, y1: number, x2: number, y2: number): number {
		return ((value - x1) * (y2 - x2)) / (y1 - x1) + x2;
	}

	// Calculate the highest and lowest values of the x- and y-ranges.
	const lowX = 0,
		highX = bitstrSize,
		R = Array<number>(bitstrSize).fill(0);
	R.fill(1, Math.floor(R.length / 2));
	const L = Array<number>(bitstrSize).fill(0);
	L.fill(1, 0, Math.floor(L.length / 2));
	const lowY = calcY(R),
		highY = calcY(L),
		setup = (p5: p5Types, canvasParentRef: Element): void => {
			if (start && !t.hyper) {
				console.log("[DEBUG-F] Drawing hypercube");
				p5.createCanvas(500, 500).parent(canvasParentRef);
				p5.background(255);
				p5.clear();
				p5.fill(0, 0, 0);

				// Rotate 270 degrees around center of canvas
				p5.translate(250, 250);
				p5.rotate(p5.HALF_PI * 3);
				p5.translate(-250, -250);

				// Draw the hypercube
				for (let x = 0; x < highX; x += 0.001) {
					// Left half (top half before rotation)
					p5.ellipse(
						map(x, lowX, highX, 10, 490),
						map(highY * p5.sin(x * p5.PI * (1 / highX)), 0, highY, 245, 10),
						5
					);
					// Right half (bottom half before rotation)
					p5.ellipse(
						map(x, lowX, highX, 10, 490),
						map(highY * p5.sin(x * p5.PI * (1 / highX)), 0, highY, 245, 490),
						5
					);
				}
				t.hyper = true;
				// Rotate 90 degrees around center of canvas, so that draw() can rotate from without any prior rotation
				p5.translate(250, 250);
				p5.rotate(p5.HALF_PI);
				p5.translate(-250, -250);
			}
		},
		draw = (p5: p5Types): void => {
			if (done) {
				p5.noLoop();
				console.log("[DEBUG-F] Stopped drawing");
			}
			if (!start) {
				t.hyper = false;
				t.lastLength = 0;
			}
			if (start && !t.hyper) {
				p5.setup();
				console.log("[DEBUG-F] Drew hypercube");
			}
			if (start && solutions.length > t.lastLength) {
				console.log("[DEBUG-F] Drawing blue spots");
				console.log(solutions.length);
				// Rotate 270 degrees around center of canvas
				p5.translate(250, 250);
				p5.rotate(p5.HALF_PI * 3);
				p5.translate(-250, -250);

				// Draw all the solutions in blue.
				p5.fill(0, 0, 255);
				solutions.slice(t.lastLength).forEach((solution) => {
					p5.ellipse(
						map(calcX(solution), lowX, highX, 10, 490),
						map(calcY(solution), lowY, highY, 490, 10),
						10
					);
				});

				// Draw the optimal solution in red.
				p5.fill(255, 0, 0);
				p5.ellipse(
					map(calcX(optimalSol), lowX, highX, 10, 490),
					map(calcY(optimalSol), lowY, highY, 490, 10),
					10
				);
				console.log("[DEBUG-F] Drew a blue batch");
			}
			t.lastLength = solutions.length;
		};

	return <Sketch setup={setup} draw={draw} />;
}
