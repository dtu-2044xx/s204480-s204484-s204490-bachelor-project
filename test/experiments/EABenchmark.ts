import {beforeEach} from "mocha";
import {type ChainablePromiseElement} from "webdriverio";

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

describe("EA benchmark experiment", () => {
	const page = new SetupBenchmarkEA();
	const res: number[] = [];

	beforeEach(async () => {
		await page.open();
	});

	it("OneMax", async () => {
		for (let index = 100; index <= 1500; index += 100) {
			await page.numberOfRuns.setValue(100);
			await page.bitStrSize.setValue(index);
			await page.startBtn.click();
			const t = await $("#doneIndicator");
			await t.waitUntil(
				async function () {
					return (await t.getText()) === "true";
				},
				{
					timeout: 1000000
				}
			);
			res.push(parseInt(await $("#averageNum").getText()));
			await $("#backBtn").click();
			console.log("result", res);
		}
	});
});
