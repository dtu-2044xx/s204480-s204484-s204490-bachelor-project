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

describe("EA benchmark setup page", () => {
	const page = new SetupBenchmarkEA();

	beforeEach(async () => {
		await page.open();
	});

	it("Should be able to start a computation and stop it by going back to the setup page", async () => {
		await expect(page.startBtn).toBeClickable();
		await page.bitStrSize.setValue(1000);
		await page.startBtn.click();
		await $("#backBtn").click();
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
	it("Should be able to start multiple runs", async () => {
		await page.numberOfRuns.setValue(3);
		await page.startBtn.click();
		await $("#backBtn").click();
	});
	it("Should not allow mu, lambda and bitstring size to be 0 or less", async () => {
		await page.mu.setValue(0);
		await page.lambda.setValue(0);
		await page.bitStrSize.setValue(0);
		await browser.keys([Key.Tab]);
		await expect(page.mu).toHaveValue("1");
		await expect(page.lambda).toHaveValue("1");
		await expect(page.bitStrSize).toHaveValue("1");
		await page.mu.setValue(-1);
		await page.lambda.setValue(-1);
		await page.bitStrSize.setValue(-1);
		await browser.keys([Key.Tab]);
		await expect(page.mu).toHaveValue("1");
		await expect(page.lambda).toHaveValue("1");
		await expect(page.bitStrSize).toHaveValue("1");
	});
});
