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

describe("EA benchmark experiment", () => {
	const page = new SetupBenchmarkEA();
	const onemax: number[] = [];
	const leadingones: number[] = [];
	const rls: number[] = [];

	beforeEach(async () => {
		await page.open();
	});

	it("OneMax", async () => {
		for (let index = 100; index <= 200; index += 100) {
			await page.mu.setValue(1);
			await page.lambda.setValue(1);
			await page.bitStrSize.setValue(index);
			await changeSelect(page.mutateMethod, "All");
			await changeSelect(page.crossoverMethod, "None");
			await changeSelect(page.fitnessFunc, "OneMax");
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
			onemax.push(parseInt(await $("#averageNum").getText()));
			await $("#backBtn").click();
		}
	});

	it("OneMax RLS", async () => {
		for (let index = 100; index <= 200; index += 100) {
			await page.mu.setValue(1);
			await page.lambda.setValue(1);
			await page.bitStrSize.setValue(index);
			await changeSelect(page.mutateMethod, "RLS");
			await changeSelect(page.crossoverMethod, "None");
			await changeSelect(page.fitnessFunc, "OneMax");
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
			rls.push(parseInt(await $("#averageNum").getText()));
			await $("#backBtn").click();
		}
	});

	it("LeadingOnes", async () => {
		for (let index = 100; index <= 200; index += 100) {
			await page.mu.setValue(1);
			await page.lambda.setValue(1);
			await page.bitStrSize.setValue(index);
			await changeSelect(page.mutateMethod, "All");
			await changeSelect(page.crossoverMethod, "None");
			await changeSelect(page.fitnessFunc, "LeadingOnes");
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
			leadingones.push(parseInt(await $("#averageNum").getText()));
			await $("#backBtn").click();
			writeFile("./experiment_results/ea-onemax.txt", JSON.stringify(onemax), function (err) {
				if (err) {
					console.error("Could not write to experiment results file");
				}
			});
			writeFile(
				"./experiment_results/ea-leadingones.txt",
				JSON.stringify(leadingones),
				function (err) {
					if (err) {
						console.error("Could not write to experiment results file");
					}
				}
			);
			writeFile("./experiment_results/ea-rls.txt", JSON.stringify(rls), function (err) {
				if (err) {
					console.error("Could not write to experiment results file");
				}
			});
		}
	});
});
