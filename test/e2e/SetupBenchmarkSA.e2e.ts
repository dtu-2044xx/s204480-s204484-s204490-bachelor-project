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

	get startBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	async open(): Promise<void> {
		await $("#SetupBenchmarkSA").click();
	}
}

describe("SA benchmark setup page", () => {
	const page = new SetupBenchmarkSA();

	beforeEach(async () => {
		await page.open();
	});

	it("Should be able to start the computation with default values and receive a best fitness of 24", async () => {
		await expect(page.startBtn).toBeClickable();
		await page.startBtn.click();
		const bestFitness = await $("#Fitness");
		await bestFitness.waitUntil(
			async function () {
				return (await bestFitness.getHTML(false)) === ":  24";
			},
			{
				timeout: 10000,
				timeoutMsg: "Best fitness did not end up being 24"
			}
		);
		await $("#backBtn").click();
	});
	it("Should not allow temperatue and bitstring size to be 0 or less", async () => {
		await page.bitStrSize.setValue(0);
		await browser.keys([Key.Tab]);
		await expect(page.bitStrSize).toHaveValue("1");
		await page.temp.setValue(-1);
		await page.bitStrSize.setValue(-1);
		await browser.keys([Key.Tab]);
		await expect(page.temp).toHaveValue("0");
		await expect(page.bitStrSize).toHaveValue("1");
	});
	it("Should not allow mutation probability to be negative", async () => {
		await page.mutateProb.setValue(-1);
		await browser.keys([Key.Tab]);
		await expect(page.mutateProb).toHaveValue("0");
	});
});
