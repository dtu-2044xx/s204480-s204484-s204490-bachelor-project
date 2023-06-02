/** File written by Mathias (s204480) */
import Sketch from "react-p5";
import type p5Types from "p5";
import {writeTextFile, BaseDirectory, createDir} from "@tauri-apps/api/fs";
import {invoke} from "@tauri-apps/api";
import type {MMASPermSetup, EAPermSetup, PermGenData, SAPermSetup} from "../rustTypes";
import {useEffect, useState} from "react";
import {stopPerm} from "../services";
import {appDataDir} from "@tauri-apps/api/path";

let filePath: string;

/** Creates a path to the users AppData directory and creates the file CustomTSP.tsp */
function CreateFilePath(): void {
	(async () => {
		await createDir("", {dir: BaseDirectory.AppData, recursive: true});
		filePath = (await appDataDir()) + "CustomTSP.tsp";
	})().catch((error) => {
		console.log(error);
	});
}

/** Converts the nodes array to a string that is written to the CustomTSP file */
async function writeTSP(nodes: Node[]): Promise<void> {
	let tsp: string = "";
	nodes.forEach((node, index) => {
		tsp = tsp.concat(String(index + 1) + " " + String(node.x) + " " + String(node.y) + "\n");
	});
	await writeTextFile(filePath, tsp);
}

/** Invokes the backend to start an computation with given algorithm and setupObj */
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

/** The class for a Node object */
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
		if (color > 100) {
			this.p5.stroke(150);
		} else {
			this.p5.noStroke();
		}
		this.p5.ellipse(this.x, this.y, this.r * 2);
		this.p5.pop();
	}

	contains(x: number, y: number): boolean {
		return this.p5.dist(x, y, this.x, this.y) < this.r;
	}

	covered(x: number, y: number, r: number): boolean {
		return this.p5.dist(x, y, this.x, this.y) < r;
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

/** The TSPMaker component */
export default function TSPMaker({
	algorithmToRun,
	setupObj,
	validInput
}: TSPMakerProps): JSX.Element {
	const [update, setUpdate] = useState<number>(0);
	let nodesWasDeleted = false;
	tspMakerSetupObj = setupObj;
	tspMakerValidInput = validInput;
	const [infoText, setInfoText] = useState<string>("");

	useEffect(() => {
		if (nodes.length > 0) {
			setInfoText(
				" - " +
					String(nodes.length) +
					String(nodes.length > 1 ? " nodes " : " node ") +
					"drawn"
			);
		}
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
			setInfoText("");
		};
	}, []);

	function writeTSPfileThenRun(): void {
		stopPerm();
		writeTSP(nodes)
			.then(() => {
				if (nodes.length > 1 && tspMakerValidInput) {
					startPerm(algorithmToRun, {
						...tspMakerSetupObj,
						filePath,
						amountOfRuns: 1
					});
				} else {
					edges.splice(0);
				}
			})
			.catch((error) => {
				console.log(error);
			});
		setUpdate((prevState) => prevState + 1);
	}

	function setup(p5: p5Types, canvasParentRef: Element): void {
		const container = document.querySelector(".customTSP-container");
		const canvas = p5
			.createCanvas(container?.clientWidth ?? 500, container?.clientHeight ?? 300)
			.parent(canvasParentRef);
		canvas.mousePressed(() => {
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
		});
		canvas.mouseReleased(() => {
			writeTSPfileThenRun();
		});
	}

	function mouseDragged(p5: p5Types): void {
		if (p5.mouseX < p5.width && p5.mouseX > 0 && p5.mouseY < p5.height && p5.mouseY > 0) {
			const noNodesUnderMouse = nodes.every((node) => !node.contains(p5.mouseX, p5.mouseY));
			if (noNodesUnderMouse) {
				nodes.push(new Node({p5, x: p5.mouseX, y: p5.mouseY}));
			}
		}
	}

	function keyReleased(p5: p5Types): void {
		if (
			p5.mouseX < p5.width &&
			p5.mouseX > 0 &&
			p5.mouseY < p5.height &&
			p5.mouseY > 0 &&
			nodesWasDeleted
		) {
			writeTSPfileThenRun();
			nodesWasDeleted = false;
		}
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

		if (p5.keyIsPressed) {
			const radius = 25;
			for (let i = nodes.length - 1; i >= 0; i--) {
				if (nodes[i].covered(p5.mouseX, p5.mouseY, radius)) {
					nodes.splice(i, 1);
					nodesWasDeleted = true;
				}
			}
			p5.push();
			p5.stroke(150);
			p5.ellipse(p5.mouseX, p5.mouseY, 2 * radius);
			p5.pop();
		}
	}

	return (
		<div>
			<div className="mantine-ittua2 ">Live Draw TSP {infoText}</div>
			<Sketch
				className="customTSP-container"
				setup={setup}
				draw={draw}
				mouseDragged={mouseDragged}
				keyReleased={keyReleased}
			/>
		</div>
	);
}
