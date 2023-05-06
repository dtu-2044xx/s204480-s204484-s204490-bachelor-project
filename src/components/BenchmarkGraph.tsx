import Sketch from "react-p5";
import type p5Types from "p5";

/**
 * The props for the BenchmarkGraph component
 * @field bitstrSize The size of the bitstring being used for the run
 * @field done Indicates if the run is done and that no more data will be received
 * @field optimalSol The run's optimal solution
 * @field solutions Contains all the solutions that should be drawn in the hypercube
 */
interface drawingData {
	bitstrSize: number;
	done: boolean;
	optimalSol: number[];
	solutions: number[][];
}

/**
 * Calculates a given bitstring's vertical placement inside the hypercube
 * The placement is equal to the amount of 1-bits in the given bitstring
 * @param b The bitstring
 * @returns The vertical coordinate
 */
export function verticalPos(b: number[]): number {
	let sum: number = 0;
	b.forEach((bit) => {
		if (bit === 1) sum += 1;
	});
	return sum;
}

/**
 * Calculates a given bitstring's horizontal placement inside the hypercube
 * The placement is based on the distribution of 1-bits on the left and right halves of the given bitstring
 * @param b The bitstring
 * @returns The horizontal coordinate
 */
export function horizontalPos(b: number[]): number {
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

/**
 * The component that gets rendered
 */
export default function BenchmarkGraph({
	bitstrSize,
	done,
	optimalSol,
	solutions
}: drawingData): JSX.Element {
	/**
	 * Draws the hypercube
	 */
	function drawHypercube(p5: p5Types): void {
		p5.noFill();
		p5.strokeWeight(3);

		// Left half (top half before rotation)
		p5.beginShape();
		for (let x = 0; x <= res; x++) {
			p5.vertex(
				numberMapping(x, 0, res, pad, p5.width - pad),
				numberMapping(p5.sin(x * p5.PI * (1 / res)), 0, 1, p5.height / 2, pad)
			);
		}
		p5.endShape();

		// Right half (bottom half before rotation)
		p5.beginShape();
		for (let x = 0; x <= res; x++) {
			p5.vertex(
				numberMapping(x, 0, res, pad, p5.width - pad),
				numberMapping(p5.sin(x * p5.PI * (1 / res)), 0, 1, p5.height / 2, p5.height - pad)
			);
		}
		p5.endShape();
		p5.strokeWeight(1);
	}

	// Calculate the highest and lowest values the coordinates inside the hypercube can have
	const pad = 10;
	const res = 30;
	const lowX = 0;
	const highX = bitstrSize;
	const R = Array<number>(bitstrSize).fill(0);
	R.fill(1, Math.floor(R.length / 2));
	const L = Array<number>(bitstrSize).fill(0);
	L.fill(1, 0, Math.floor(L.length / 2));
	const lowY = horizontalPos(R);
	const highY = horizontalPos(L);

	/**
	 * A p5 function that is called once when this component is rendered
	 */
	const setup = (p5: p5Types, canvasParentRef: Element): void => {
		const container = document.querySelector(".benchmark-top");
		const dim = (container?.clientHeight ?? 200) - 10;
		p5.createCanvas(dim, dim).parent(canvasParentRef);
		p5.translate(p5.width / 2, p5.height / 2);
		p5.rotate(p5.HALF_PI * 3);
		p5.translate(-(p5.width / 2), -(p5.height / 2));
		drawHypercube(p5);
	};

	/**
	 * Called when the GUI window gets resized
	 */
	const windowResized = (p5: p5Types): void => {
		const container = document.querySelector(".benchmark-top");
		const dim = (container?.clientHeight ?? 200) - 10;
		p5.resizeCanvas(dim, dim);
		drawHypercube(p5);
	};

	/**
	 * A p5 function that is called every frame after `setup()` is done
	 */
	const draw = (p5: p5Types): void => {
		// console.log("lowX: ", lowX, "highX: ", highX, "lowY: ", lowY, "highY: ", highY);
		if (done) p5.noLoop();
		else if (solutions.length === 1) return;
		// p5.clear();

		// Rotate 270 degrees around center of canvas
		p5.translate(p5.width / 2, p5.height / 2);
		p5.rotate(p5.HALF_PI * 3);
		p5.translate(-(p5.width / 2), -(p5.height / 2));

		// Draw the hypercube
		// drawHypercube(p5);

		// Draw all the solutions in blue.
		p5.fill(0, 0, 255);
		solutions.forEach((solution) => {
			p5.ellipse(
				numberMapping(verticalPos(solution), lowX, highX, pad, p5.width - pad),
				numberMapping(horizontalPos(solution), lowY, highY, p5.height - pad, pad),
				10
			);
		});

		// Draw all the optimal solution in red
		p5.fill(255, 0, 0);
		p5.ellipse(
			numberMapping(verticalPos(optimalSol), lowX, highX, pad, p5.width - pad),
			numberMapping(horizontalPos(optimalSol), lowY, highY, p5.height - pad, pad),
			10
		);
	};

	return <Sketch setup={setup} windowResized={windowResized} draw={draw} />;
}
