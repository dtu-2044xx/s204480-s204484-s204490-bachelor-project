import Sketch from "react-p5";
import type p5Types from "p5";
import {useEffect} from "react";

let maxRepPos: number = 0;
let maxNewPos: number = 0;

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

interface GenerationProps {
	p5: p5Types;
	x: number;
	y: number;
	repPos: number;
	newPos: number;
}

class Generation {
	p5: p5Types;
	x: number;
	y: number;
	r: number = 10;
	repPos: number;
	newPos: number;
	colorType = this.noColor;
	colorStyle = this.setRepeatedColor;
	shapeType = this.dot;
	rotationType = this.noRotation;

	constructor({p5, x, y, repPos, newPos}: GenerationProps) {
		this.p5 = p5;
		this.x = x;
		this.y = y;
		this.repPos = repPos;
		this.newPos = newPos;
	}

	display(): void {
		this.p5.push();
		this.colorType();
		this.p5.push();
		this.rotationType();
		this.shapeType();
		this.p5.pop();
		this.p5.pop();
	}

	resetRotation(): void {
		this.p5.translate(this.x, this.y);
		this.p5.rotate(this.p5.QUARTER_PI);
		this.p5.translate(-this.x, -this.y);
	}

	setRotation(): void {
		const rot = this.p5.map(this.repPos, 0, maxRepPos, 0, this.p5.PI);
		this.p5.translate(this.x, this.y);
		this.p5.rotate(rot);
		this.p5.translate(-this.x, -this.y);
	}

	rotate(): void {
		this.rotationType = this.setRotation;
	}

	setNoRotation(): void {}

	noRotation(): void {
		this.rotationType = this.setNoRotation;
	}

	setRepeatedColor(): number {
		return this.p5.map(this.repPos, 0, maxRepPos, 100, 0);
	}

	repeatedColor(): void {
		this.colorStyle = this.setRepeatedColor;
	}

	setConnectedColor(): number {
		return this.p5.map(this.newPos, 0, maxNewPos, 100, 360);
	}

	connectedColor(): void {
		this.colorStyle = this.setConnectedColor;
	}

	setColorStroke(): void {
		this.p5.noFill();
		this.p5.colorMode(this.p5.HSB);
		this.p5.stroke(this.colorStyle(), 80, 90);
	}

	colorStroke(): void {
		this.colorType = this.setColorStroke;
	}

	setColorFill(): void {
		this.p5.noStroke();
		this.p5.colorMode(this.p5.HSB);
		this.p5.fill(this.colorStyle(), 80, 90);
	}

	colorFill(): void {
		this.colorType = this.setColorFill;
	}

	setNoColor(): void {
		this.p5.noFill();
		this.p5.stroke(0);
	}

	noColor(): void {
		this.colorType = this.setNoColor;
	}

	setLine(): void {
		this.p5.push();
		this.resetRotation();
		this.p5.line(this.x - this.r, this.y - this.r, this.x + this.r, this.y + this.r);
		this.p5.pop();
	}

	line(): void {
		this.shapeType = this.setLine;
	}

	setCross(): void {
		this.p5.line(this.x - this.r, this.y - this.r, this.x + this.r, this.y + this.r);
		this.p5.line(this.x + this.r, this.y - this.r, this.x - this.r, this.y + this.r);
	}

	cross(): void {
		this.shapeType = this.setCross;
	}

	setDot(): void {
		this.p5.ellipse(this.x, this.y, this.r);
	}

	dot(): void {
		this.shapeType = this.setDot;
	}
}

export default function BenchmarkGraph({
	bitstrSize,
	solutions,
	optimalSol,
	done
}: drawingData): JSX.Element {
	useEffect(() => {
		return () => {
			maxRepPos = 0;
			maxNewPos = 0;
		};
	}, []);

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

	// Calculate the highest and lowest values of the x- and y-ranges.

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

	const setup = (p5: p5Types, canvasParentRef: Element): void => {
		const container = document.querySelector(".benchmark-top");
		const dim = (container?.clientHeight ?? 200) - 10;
		p5.createCanvas(dim, dim).parent(canvasParentRef);
	};

	const windowResized = (p5: p5Types): void => {
		const container = document.querySelector(".benchmark-top");
		const dim = (container?.clientHeight ?? 200) - 10;
		p5.resizeCanvas(dim, dim);
		drawHypercube(p5);
	};

	const draw = (p5: p5Types): void => {
		// if (done) p5.noLoop();
		// else if (solutions.length === 1) return;
		p5.clear();
		p5.frameRate(2);

		// Rotate 270 degrees around center of canvas
		p5.translate(p5.width / 2, p5.height / 2);
		p5.rotate(p5.HALF_PI * 3);
		p5.translate(-(p5.width / 2), -(p5.height / 2));

		// Draw the hypercube
		drawHypercube(p5);

		let preX: number;
		let preY: number;
		let repPos: number = 0;
		let newPos: number = 0;

		const generations: Generation[] = solutions.map((solution) => {
			const x = numberMapping(verticalPos(solution), lowX, highX, pad, p5.width - pad);
			const y = numberMapping(horizontalPos(solution), lowY, highY, p5.height - pad, pad);

			if (x === preX && y === preY) {
				repPos++;
			} else {
				preX = x;
				preY = y;
				repPos = 0;
				newPos++;
			}
			if (repPos >= maxRepPos) {
				maxRepPos = repPos + 1;
			}
			if (newPos >= maxNewPos) {
				maxNewPos = newPos + 1;
			}

			return new Generation({p5, x, y, repPos, newPos});
		});

		generations.forEach((generation) => {
			generation.dot();
			generation.connectedColor();
			// generation.repeatedColor();
			generation.colorFill();
			generation.display();
		});

		// console.log(generations);
	};

	return <Sketch setup={setup} windowResized={windowResized} draw={draw} />;
}
