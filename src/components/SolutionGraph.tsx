import Sketch from "react-p5";
import type p5Types from "p5";
import {type EAPermData, type Node} from "../RustTypes";
import {invoke} from "@tauri-apps/api";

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

function drawSolution(p5: p5Types, drawGenes: Node[], data: EAPermData, scale: number): void {
	p5.stroke(150);
	p5.strokeWeight(2 / scale);
	p5.noFill();
	p5.beginShape();
	data?.solution.forEach((city) => {
		const gene = drawGenes.find((gene) => gene.index === city);
		p5.vertex(gene?.x ?? 0, gene?.y ?? 0);
	});
	p5.endShape(p5.CLOSE);
}

export default function SolutionGraph(): JSX.Element {
	let drawGenes: Node[];
	let scaleFactor = 1;
	let offset: p5Types.Vector;
	const diameter: number = 14;

	function setup(p5: p5Types): void {
		const canvas = p5.createCanvas(dim().width, dim().height).parent("TSP-Solution-Container");
		offset = p5.createVector(0, 0);

		canvas.doubleClicked(() => {
			offset.x = 0;
			offset.y = 0;
			scaleFactor = 1;
		});

		canvas.mouseWheel((event: WheelEvent) => {
			event.preventDefault();
			const s = 1 - event.deltaY / 1000;
			const mouse = p5.createVector(p5.mouseX, p5.mouseY);
			scaleFactor *= s;
			offset.sub(mouse).mult(s).add(mouse);
		});

		invoke<EAPermData>("get_perm_ea")
			.then((data) => {
				drawGenes = scaleGenes(p5, data?.genes, diameter);
			})
			.catch((err) => {
				console.log(err);
			});
	}

	function windowResized(p5: p5Types): void {
		p5.resizeCanvas(dim().width, dim().height);
		invoke<EAPermData>("get_perm_ea")
			.then((data) => {
				drawGenes = scaleGenes(p5, data?.genes, diameter);
			})
			.catch((err) => {
				console.log(err);
			});
	}

	function mouseClicked(p5: p5Types): void {
		p5.resizeCanvas(dim().width, dim().height);
		invoke<EAPermData>("get_perm_ea")
			.then((data) => {
				drawGenes = scaleGenes(p5, data?.genes, diameter);
			})
			.catch((err) => {
				console.log(err);
			});
	}

	function pan(p5: p5Types): void {
		if (offset === undefined) {
			offset = p5.createVector(0, 0);
		}
		p5.translate(offset.x, offset.y);
		if (p5.mouseX < 0 || p5.mouseX > dim().width || p5.mouseY < 0 || p5.mouseY > dim().height) {
			return;
		}

		if (p5.mouseIsPressed) {
			offset.x -= p5.pmouseX - p5.mouseX;
			offset.y -= p5.pmouseY - p5.mouseY;
		}
	}

	function draw(p5: p5Types): void {
		pan(p5);
		p5.scale(scaleFactor);
		p5.frameRate(10);

		invoke<EAPermData>("get_perm_ea")
			.then((data) => {
				/* Clear the drawing such that a new solution is not drawn on top of an old one */
				p5.clear();

				/* Draw the solution */
				drawSolution(p5, drawGenes, data, scaleFactor);

				/* Draw all the cities */
				drawCities(p5, drawGenes, diameter, scaleFactor);

				// if (data.done) p5.noLoop();
			})
			.catch((err) => {
				console.log(err);
			});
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
