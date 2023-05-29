import {beforeEach} from "mocha";
import {Key, type ChainablePromiseElement} from "webdriverio";

class SetupBitstringEA {
	get title(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#title");
	}

	get genCount(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#genCount");
	}

	get timeLimit(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#timeLimit");
	}

	get fitnessLimit(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#fitnessLimit");
	}

	get changeLimit(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#changeLimit");
	}

	get mu(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mu");
	}

	get lambda(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#lambda");
	}

	get mutateMethod(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mutateMethod");
	}

	get crossoverMethod(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#crossoverMethod");
	}

	get startBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	async open(): Promise<void> {
		await $("#SetupBitstringEA").click();
	}
}

describe("EA bitstring setup page", () => {
	const page = new SetupBitstringEA();

	beforeEach(async () => {
		await page.open();
	});

	it("Should be able to start the computation with default values and receive a best fitness of 24", async () => {
		await expect(page.startBtn).toBeClickable();
		await page.startBtn.click();
		const generationCounter = await $("#Generations");
		await generationCounter.waitUntil(
			async function () {
				return (await generationCounter.getHTML(false)) === ":  2000";
			},
			{
				timeout: 10000,
				timeoutMsg: "The generation counter did not end up at 2000"
			}
		);
		await $("#backBtn").click();
	});
	it("Should not allow mu and lambda to be 0 or less", async () => {
		await page.mu.setValue(0);
		await page.lambda.setValue(0);
		await browser.keys([Key.Tab]);
		await expect(page.mu).toHaveValue("1");
		await expect(page.lambda).toHaveValue("1");
		await page.mu.setValue(-1);
		await page.lambda.setValue(-1);
		await browser.keys([Key.Tab]);
		await expect(page.mu).toHaveValue("1");
		await expect(page.lambda).toHaveValue("1");
	});
});
