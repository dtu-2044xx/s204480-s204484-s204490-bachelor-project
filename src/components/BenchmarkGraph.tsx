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
	/** Calculates the x coordinate of the given bitstring */
	function calcX(b: number[]): number {
		let sum: number = 0;
		b.forEach((bit) => {
			if (bit === 1) sum += 1;
		});
		return sum;
	}

	/** Calculates the y coordinate of the given bitstring */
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

	function drawHypercube(p5: p5Types): void {
		p5.noFill();
		p5.strokeWeight(3);

		// Left half (top half before rotation)
		p5.beginShape();
		for (let x = 0; x <= res; x++) {
			p5.vertex(
				map(x, 0, res, pad, p5.width - pad),
				map(p5.sin(x * p5.PI * (1 / res)), 0, 1, p5.height / 2, pad)
			);
		}
		p5.endShape();

		// Right half (bottom half before rotation)
		p5.beginShape();
		for (let x = 0; x <= res; x++) {
			p5.vertex(
				map(x, 0, res, pad, p5.width - pad),
				map(p5.sin(x * p5.PI * (1 / res)), 0, 1, p5.height / 2, p5.height - pad)
			);
		}
		p5.endShape();
		p5.strokeWeight(1);
	}

	// Calculate the highest and lowest values of the x- and y-ranges.

	const pad = 10;
	const res = 30;
	const lowX = 0;
	const highX = bitstrSize;
	const R = Array<number>(bitstrSize).fill(0);
	R.fill(1, Math.floor(R.length / 2));
	const L = Array<number>(bitstrSize).fill(0);
	L.fill(1, 0, Math.floor(L.length / 2));
	const lowY = calcY(R);
	const highY = calcY(L);

	const setup = (p5: p5Types, canvasParentRef: Element): void => {
		const container = document.querySelector(".benchmark-top");
		const dim = (container?.clientHeight ?? 200) - 10;
		p5.createCanvas(dim, dim).parent(canvasParentRef);
		p5.translate(p5.width / 2, p5.height / 2);
		p5.rotate(p5.HALF_PI * 3);
		p5.translate(-(p5.width / 2), -(p5.height / 2));
		drawHypercube(p5);
	};

	const windowResized = (p5: p5Types): void => {
		const container = document.querySelector(".benchmark-top");
		const dim = (container?.clientHeight ?? 200) - 10;
		p5.resizeCanvas(dim, dim);
		drawHypercube(p5);
	};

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
		p5.colorMode(p5.HSB);
		const hsb = {h: 0, s: 50, b: 0};
		// p5.fill(0, 0, 270);
		p5.noStroke();
		solutions.forEach((solution, index) => {
			// console.log("Index: ", index, hsb);

			if (hsb.h >= 360) {
				hsb.s -= 1;
				hsb.h = 0;
			}
			p5.fill((hsb.h += 10), hsb.s, 100);
			p5.ellipse(
				map(calcX(solution), lowX, highX, pad, p5.width - pad),
				map(calcY(solution), lowY, highY, p5.height - pad, pad),
				10
			);
		});
		p5.colorMode(p5.RGB);
		p5.stroke(0);

		// // Draw all the optimal solution in red
		// p5.fill(255);
		// p5.ellipse(
		// 	map(calcX(optimalSol), lowX, highX, pad, p5.width - pad),
		// 	map(calcY(optimalSol), lowY, highY, p5.height - pad, pad),
		// 	10
		// );
	};

	return <Sketch setup={setup} windowResized={windowResized} draw={draw} />;
}
