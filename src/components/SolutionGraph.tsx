import Sketch from "react-p5";
import type p5Types from "p5";
import type {Node} from "../RustTypes";

interface props {
	genes: Node[];
	solution: number[];
	done: boolean;
}

export default function SolutionGraph({genes, solution, done}: props): JSX.Element {
	let drawGenes: Node[] = [],
		width: number,
		height: number;
	
	function scaleGenes(): Node[] {
		let lowestGeneX = Number.POSITIVE_INFINITY,
			highestGeneX = Number.NEGATIVE_INFINITY,
			lowestGeneY = Number.POSITIVE_INFINITY,
			highestGeneY = Number.NEGATIVE_INFINITY,
			tmp;

		for (let i = genes.length - 1; i >= 0; i--) {
			tmp = genes[i].x;
			if (tmp < lowestGeneX) lowestGeneX = tmp;
			if (tmp > highestGeneX) highestGeneX = tmp;
			tmp = genes[i].y;
			if (tmp < lowestGeneY) lowestGeneY = tmp;
			if (tmp > highestGeneY) highestGeneY = tmp;
		}
		const scaleX = (width - 20) / (highestGeneX - lowestGeneX),
			scaleY = (height / 2 - 20) / (highestGeneY - lowestGeneY);

		let scaledGenes: Node[] = [];
		genes.forEach((gene) => {
			const scaledGene: Node = {
				index: gene.index,
				x: (gene.x - lowestGeneX) * scaleX + 10,
				y: (gene.y - lowestGeneY) * scaleY + 10
			};
			scaledGenes = [...scaledGenes, scaledGene];
		});
		return scaledGenes;
	}

	const setup = (p5: p5Types, canvasParentRef: Element): void => {
			if (genes !== undefined) {
				const canvasDiv = document.getElementById("myCanvasContainer");
				width = canvasDiv?.offsetWidth ?? 500;
				height = canvasDiv?.offsetHeight ?? 500;
				p5.createCanvas(width, height / 2).parent("myCanvasContainer");
				// sketchCanvas.id("myCanvas");
				// p5.createCanvas(width-40, height / 2).parent(canvasParentRef);
				// p5.background(255);
				p5.fill(0);
				/* Draw all the cities */
				if (genes.length !== 0) drawGenes = scaleGenes();
				drawGenes.forEach((gene) => {
					p5.ellipse(gene.x, gene.y, 10);
					p5.text(gene.index, gene.x - 5, gene.y < 250 ? gene.y + 25 : gene.y - 10);
				});
			}
		},
		draw = (p5: p5Types): void => {
			// console.log(genes);
			/* Clear the drawing such that a new solution is not drawn on top of an old one */
			p5.clear();
			p5.setup();
			/* Draw the solution */
			for (let i = 0; i < solution.length - 1; i++) {
				const slice = solution.slice(i, i + 2),
					gene1 = drawGenes.find((gene) => gene.index === slice[0]),
					gene2 = drawGenes.find((gene) => gene.index === slice[1]);
				p5.line(gene1?.x ?? 0, gene1?.y ?? 0, gene2?.x ?? 0, gene2?.y ?? 0);
			}
			const gene1 = drawGenes.find((gene) => gene.index === solution[0]),
				gene2 = drawGenes.find((gene) => gene.index === solution.slice(-1)[0]);
			p5.line(gene1?.x ?? 0, gene1?.y ?? 0, gene2?.x ?? 0, gene2?.y ?? 0);
			if (done) p5.noLoop();
		};
	return <Sketch setup={setup} draw={draw} />;
}
