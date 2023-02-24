import Sketch from "react-p5";
import type p5Types from "p5";
import type {gene} from "../interfaces";

interface props {
	genes: gene[];
	solution: number[];
	done: boolean;
}

const width = 490;
const height = 490;

let lowestGeneX = Number.POSITIVE_INFINITY;
let highestGeneX = Number.NEGATIVE_INFINITY;
let lowestGeneY = Number.POSITIVE_INFINITY;
let highestGeneY = Number.NEGATIVE_INFINITY;
let tmp;
let scaleX: number;
let scaleY: number;

export default function SolutionGraph({
	genes,
	solution,
	done
}: props): JSX.Element {
	for (let i = genes.length - 1; i >= 0; i--) {
		tmp = genes[i].x;
		if (tmp < lowestGeneX) lowestGeneX = tmp;
		if (tmp > highestGeneX) highestGeneX = tmp;
		tmp = genes[i].y;
		if (tmp < lowestGeneY) lowestGeneY = tmp;
		if (tmp > highestGeneY) highestGeneY = tmp;
	}
	scaleX = width / highestGeneX;
	scaleY = height / highestGeneY;
	const setup = (p5: p5Types, canvasParentRef: Element): void => {
		p5.createCanvas(width + 10, height + 10).parent(canvasParentRef);
		p5.background(255);
		p5.fill(0);
		/* Draw all the cities */
		genes.forEach((gene) => {
			p5.ellipse(
				(gene.x - lowestGeneX) * scaleX + 10,
				(gene.y - lowestGeneY) * scaleY + 10,
				10
			);
		});
	};

	const draw = (p5: p5Types): void => {
		if (done) p5.noLoop();
		/* Clear the drawing such that a new solution is not drawn on top of an old one */
		p5.clear();
		p5.setup();
		/* Draw the solution */
		for (let i = 0; i < solution.length - 1; i++) {
			const slice = solution.slice(i, i + 2);
			const gene1 = genes.find((gene) => gene.index === slice[0]);
			const gene2 = genes.find((gene) => gene.index === slice[1]);
			p5.line(
				(gene1?.x ?? 0 - lowestGeneX) * scaleX + 10 ?? 0,
				(gene1?.y ?? 0 - lowestGeneY) * scaleY + 10 ?? 0,
				(gene2?.x ?? 0 - lowestGeneX) * scaleX + 10 ?? 0,
				(gene2?.y ?? 0 - lowestGeneY) * scaleY + 10 ?? 0
			);
		}
		const gene1 = genes.find((gene) => gene.index === solution[0]);
		const gene2 = genes.find(
			(gene) => gene.index === solution.slice(-1)[0]
		);
		p5.line(
			(gene1?.x ?? 0 - lowestGeneX) * scaleX + 10 ?? 0,
			(gene1?.y ?? 0 - lowestGeneY) * scaleY + 10 ?? 0,
			(gene2?.x ?? 0 - lowestGeneX) * scaleX + 10 ?? 0,
			(gene2?.y ?? 0 - lowestGeneY) * scaleY + 10 ?? 0
		);
	};

	return <Sketch setup={setup} draw={draw} />;
}
