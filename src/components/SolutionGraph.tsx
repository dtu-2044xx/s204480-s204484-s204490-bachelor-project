import Sketch from "react-p5";
import type p5Types from "p5";
import {type Node} from "../rustTypes";

interface drawingData {
	genes: Node[];
	solutionHis: number[];
	start: boolean;
}

interface StaticData {
	diameter: number;
	drawGenes: Node[];
	offsetX: number;
	offsetY: number;
	scaleFactor: number;
	setupDone: boolean;
}

/**
 * ?
 * @returns ?
 */
function dim(): {width: number; height: number} {
	const container = document.getElementById("TSP-Solution-Container");
	return {width: container?.clientWidth ?? 500, height: container?.clientHeight ?? 300};
}

/**
 * Scales the genes coordinate to fit within the p5 canvas' coordinate system
 * @param p5 The p5Types
 * @param genes The genes that needs to be drawn
 * @param diameter The diameter of circle each gene is graphically represented as
 * @returns The list of genes with scaled coordinates
 */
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

/**
 * Draws the genes on the canvas
 * @param p5 The p5 types
 * @param genes The genes that needs to be drawn
 * @param diameter The diameter of circle each gene is graphically represented as
 * @param scale ?
 */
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

/**
 * Drawns the edges between the genes, i.e. the solution
 * @param p5 The p5 types
 * @param drawGenes The genes that is used
 * @param solution The solution that needs to be drawn
 * @param scale ?
 */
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

/**
 * Static data for local state management
 */
const staticData: StaticData = {
	setupDone: false,
	drawGenes: [],
	scaleFactor: 1,
	offsetX: 0,
	offsetY: 0,
	diameter: 14
};

/**
 * The component that gets rendered
 */
export default function SolutionGraph({genes, solutionHis, start}: drawingData): JSX.Element {
	/**
	 * A p5 function that is called once when this component is rendered
	 */
	function setup(p5: p5Types, canvasParentRef: Element): void {
		if (!start) return;
		const canvas = p5.createCanvas(dim().width, dim().height).parent(canvasParentRef);

		canvas.doubleClicked(() => {
			staticData.offsetX = 0;
			staticData.offsetY = 0;
			staticData.scaleFactor = 1;
		});

		canvas.mouseWheel((event: WheelEvent) => {
			event.preventDefault();
			const s = 1 - event.deltaY / 1000;
			const mouse = p5.createVector(p5.mouseX, p5.mouseY);
			const offset = p5.createVector(staticData.offsetX, staticData.offsetY);
			staticData.scaleFactor *= s;
			offset.sub(mouse).mult(s).add(mouse);
			staticData.offsetX = offset.x;
			staticData.offsetY = offset.y;
		});
		staticData.drawGenes = scaleGenes(p5, genes, staticData.diameter);
		staticData.setupDone = true;
	}

	/**
	 * Called when the GUI window gets resized
	 */
	function windowResized(p5: p5Types): void {
		p5.resizeCanvas(dim().width, dim().height);
		staticData.drawGenes = scaleGenes(p5, genes, staticData.diameter);
	}

	/**
	 * Called when mouse is clicked on p5 canvas
	 */
	function mouseClicked(p5: p5Types): void {
		p5.resizeCanvas(dim().width, dim().height);
		staticData.drawGenes = scaleGenes(p5, genes, staticData.diameter);
	}

	/**
	 * Used to move the drawing if the mouse pans arond inside the canvas
	 */
	function pan(p5: p5Types): void {
		const offset = p5.createVector(staticData.offsetX, staticData.offsetY);

		p5.translate(offset.x, offset.y);
		if (p5.mouseX < 0 || p5.mouseX > dim().width || p5.mouseY < 0 || p5.mouseY > dim().height) {
			return;
		}

		if (p5.mouseIsPressed) {
			offset.x -= p5.pmouseX - p5.mouseX;
			offset.y -= p5.pmouseY - p5.mouseY;
		}

		staticData.offsetX = offset.x;
		staticData.offsetY = offset.y;
	}

	/**
	 * A p5 function that is called every frame after `setup()` is done
	 */
	function draw(p5: p5Types): void {
		if (start) {
			if (!staticData.setupDone) {
				p5.setup();
			}
			pan(p5);
			p5.scale(staticData.scaleFactor);
			p5.frameRate(15);
			/* Clear the drawing such that a new solution is not drawn on top of an old one */
			p5.clear();

			/* Draw the solution */
			// drawSolution(p5, stat.drawGenes, StateData.solution, stat.scaleFactor);

			drawSolution(p5, staticData.drawGenes, solutionHis, staticData.scaleFactor);

			/* Draw all the cities */
			drawCities(p5, staticData.drawGenes, staticData.diameter, staticData.scaleFactor);

			// if (data.done) p5.noLoop();
		} else {
			staticData.setupDone = false;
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
