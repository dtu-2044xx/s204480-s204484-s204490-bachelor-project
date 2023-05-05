import Sketch from "react-p5";
import type p5Types from "p5";
import {type Node} from "../rustTypes";
import type {StateData} from "../pages/computation/TSP";

interface props {
	start: boolean;
	StateData: StateData;
	genes: Node[];
	solutionHis: number[];
}

interface statType {
	setupDone: boolean;
	drawGenes: Node[];
	scaleFactor: number;
	offsetX: number;
	offsetY: number;
	diameter: number;
}

function dim(): {width: number; height: number} {
	const container = document.getElementById("TSP-Solution-Container");
	return {width: container?.clientWidth ?? 500, height: container?.clientHeight ?? 300};
}

function scaleGenes(p5: p5Types, genes: Node[], diameter: number): Node[] {
	const genesX = genes.map((gene) => gene.x);
	const genesY = genes.map((gene) => gene.y);
	const maxGeneX = genesX.reduce((a, b) => Math.max(a, b), -Infinity);
	const minGeneX = genesX.reduce((a, b) => Math.min(a, b), Infinity);
	const maxGeneY = genesY.reduce((a, b) => Math.max(a, b), -Infinity);
	const minGeneY = genesY.reduce((a, b) => Math.min(a, b), Infinity);

	// return scaled genes
	return genes.map(
		(gene): Node => ({
			index: gene.index,
			x: p5.map(gene.x, minGeneX, maxGeneX, diameter, dim().width - diameter),
			y: p5.map(gene.y, minGeneY, maxGeneY, 2 * diameter, dim().height - diameter)
		})
	);
}

function drawCities(p5: p5Types, genes: Node[], diameter: number, scale: number): void {
	genes.forEach((gene) => {
		p5.strokeWeight(1 / scale);
		p5.stroke(0);
		p5.fill(255);
		p5.ellipse(gene.x, gene.y, diameter / scale);
		p5.noStroke();
		p5.fill(100);
		p5.textSize(12 / scale);
		p5.textAlign(p5.CENTER, p5.CENTER);
		p5.text(gene.index, gene.x, gene.y - diameter / scale);
	});
}

function drawSolution(p5: p5Types, drawGenes: Node[], solution: number[], scale: number): void {
	p5.stroke(150);
	p5.strokeWeight(2 / scale);
	p5.noFill();
	p5.beginShape();
	solution.forEach((city) => {
		const gene = drawGenes.find((gene) => gene.index === city);
		p5.vertex(gene?.x ?? 0, gene?.y ?? 0);
	});
	p5.endShape(p5.CLOSE);
}

const stat: statType = {
	setupDone: false,
	drawGenes: [],
	scaleFactor: 1,
	offsetX: 0,
	offsetY: 0,
	diameter: 14
};

export default function SolutionGraph({start, StateData, genes, solutionHis}: props): JSX.Element {
	function setup(p5: p5Types, canvasParentRef: Element): void {
		if (!start) return;
		const canvas = p5.createCanvas(dim().width, dim().height).parent(canvasParentRef);

		canvas.doubleClicked(() => {
			stat.offsetX = 0;
			stat.offsetY = 0;
			stat.scaleFactor = 1;
		});

		canvas.mouseWheel((event: WheelEvent) => {
			event.preventDefault();
			const s = 1 - event.deltaY / 1000;
			const mouse = p5.createVector(p5.mouseX, p5.mouseY);
			const offset = p5.createVector(stat.offsetX, stat.offsetY);
			stat.scaleFactor *= s;
			offset.sub(mouse).mult(s).add(mouse);
			stat.offsetX = offset.x;
			stat.offsetY = offset.y;
		});
		stat.drawGenes = scaleGenes(p5, genes, stat.diameter);
		stat.setupDone = true;
	}

	function windowResized(p5: p5Types): void {
		p5.resizeCanvas(dim().width, dim().height);
		stat.drawGenes = scaleGenes(p5, genes, stat.diameter);
	}

	function mouseClicked(p5: p5Types): void {
		p5.resizeCanvas(dim().width, dim().height);
		stat.drawGenes = scaleGenes(p5, genes, stat.diameter);
	}

	function pan(p5: p5Types): void {
		const offset = p5.createVector(stat.offsetX, stat.offsetY);

		p5.translate(offset.x, offset.y);
		if (p5.mouseX < 0 || p5.mouseX > dim().width || p5.mouseY < 0 || p5.mouseY > dim().height) {
			return;
		}

		if (p5.mouseIsPressed) {
			offset.x -= p5.pmouseX - p5.mouseX;
			offset.y -= p5.pmouseY - p5.mouseY;
		}

		stat.offsetX = offset.x;
		stat.offsetY = offset.y;
	}

	function draw(p5: p5Types): void {
		if (start) {
			if (!stat.setupDone) {
				p5.setup();
			}
			pan(p5);
			p5.scale(stat.scaleFactor);
			p5.frameRate(15);
			/* Clear the drawing such that a new solution is not drawn on top of an old one */
			p5.clear();

			/* Draw the solution */
			// drawSolution(p5, stat.drawGenes, StateData.solution, stat.scaleFactor);

			drawSolution(p5, stat.drawGenes, solutionHis, stat.scaleFactor);

			/* Draw all the cities */
			drawCities(p5, stat.drawGenes, stat.diameter, stat.scaleFactor);

			// if (data.done) p5.noLoop();
		} else {
			stat.setupDone = false;
		}
	}
	return (
		<Sketch
			setup={setup}
			windowResized={windowResized}
			mouseClicked={mouseClicked}
			draw={draw}
		/>
	);
}
