import Sketch from "react-p5";
import type p5Types from "p5";

export default function SolutionGraph(): JSX.Element {
	const setup = (p5: p5Types, canvasParentRef: Element): void => {
		p5.createCanvas(500, 500).parent(canvasParentRef);
	};

	const draw = (p5: p5Types): void => {
		p5.background(255);
		p5.fill(0);
		p5.ellipse(50, 50, 20, 20);
		p5.ellipse(150, 250, 20, 20);
		p5.ellipse(300, 50, 20, 20);
		p5.line(50, 50, 150, 250);
		p5.line(150, 250, 150, 250);
		p5.line(300, 50, 150, 250);
		p5.line(300, 50, 50, 50);
	};

	return <Sketch setup={setup} draw={draw} />;
}
