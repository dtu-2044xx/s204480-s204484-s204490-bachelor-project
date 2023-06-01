import {writeFile} from "fs";
import {beforeEach} from "mocha";
import {Key, type ChainablePromiseElement} from "webdriverio";

class SetupBenchmarkEA {
	get title(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#title");
	}

	get mu(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mu");
	}

	get lambda(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#lambda");
	}

	get bitStrSize(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#bitStrSize");
	}

	get mutateMethod(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mutateMethod");
	}

	get mutationProbability(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mutatationProbability");
	}

	get crossoverMethod(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#crossoverMethod");
	}

	get fitnessFunc(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#fitnessFunc");
	}

	get numberOfRuns(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#numberOfRuns");
	}

	get startBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	async open(): Promise<void> {
		await $("#SetupBenchmarkEA").click();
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

describe("Optimized bit flip", () => {
	const page = new SetupBenchmarkEA();

	beforeEach(async () => {
		await page.open();
	});

	it("Optimized Bit Flip", async () => {
		const mutationProbability: number = 0;
		const mutationFunctions: string[] = ["All", "Improved"];
		const fitnessFunctions: string[] = ["OneMax"]; //, "LeadingOnes"];
		const bitstringSizes: number[] = [];
		for (let bitstringSize = 100; bitstringSize <= 2000; bitstringSize += 100) {
			bitstringSizes.push(bitstringSize);
		}
		// const mutationProbabilities: number[] = [
		// 	0.0001, 0.0005, 0.001, 0.0015, 0.002, 0.0025, 0.003, 0.0035
		// ];
		for (const fitnessFunction of fitnessFunctions) {
			for (const mutationFunction of mutationFunctions) {
				const averageNumbers: number[] = [];
				const CPUTimes: number[] = [];
				for (const bitstringSize of bitstringSizes) {
					// for (const mutationProbability of mutationProbabilities) {
					await page.mu.setValue(1);
					await page.lambda.setValue(1);
					await page.bitStrSize.setValue(bitstringSize);
					await changeSelect(page.mutateMethod, mutationFunction);
					await page.mutationProbability.setValue(mutationProbability);
					await changeSelect(page.crossoverMethod, "None");
					await changeSelect(page.fitnessFunc, fitnessFunction);
					await page.numberOfRuns.setValue(100);
					await page.startBtn.click();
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
						"./experiment_results/" + String(bitstringSize) + ".txt",
						"",
						function (err) {
							if (err) {
								console.error("Could not write to experiment results file");
							}
						}
					);
				}

				const parameters: string = "mutationProbability: " + String(mutationProbability);
				writeFile(
					"./experiment_results/" + mutationFunction + "-" + fitnessFunction + ".txt",
					parameters +
						// "\nmutationProbabilities: " +
						// JSON.stringify(mutationProbabilities) +
						"\nbitstringSizes: " +
						JSON.stringify(bitstringSizes) +
						"\naverageNumbers: " +
						JSON.stringify(averageNumbers) +
						"\nCPUTimes: " +
						JSON.stringify(CPUTimes),
					function (err) {
						if (err) {
							console.error("Could not write to experiment results file");
						}
					}
				);
			}
		}
	});
});
