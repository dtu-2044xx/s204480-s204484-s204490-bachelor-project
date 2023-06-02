import {beforeEach} from "mocha";
import {Key, type ChainablePromiseElement} from "webdriverio";

class SetupPermutationEA {
	get startTemperature(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startTemperature");
	}

	get CoolingSchedule(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#CoolingSchedule");
	}

	get MutationMethod(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#MutationMethod");
	}

	get numberOfRuns(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#numberOfRuns");
	}

	get startBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	get validity(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#validity");
	}

	async open(): Promise<void> {
		await $("#SetupPermutationSA").click();
	}
}

describe("SA permutation setup page", () => {
	const page = new SetupPermutationEA();

	beforeEach(async () => {
		await page.open();
	});

	it("Should be able to start the computation with default values and receive 6211 generations", async () => {
		await expect(page.startBtn).toBeClickable();
		await page.startBtn.click();
		const generationCounter = await $("#Generations");
		await generationCounter.waitUntil(
			async function () {
				return (await generationCounter.getHTML(false)) === ":  6211";
			},
			{
				timeout: 10000,
				timeoutMsg: "The generation counter did not end up at 6211"
			}
		);
		await $("#backBtn").click();
	});
	it("Should be able to start multiple runs", async () => {
		await page.numberOfRuns.setValue(3);
		await page.startBtn.click();
		await $("#backBtn").click();
	});
	it("Should not accept negative numbers as input", async () => {
		await page.startTemperature.setValue(-1);
		await browser.keys([Key.Tab]);
		await expect(page.startTemperature).toHaveValue("0.00");
	});
});
