import Sketch from "react-p5";
import type p5Types from "p5";
import {writeTextFile, BaseDirectory, createDir} from "@tauri-apps/api/fs";
import {invoke} from "@tauri-apps/api";
import type {MMASPermSetup, EAPermSetup, PermGenData, SAPermSetup} from "../rustTypes";
import {useEffect, useState} from "react";
import {stopPerm} from "../services";
import {appDataDir} from "@tauri-apps/api/path";

let filePath: string;

function CreateFilePath(): void {
	(async () => {
		await createDir("", {dir: BaseDirectory.AppData, recursive: true});
		filePath = (await appDataDir()) + "CustomTSP.tsp";
	})().catch((error) => {
		console.log(error);
	});
}

function writeTSP(nodes: Node[]): void {
	let tsp: string = "";
	nodes.forEach((node, index) => {
		tsp = tsp.concat(String(index + 1) + " " + String(node.x) + " " + String(node.y) + "\n");
	});

	(async () => {
		await writeTextFile(filePath, tsp);
	})().catch((error) => {
		console.log(error);
	});
}

function startPerm(
	algorithmToRun: string,
	setupObj: EAPermSetup | MMASPermSetup | SAPermSetup
): void {
	invoke(algorithmToRun, {setup: setupObj})
		.then(() => {
			console.log("Successfully started ", algorithmToRun);
		})
		.catch((err) => {
			console.log(err);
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
	r: number = 5;

	constructor({p5, x, y}: NodeProps) {
		this.p5 = p5;
		this.x = x;
		this.y = y;
	}

	draw(color: number): void {
		this.p5.push();
		this.p5.fill(color);
		this.p5.noStroke();
		this.p5.ellipse(this.x, this.y, this.r * 2);
		this.p5.pop();
	}

	contains(x: number, y: number): boolean {
		return this.p5.dist(x, y, this.x, this.y) < this.r;
	}
}

const nodes: Node[] = [];
let isNotDone: boolean = true;
let edges: number[][] = [];
let tspMakerSetupObj: EAPermSetup | MMASPermSetup | SAPermSetup;
let tspMakerValidInput: boolean;

interface TSPMakerProps {
	setupObj: EAPermSetup | MMASPermSetup | SAPermSetup;
	algorithmToRun: string;
	validInput: boolean;
}

export default function TSPMaker({
	algorithmToRun,
	setupObj,
	validInput
}: TSPMakerProps): JSX.Element {
	const [update, setUpdate] = useState<number>(0);
	tspMakerSetupObj = setupObj;
	tspMakerValidInput = validInput;

	useEffect(() => {
		if (nodes.length > 1) {
			invoke<PermGenData[]>("get_perm_gens")
				.then((data) => {
					isNotDone = data.length === 0 || data.every((gen) => !gen.done);
					if (isNotDone) {
						setTimeout(() => {
							setUpdate((prevState: number) => prevState + 1);
						}, 30);
					}
					const solutions: number[][] = data.map((gen) => gen.solution);
					if (
						solutions.length > 0 &&
						solutions[solutions.length - 1].length === nodes.length
					) {
						edges = solutions[solutions.length - 1].map((index) => [
							nodes[index - 1].x,
							nodes[index - 1].y
						]);
					}
				})
				.catch((err) => {
					console.log("Failed to send permutation data request to backend: ", err);
				});
		}
	}, [update]);

	useEffect(() => {
		CreateFilePath();
		return () => {
			nodes.splice(0);
			edges.splice(0);
			// stopPerm();
		};
	}, []);

	function setup(p5: p5Types, canvasParentRef: Element): void {
		const container = document.querySelector(".customTSP-container");
		const canvas = p5
			.createCanvas(container?.clientWidth ?? 500, container?.clientHeight ?? 300)
			.parent(canvasParentRef);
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
			stopPerm();
			writeTSP(nodes);
			if (nodes.length > 1 && tspMakerValidInput) {
				startPerm(algorithmToRun, {
					...tspMakerSetupObj,
					filePath,
					amountOfRuns: 1
				});
			} else {
				edges.splice(0);
			}
			setUpdate((prevState) => prevState + 1);
		});
	}

	function draw(p5: p5Types): void {
		const container = document.querySelector(".customTSP-container");
		p5.resizeCanvas(container?.clientWidth ?? 500, container?.clientHeight ?? 300);

		// draw edges
		p5.push();
		p5.noFill();
		p5.stroke(0);
		p5.beginShape();
		edges.forEach((node) => {
			p5.vertex(node[0], node[1]);
		});
		p5.endShape(p5.CLOSE);
		p5.pop();

		// draw nodes
		nodes.forEach((node) => {
			if (node.contains(p5.mouseX, p5.mouseY)) {
				node.draw(255);
			} else {
				node.draw(0);
			}
		});
	}

	return (
		<div>
			<div className="mantine-ittua2 ">Live Draw TSP</div>
			<Sketch
				className="customTSP-container"
				setup={setup}
				draw={draw}
				style={{
					border: "1px solid lightgrey",
					width: "100%",
					height: "300px",
					margin: "0",
					padding: "0"
				}}
			/>
		</div>
	);
}
