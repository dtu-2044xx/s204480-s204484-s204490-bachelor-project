import {beforeEach} from "mocha";
import {Key, type ChainablePromiseElement} from "webdriverio";

class SetupPermutationMMAS {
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

	get alpha(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#alpha");
	}

	get beta(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#beta");
	}

	get evaporation(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#evaporation");
	}

	get mmasType(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mmasType");
	}

	get maxPhero(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#maxPhero");
	}

	get minPhero(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#minPhero");
	}

	get numberOfRuns(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#numberOfRuns");
	}

	get clusterComputation(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#clusterComputation");
	}

	get startBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	get validity(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#validity");
	}

	async open(): Promise<void> {
		await $("#SetupPermutationMMAS").click();
	}
}

describe("MMAS permutation setup page", () => {
	const page = new SetupPermutationMMAS();

	beforeEach(async () => {
		await page.open();
	});

	it("Should be able to start the computation with default values and receive 2000 generations", async () => {
		// await expect(page.validity).toHaveText("");
		await expect(page.startBtn).toBeClickable();
		await page.startBtn.click();
		const generationCounter = await $("#Generations");
		await generationCounter.waitUntil(
			async function () {
				return (await generationCounter.getHTML(false)) === ":  2000";
			},
			{
				timeout: 30000,
				timeoutMsg: "The generation counter did not end up at 2000"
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
		await page.genCount.setValue(-1);
		await page.fitnessLimit.setValue(-1);
		await page.changeLimit.setValue(-1);
		await page.maxPhero.setValue(-1);
		await page.minPhero.setValue(-1);
		await browser.keys([Key.Tab]);
		await expect(page.genCount).toHaveValue("0");
		await expect(page.fitnessLimit).toHaveValue("0");
		await expect(page.changeLimit).toHaveValue("0");
		await expect(page.maxPhero).toHaveValue("0.00");
		await expect(page.minPhero).toHaveValue("0.00");
	});

	it("Should have two decimals after the point with Alpha, Beta, Evaporation and pheromone values", async () => {
		await page.alpha.setValue(4.349);
		await page.beta.setValue(4.3);
		await page.evaporation.setValue(-4.3);
		await page.maxPhero.setValue(-4.349);
		await page.minPhero.setValue(4);
		await browser.keys([Key.Tab]);
		await expect(page.alpha).toHaveValue("4.35");
		await expect(page.beta).toHaveValue("4.30");
		await expect(page.evaporation).toHaveValue("0.01");
		await expect(page.maxPhero).toHaveValue("0.00");
		await expect(page.minPhero).toHaveValue("4.00");
	});

	describe("Parameters can not have", () => {
		it("Fitness limit as the only end condition", async () => {
			await page.genCount.setValue(0);
			await page.timeLimit.setValue(0);
			await page.changeLimit.setValue(0);
			await page.fitnessLimit.setValue(1);
			await expect(page.validity).toHaveText(
				"Desired fitness cannot be the only end condition as it might not be possible to reach."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
		it("No end condition chosen", async () => {
			await page.fitnessLimit.setValue(0);
			await expect(page.validity).toHaveText("An end condition has to be chosen.");
			await expect(page.startBtn).not.toBeClickable();
		});
		it("Should not be able be able to use the cluster, if its offline", async () => {
			await $("#infoBtn").click();
			await page.genCount.setValue(1);
			await page.clusterComputation.click();
			await expect(page.validity).toHaveText(
				"A connection to the cluster could not be made. Make sure it is online and that the correct IP address is being used."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
	});
});
