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

	get startBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	async open(): Promise<void> {
		await $("#SetupBenchmarkMMAS").click();
	}
}

describe("MMAS benchmark setup page", () => {
	const page = new SetupBenchmarkMMAS();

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

	it("Should not allow bitstring size and evaporation to be less than 0", async () => {
		await page.bitStrSize.setValue(0);
		await page.evaporation.setValue(0);
		await browser.keys([Key.Tab]);
		await expect(page.bitStrSize).toHaveValue("1");
		await expect(page.evaporation).toHaveValue("0.01");
		await page.bitStrSize.setValue(-1);
		await page.evaporation.setValue(-1);
		await browser.keys([Key.Tab]);
		await expect(page.bitStrSize).toHaveValue("1");
		await expect(page.evaporation).toHaveValue("0.01");
	});
});
