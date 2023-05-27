import Sketch from "react-p5";
import type p5Types from "p5";
import {writeTextFile, BaseDirectory} from "@tauri-apps/api/fs";
import {invoke} from "@tauri-apps/api";
import type {MMASPermSetup, EAPermSetup, PermGenData, SAPermSetup} from "../rustTypes";
import {useEffect, useState} from "react";
import {stopPerm} from "../services";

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

function startPerm(
	algorithmToRun: string,
	setupObj: EAPermSetup | MMASPermSetup | SAPermSetup
): void {
	console.log("setupObj: ", setupObj);
	invoke(algorithmToRun, {setup: setupObj})
		.then(() => {
			console.log("Successfully started ", algorithmToRun);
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
			console.log("is done: ", isDone);
			if (!isDone) {
				setTimeout(() => {
					setUpdate((prevState: number) => prevState + 1);
				}, 30);
			}
			const solutions: number[][] = data.map((gen) => gen.solution);
			// setSolutions((previousSolutions) => [...previousSolutions, ...solutions]);
			setSolutions(solutions);
			console.log("solutions form fetch: ", solutions);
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

interface TSPMakerProps {
	setupObj: EAPermSetup | MMASPermSetup | SAPermSetup;
	algorithmToRun: string;
}

export default function TSPMaker({algorithmToRun, setupObj}: TSPMakerProps): JSX.Element {
	const container = document.querySelector(".react-p5");
	const [update, setUpdate] = useState<number>(0);
	const [solutions, setSolutions] = useState<number[][]>([]);
	const [edges, setEdges] = useState<number[][]>([]);

	useEffect(() => {
		if (nodes.length > 1) {
			fetchFromBackend(setSolutions, setUpdate);
		}
		console.log("solutions: ", solutions, "nodes: ", nodes);
		if (solutions.length > 0 /* && solutions[solutions.length - 1].length === nodes.length */) {
			const newEdges = solutions[solutions.length - 1].map((index) => [
				nodes[index - 1].x,
				nodes[index - 1].y
			]);
			setEdges(newEdges);
		}
	}, [update]);

	useEffect(() => {
		return () => {
			nodes.splice(0);
			stopPerm();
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
				startPerm(algorithmToRun, {
					...setupObj,
					filePath: "/Users/mathias/Desktop/TEST.tsp"
				});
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

		p5.push();
		p5.noFill();
		p5.stroke(0);
		p5.beginShape();
		edges.forEach((node) => {
			p5.vertex(node[0], node[1]);
		});
		p5.endShape(p5.CLOSE);
		p5.pop();
	}

	return <Sketch setup={setup} windowResized={windowResized} draw={draw} />;
}
