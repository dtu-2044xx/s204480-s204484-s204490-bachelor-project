import {writeFile} from "fs";
import {beforeEach} from "mocha";
import {Key, type ChainablePromiseElement} from "webdriverio";

class SetupPermutationEA {
	get getTitle(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#title");
	}

	get getGenerationCount(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#genCount");
	}

	get getTimeLimit(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#timeLimit");
	}

	get getFitnessLimit(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#fitnessLimit");
	}

	get getChangeLimit(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#changeLimit");
	}

	get getMu(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mu");
	}

	get getLambda(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#lambda");
	}

	get getMutationFunction(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mutateMethod");
	}

	get getCrossoverFunction(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#crossoverMethod");
	}

	get getEAType(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#eaType");
	}

	get getNumberOfRuns(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#numberOfRuns");
	}

	get getStartBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	async open(): Promise<void> {
		await $("#SetupPermutationEA").click();
	}
}

async function changeSelect(
	selectElem: ChainablePromiseElement<WebdriverIO.Element>,
	value: string
): Promise<void> {
	await selectElem.setValue("a");
	await browser.keys([Key.Ctrl, "a", Key.Backspace]);
	await selectElem.setValue(value);
	await browser.keys([Key.ArrowDown, Key.Enter]);
}
async function returnAverageNumAndCPUTime(): Promise<[number, number]> {
	const averageNumString: string = await $("#averageNum").getText();
	const CPUTimeString: string = await $("#CPU-time-ms").getText();
	const averageNum = parseInt(averageNumString.replaceAll(/\D/g, ""));
	const CPUTime = parseInt(CPUTimeString.replaceAll(/\D/g, ""));
	return [averageNum, CPUTime];
}

describe("EA Perm", () => {
	const page = new SetupPermutationEA();

	beforeEach(async () => {
		await page.open();
	});

	it("Generations", async () => {
		const timeLimit: number = 0;
		const fitnessLimit: number = 0;
		const changeLimit: number = 0;
		// const mu: number = 1;
		// const lambda: number = 1;
		// const EATypes: string[] = ["+"]; //, ","];
		const mutationFunctions: string[] = [
			// "None",
			"2-opt"
			// "Deterministic Local Search",
			// "Jump",
			// "Exchange"
		];
		const crossoverFunctions: string[] = ["None"]; //, "Order"];
		const mus: number[] = [1, 2]; // 10, 50, 100, 500, 1000]; // , 500, 1000]; //, 1000];
		const lambdas: number[] = [1, 2, 10, 50, 100]; //, 500, 1000];
		// const generations: number[] = [1000]; // 2000, 3000, 4000, 5000]; //, 7500, 10000];
		// for (let generationCount = 1000; generationCount <= 5000; generationCount += 1000) {
		// 	generations.push(generationCount);
		// }
		// const mu: number = 1;
		const EAType: string = ",";
		// for (const EAType of EATypes) {
		for (const crossoverFunction of crossoverFunctions) {
			for (const mutationFunction of mutationFunctions) {
				// if (crossoverFunction === mutationFunction) {
				// 	continue;
				// }
				for (const mu of mus) {
					const averageNumbers: number[] = [];
					const CPUTimes: number[] = [];
					for (const lambda of lambdas) {
						if (lambda <= mu) continue;
						// const lambda: number = mu;
						const generationCount: number = 2000;
						await page.getGenerationCount.setValue(generationCount);
						await page.getTimeLimit.setValue(timeLimit);
						await page.getFitnessLimit.setValue(fitnessLimit);
						await page.getChangeLimit.setValue(changeLimit);
						await page.getMu.setValue(mu);
						await page.getLambda.setValue(lambda);
						await changeSelect(page.getMutationFunction, mutationFunction);
						await changeSelect(page.getCrossoverFunction, crossoverFunction);
						await changeSelect(page.getEAType, EAType);
						await page.getNumberOfRuns.setValue(100);
						// await browser.pause(30000);
						await page.getStartBtn.click();
						const checkmark = await $("#checkmark");
						await checkmark.waitUntil(
							async function () {
								return await checkmark.isDisplayed();
							},
							{
								timeout: 10000000
							}
						);
						const [averageNumber, CPUTime] = await returnAverageNumAndCPUTime();
						averageNumbers.push(averageNumber);
						CPUTimes.push(CPUTime);
						await $("#backBtn").click();
						writeFile(
							"./experiment_results/" + String(lambda) + ".txt",
							"",
							function (err) {
								if (err) {
									console.error("Could not write to experiment results file");
								}
							}
						);
					}
					const parameters: string =
						"mu: " +
						String(mu) +
						"\nDesired fitness: " +
						String(fitnessLimit) +
						"\nTime limit: " +
						String(timeLimit) +
						"\nEAType: " +
						EAType +
						"\nCrossover Function: " +
						crossoverFunction +
						"\nMutation Function: " +
						mutationFunction;
					writeFile(
						"./experiment_results/" +
							String(mu) +
							"-" +
							EAType +
							"-" +
							crossoverFunction +
							"-" +
							mutationFunction +
							".txt",
						parameters +
							"\nLambdas: " +
							JSON.stringify(lambdas).replaceAll(/,/g, "\n") +
							"\naverageNumbers: " +
							JSON.stringify(averageNumbers).replaceAll(/,/g, "\n") +
							"\nCPUTimes: " +
							JSON.stringify(CPUTimes).replaceAll(/,/g, "\n"),
						function (err) {
							if (err) {
								console.error("Could not write to experiment results file");
							}
						}
					);
				}
			}
		}
	});
});
