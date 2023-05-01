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

	beforeEach(async () => {
		await page.open();
	});

	it("OneMax", async () => {
		for (let index = 100; index <= 3000; index += 100) {
			await page.numberOfRuns.setValue(100);
			await page.bitStrSize.setValue(index);
			await page.startBtn.click();
			const t = await $("#doneIndicator");
			await t.waitUntil(
				async function () {
					return (await t.getText()) === "true";
				},
				{
					timeout: 10000000
				}
			);
			onemax.push(parseInt(await $("#averageNum").getText()));
			await $("#backBtn").click();
		}
	});

	it("LeadingOnes", async () => {
		for (let index = 100; index <= 1000; index += 100) {
			await page.numberOfRuns.setValue(100);
			await page.bitStrSize.setValue(index);
			await changeSelect(
				page.fitnessFunc,
				"Fitness is measured by amount of 1-bits before t"
			);
			await page.startBtn.click();
			const t = await $("#doneIndicator");
			await t.waitUntil(
				async function () {
					return (await t.getText()) === "true";
				},
				{
					timeout: 10000000
				}
			);
			leadingones.push(parseInt(await $("#averageNum").getText()));
			await $("#backBtn").click();
			console.log("onemax result", onemax);
			console.log("leadingones", leadingones);
		}
	});
});
