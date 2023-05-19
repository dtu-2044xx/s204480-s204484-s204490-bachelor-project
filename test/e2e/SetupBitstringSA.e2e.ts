import {beforeEach} from "mocha";
import {type ChainablePromiseElement} from "webdriverio";

class SetupBitstringSA {
	get title(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#title");
	}

	get temp(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#temp");
	}

	get cooling(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#cooling");
	}

	get mutateMethod(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mutateMethod");
	}

	get mutateProp(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mutateProp");
	}

	get startBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	async open(): Promise<void> {
		await $("#SetupBitstringSA").click();
	}
}

describe("SA bitstring setup page", () => {
	const page = new SetupBitstringSA();

	beforeEach(async () => {
		await page.open();
	});

	it("Should be able to start the computation with default values and receive a best fitness of 24", async () => {
		await expect(page.startBtn).toBeClickable();
		await page.startBtn.click();
		const generationCounter = await $("#Generations");
		await generationCounter.waitUntil(
			async function () {
				return (await generationCounter.getHTML(false)) === ":  377";
			},
			{
				timeout: 10000,
				timeoutMsg: "The generation counter did not end up at 377"
			}
		);
		await $("#backBtn").click();
	});
});
