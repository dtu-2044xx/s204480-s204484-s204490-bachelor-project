import {writeFile} from "fs";
import {beforeEach} from "mocha";
import {Key, type ChainablePromiseElement} from "webdriverio";

class SetupBenchmarkSA {
	get title(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#title");
	}

	get temp(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#temp");
	}

	get cooling(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#cooling");
	}

	get bitStrSize(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#bitStrSize");
	}

	get fitnessFunc(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#fitnessFunc");
	}

	get mutateMethod(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mutateMethod");
	}

	get mutateProb(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mutateProb");
	}

	get numberOfRuns(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#numberOfRuns");
	}

	get startBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	async open(): Promise<void> {
		await $("#SetupBenchmarkSA").click();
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

describe("SA benchmark experiment", () => {
	const page = new SetupBenchmarkSA();
	const rls: number[] = [];

	beforeEach(async () => {
		await page.open();
	});

	it("SA RLS should look like (1+1) EA with RLS, both with OneMax", async () => {
		for (let index = 100; index <= 3000; index += 100) {
			await page.temp.setValue(1);
			await changeSelect(page.cooling, "Exp");
			await page.bitStrSize.setValue(index);
			await changeSelect(page.fitnessFunc, "OneMax");
			await changeSelect(page.mutateMethod, "RLS");
			await page.mutateProb.setValue(0);
			await page.numberOfRuns.setValue(100);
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
			rls.push(parseInt(await $("#averageNum").getText()));
			await $("#backBtn").click();
		}
		writeFile("./sa-rls.txt", JSON.stringify(rls), function (err) {
			if (err) {
				console.error("Crap happens");
			}
		});
	});
});
