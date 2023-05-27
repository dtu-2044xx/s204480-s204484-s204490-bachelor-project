import Sketch from "react-p5";
import type p5Types from "p5";
import {writeTextFile, BaseDirectory} from "@tauri-apps/api/fs";
import {invoke} from "@tauri-apps/api";
import {type EAPermSetup, type PermGenData} from "../rustTypes";
import {useEffect, useState} from "react";

function writeTSP(nodes: Node[]): void {
	let tsp: string = "";
	nodes.forEach((node, index) => {
		tsp = tsp.concat(String(index + 1) + " " + String(node.x) + " " + String(node.y) + "\n");
	});

	(async () => {
		await writeTextFile("TEST.tsp", tsp, {dir: BaseDirectory.Desktop});
	})().catch((error) => {
		console.log(error);
	});
}

const setupObj: EAPermSetup = {
	filePath: "/Users/mathias/Desktop/TEST.tsp",
	genCount: 1000,
	mu: 1,
	lambda: 1,
	mutateMethod: "2-opt",
	crossMethod: "none",
	isPlusEa: true,
	timeLimit: 0,
	fitnessLimit: 0,
	changeLimit: 0,
	clusterComputation: false,
	deterministicSearch: false,
	amountOfRuns: 1,
	problemType: "tsp"
};

function startEA(): void {
	invoke("setup_perm_ea", {setup: setupObj})
		.then(() => {
			console.log("Successfully started perm EA");
		})
		.catch((err) => {
			console.log(err);
		});
}

function fetchFromBackend(
	setSolutions: React.Dispatch<React.SetStateAction<number[][]>>,
	setUpdate: React.Dispatch<React.SetStateAction<number>>
): void {
	invoke<PermGenData[]>("get_perm_gens")
		.then((data) => {
			console.log("from fetch: ", data);
			const isDone = data.some((gen) => gen.done);
			console.log("is done: ", !isDone);
			if (!isDone) {
				setTimeout(() => {
					setUpdate((prevState: number) => prevState + 1);
				}, 200);
			}
			const solutions: number[][] = data.map((gen) => gen.solution);
			setSolutions((previousSolutions) => [...previousSolutions, ...solutions]);
			// setSolutions(() => solutions);
		})
		.catch((err) => {
			console.log("Failed to send permutation data request to backend: ", err);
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
	const [update, setUpdate] = useState<number>(0);
	const [solutions, setSolutions] = useState<number[][]>([]);

	useEffect(() => {
		if (nodes.length > 1) {
			fetchFromBackend(setSolutions, setUpdate);
		}
		console.log("solutions: ", solutions, "nodes: ", nodes);
	}, [update]);

	useEffect(() => {
		return () => {
			nodes.splice(0);
		};
	}, []);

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
			if (nodes.length > 1) {
				startEA();
			}
			setUpdate((prevState) => prevState + 1);
			setSolutions([]);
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

		if (solutions.length > 0 && solutions[solutions.length - 1].length === nodes.length) {
			p5.push();
			p5.noFill();
			p5.stroke(0);
			p5.beginShape();
			solutions[solutions.length - 1].forEach((index) => {
				p5.vertex(nodes[index - 1].x, nodes[index - 1].y);
			});
			p5.endShape(p5.CLOSE);
			p5.pop();
		}
	}

	return <Sketch setup={setup} windowResized={windowResized} draw={draw} />;
}
