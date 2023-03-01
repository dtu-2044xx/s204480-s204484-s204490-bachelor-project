import Sketch from "react-p5";
import type p5Types from "p5";
import type {gene} from "../interfaces";

interface props {
	genes: gene[];
	solution: number[];
	done: boolean;
}

export default function SolutionGraph({
	genes,
	solution,
	done
}: props): JSX.Element {
	const setup = (p5: p5Types, canvasParentRef: Element): void => {
		p5.createCanvas(500, 500).parent(canvasParentRef);
		p5.background(255);
		p5.fill(0);
		/* Draw all the cities */
		genes.forEach((gene) => {
			p5.ellipse(gene.x, gene.y, 10);
			p5.text(
				gene.index,
				gene.x - 5,
				gene.y < 250 ? gene.y + 25 : gene.y - 10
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
			p5.line(gene1?.x ?? 0, gene1?.y ?? 0, gene2?.x ?? 0, gene2?.y ?? 0);
		}
		const gene1 = genes.find((gene) => gene.index === solution[0]);
		const gene2 = genes.find(
			(gene) => gene.index === solution.slice(-1)[0]
		);
		p5.line(gene1?.x ?? 0, gene1?.y ?? 0, gene2?.x ?? 0, gene2?.y ?? 0);
	};

	return <Sketch setup={setup} draw={draw} />;
}
