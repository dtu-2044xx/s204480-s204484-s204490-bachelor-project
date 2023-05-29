/** File written by Mathias (s204480) */
import Sketch from "react-p5";
import type p5Types from "p5";
import {type Node} from "../rustTypes";

interface SolutionGraphProps {
	/** The graph's nodes */
	nodes: Node[];
	/** Which solution to draw, represented by an order of node indexes */
	solution: number[];
	/** Indicates whether or not the drawing process should start */
	start: boolean;
	/** css classes for the component */
	className?: string;
}

/** Drawing data that is not change during a computation */
interface StaticData {
	diameter: number;
	nodes: Node[];
	offsetX: number;
	offsetY: number;
	scaleFactor: number;
	setupDone: boolean;
}

/**
 * @returns The HTML parent's width and height values
 */
function dim(): {width: number; height: number} {
	const container = document.querySelector(".TSP-Solution-Container");
	return {width: container?.clientWidth ?? 500, height: container?.clientHeight ?? 300};
}

/**
 * Scales the nodes coordinates from the backend to fit within the p5 canvas' coordinate system.
 * @param p5 The p5Types
 * @param nodes The graph's nodes
 * @param diameter The diameter of circle each node is graphically represented as
 * @returns The list of nodes with scaled coordinates
 */
function scaleNodes(p5: p5Types, nodes: Node[], diameter: number): Node[] {
	const xCoordinates = nodes.map((node) => node.x);
	const yCoordinates = nodes.map((node) => node.y);
	const xMax = xCoordinates.reduce((a, b) => Math.max(a, b), -Infinity);
	const xMin = xCoordinates.reduce((a, b) => Math.min(a, b), Infinity);
	const yMax = yCoordinates.reduce((a, b) => Math.max(a, b), -Infinity);
	const yMin = yCoordinates.reduce((a, b) => Math.min(a, b), Infinity);

	// return scaled nodes
	return nodes.map(
		(node): Node => ({
			index: node.index,
			x: p5.map(node.x, xMin, xMax, diameter, dim().width - diameter),
			y: p5.map(node.y, yMin, yMax, 2 * diameter, dim().height - diameter)
		})
	);
}

/**
 * Draws the nodes on the canvas
 * @param p5 The p5 types
 * @param nodes The graph's nodes
 * @param diameter The diameter of circle each node is graphically represented as
 * @param scale Scales the circles depending on the zoom level
 */
function drawNodes(p5: p5Types, nodes: Node[], diameter: number, scale: number): void {
	nodes.forEach((node) => {
		p5.strokeWeight(1 / scale);
		p5.stroke(0);
		p5.fill(255);
		p5.ellipse(node.x, node.y, diameter / scale);
		p5.noStroke();
		p5.fill(100);
		p5.textSize(12 / scale);
		p5.textAlign(p5.CENTER, p5.CENTER);
		p5.text(node.index, node.x, node.y - diameter / scale);
	});
}

/**
 * Drawns the edges between the nodes, i.e. the solution
 * @param p5 The p5 types
 * @param nodes The graph's nodes
 * @param nodeIndexes A order of node indexes that tells which edges to draw, i.e. draw an edge between each of the node's whose index is in this list
 * @param scale Adjusts the edge's line thickness, when zooming in and out
 */
function drawEdges(p5: p5Types, nodes: Node[], nodeIndexes: number[], scale: number): void {
	p5.stroke(150);
	p5.strokeWeight(2 / scale);
	p5.noFill();
	p5.beginShape();
	nodeIndexes.forEach((index) => {
		const node = nodes.find((node) => node.index === index);
		p5.vertex(node?.x ?? 0, node?.y ?? 0);
	});
	p5.endShape(p5.CLOSE);
}

/**
 * Static data for local state management
 */
const staticData: StaticData = {
	setupDone: false,
	nodes: [],
	scaleFactor: 1,
	offsetX: 0,
	offsetY: 0,
	diameter: 14
};

/**
 * The component that gets rendered
 */
export default function SolutionGraph({
	nodes,
	solution,
	start,
	className
}: SolutionGraphProps): JSX.Element {
	/**
	 * A p5 function that is called once when this component is rendered
	 */
	function setup(p5: p5Types, canvasParentRef: Element): void {
		if (!start) return;
		const container = document.querySelector(".TSP-Solution-Container");
		const canvas = p5
			.createCanvas(container?.clientWidth ?? 500, container?.clientHeight ?? 300)
			.parent(canvasParentRef);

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
		staticData.nodes = scaleNodes(p5, nodes, staticData.diameter);
		staticData.setupDone = true;
	}

	/**
	 * Called when the GUI window gets resized
	 */
	function windowResized(p5: p5Types): void {
		const container = document.querySelector(".TSP-Solution-Container");
		p5.resizeCanvas(container?.clientWidth ?? 500, container?.clientHeight ?? 300);
		staticData.nodes = scaleNodes(p5, nodes, staticData.diameter);
	}

	/**
	 * Called when mouse is clicked on p5 canvas
	 */
	function mouseClicked(p5: p5Types): void {
		const container = document.querySelector(".TSP-Solution-Container");
		p5.resizeCanvas(container?.clientWidth ?? 500, container?.clientHeight ?? 300);
		staticData.nodes = scaleNodes(p5, nodes, staticData.diameter);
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
			p5.frameRate(60);
			/* Clear the drawing such that a new solution is not drawn on top of an old one */
			p5.clear();
			drawEdges(p5, staticData.nodes, solution, staticData.scaleFactor);
			drawNodes(p5, staticData.nodes, staticData.diameter, staticData.scaleFactor);
		} else {
			staticData.setupDone = false;
		}
	}
	return (
		<Sketch
			className={"TSP-Solution-Container " + String(className)}
			setup={setup}
			windowResized={windowResized}
			mouseClicked={mouseClicked}
			draw={draw}
		/>
	);
}
