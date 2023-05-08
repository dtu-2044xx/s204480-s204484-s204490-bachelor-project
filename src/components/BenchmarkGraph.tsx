import Sketch from "react-p5";
import type p5Types from "p5";
import {useEffect, useState} from "react";

let maxRepPos: number = 0;
let maxNewPos: number = 0;

interface props {
	bitstrSize: number;
	solutions: number[][];
	optimalSol: number[];
	done: boolean;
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
}: props): JSX.Element {
	useEffect(() => {
		return () => {
			maxRepPos = 0;
			maxNewPos = 0;
		};
	}, []);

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
			const x = map(calcX(solution), lowX, highX, pad, p5.width - pad);
			const y = map(calcY(solution), lowY, highY, p5.height - pad, pad);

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
