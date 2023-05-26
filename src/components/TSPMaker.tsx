import Sketch from "react-p5";
import type p5Types from "p5";
import {writeTextFile, BaseDirectory} from "@tauri-apps/api/fs";

function writeTSP(nodes: Node[]): void {
	let tsp: string = "";
	nodes.forEach((node, index) => {
		tsp = tsp.concat(String(index) + " " + String(node.x) + " " + String(node.y) + "\n");
	});

	(async () => {
		await writeTextFile("TEST.tsp", tsp, {dir: BaseDirectory.Desktop});
	})().catch((error) => {
		console.log(error);
	});
}

interface NodeProps {
	p5: p5Types;
	x: number;
	y: number;
}

class Node {
	p5: p5Types;
	x: number;
	y: number;
	r: number = 10;

	constructor({p5, x, y}: NodeProps) {
		this.p5 = p5;
		this.x = x;
		this.y = y;
	}

	draw(color: number): void {
		this.p5.fill(color);
		this.p5.noStroke();
		this.p5.ellipse(this.x, this.y, this.r * 2);
	}

	contains(x: number, y: number): boolean {
		return this.p5.dist(x, y, this.x, this.y) < this.r;
	}
}

const nodes: Node[] = [];

export default function TSPMaker(): JSX.Element {
	const container = document.querySelector(".react-p5");

	function setup(p5: p5Types, canvasParentRef: Element): void {
		const canvas = p5.createCanvas(canvasParentRef.clientWidth, 300).parent(canvasParentRef);

		canvas.mouseClicked(() => {
			const noNodesUnderMouse = nodes.every((node) => !node.contains(p5.mouseX, p5.mouseY));

			if (noNodesUnderMouse) {
				nodes.push(new Node({p5, x: p5.mouseX, y: p5.mouseY}));
			} else {
				for (let i = nodes.length - 1; i >= 0; i--) {
					if (nodes[i].contains(p5.mouseX, p5.mouseY)) {
						nodes.splice(i, 1);
					}
				}
			}
			writeTSP(nodes);
			console.log(nodes);
		});
	}

	const windowResized = (p5: p5Types): void => {
		p5.resizeCanvas(container?.clientWidth ?? 100, 300);
	};

	function draw(p5: p5Types): void {
		p5.background(240);
		nodes.forEach((node) => {
			if (node.contains(p5.mouseX, p5.mouseY)) {
				node.draw(255);
			} else {
				node.draw(0);
			}
		});
	}

	return <Sketch setup={setup} windowResized={windowResized} draw={draw} />;
}
