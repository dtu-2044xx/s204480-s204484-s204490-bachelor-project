import {writeFile} from "fs";
import {beforeEach} from "mocha";
import {Key, type ChainablePromiseElement} from "webdriverio";

class SetupBenchmarkMMAS {
	get title(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#title");
	}

	get evaporation(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#evaporation");
	}

	get bitStrSize(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#bitStrSize");
	}

	get fitnessFunc(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#fitnessFunc");
	}

	get numberOfRuns(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#numberOfRuns");
	}

	get mmasType(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mmasType");
	}

	get startBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	async open(): Promise<void> {
		await $("#SetupBenchmarkMMAS").click();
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

describe("MMAS benchmark experiment", () => {
	const page = new SetupBenchmarkMMAS();
	const nonstar: number[] = [];
	const star: number[] = [];

	beforeEach(async () => {
		await page.open();
	});

	it("OneMax on MMAS", async () => {
		for (let index = 100; index <= 200; index += 100) {
			await page.bitStrSize.setValue(index);
			await page.evaporation.setValue(0.5);
			await changeSelect(page.fitnessFunc, "OneMax");
			await changeSelect(page.mmasType, "MMAS");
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
			nonstar.push(parseInt(await $("#averageNum").getText()));
			await $("#backBtn").click();
		}
	});
	it("OneMax on MMAS", async () => {
		for (let index = 100; index <= 200; index += 100) {
			await page.bitStrSize.setValue(index);
			await page.evaporation.setValue(0.5);
			await changeSelect(page.fitnessFunc, "OneMax");
			await changeSelect(page.mmasType, "MMAS*");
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
			star.push(parseInt(await $("#averageNum").getText()));
			await $("#backBtn").click();
		}
		writeFile("./experiment_results/MMAS-star.txt", JSON.stringify(star), function (err) {
			if (err) {
				console.error("Could not write to experiment results file");
			}
		});
		writeFile("./experiment_results/MMAS-nonstar.txt", JSON.stringify(nonstar), function (err) {
			if (err) {
				console.error("Could not write to experiment results file");
			}
		});
	});
});
