import {beforeEach} from "mocha";
import {Key, type ChainablePromiseElement} from "webdriverio";

class SetupPermutationEA {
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

	get eaType(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#eaType");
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
		await $("#SetupPermutationEA").click();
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

describe("EA permutation setup page", () => {
	const page = new SetupPermutationEA();

	beforeEach(async () => {
		await page.open();
	});

	it("Should be able to start the computation with default values and receive 2000 generations", async () => {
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
	it("Should be able to start multiple runs", async () => {
		await page.numberOfRuns.setValue(3);
		await page.startBtn.click();
		await $("#backBtn").click();
	});
	it("Should not accept negative numbers as input", async () => {
		await page.genCount.setValue(-1);
		await page.fitnessLimit.setValue(-1);
		await page.changeLimit.setValue(-1);
		await browser.keys([Key.Tab]);
		await expect(page.genCount).toHaveValue("0");
		await expect(page.fitnessLimit).toHaveValue("0");
		await expect(page.changeLimit).toHaveValue("0");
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
		it("A population of less than 2 if cross-over is to be used", async () => {
			await page.genCount.setValue(1);
			await page.mu.setValue(1);
			await changeSelect(page.crossoverMethod, "Order crossover");
			await expect(page.validity).toHaveText(
				"To use crossover, a population size of at least 2 is required."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
		it("Position based cross-over chosen", async () => {
			await page.mu.setValue(2);
			await changeSelect(page.crossoverMethod, "Position based crossover");
			await expect(page.validity).toHaveText(
				"Position based crossover has not been implemented yet, so please choose another crossover method."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
		it("(mu,lambda) with an offspring size smaller than the population", async () => {
			await changeSelect(page.crossoverMethod, "None");
			await changeSelect(page.eaType, "(µ,");
			await expect(page.validity).toHaveText(
				"The amount of offspring cannot be smaller than the population for (µ, λ) EA."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
		it("Mutate and cross-over method both set to None", async () => {
			await page.lambda.setValue(2);
			await changeSelect(page.crossoverMethod, "None (clone an individual)");
			await changeSelect(page.mutateMethod, "None");
			await expect(page.validity).toHaveText(
				"Method for mutation and crossover cannot both be none."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
		it("Should not be able be able to use the cluster, if its offline", async () => {
			await changeSelect(page.mutateMethod, "Jump");
			await page.clusterComputation.click();
			await expect(page.validity).toHaveText(
				"A connection to the cluster could not be made. Make sure it is online and that the correct IP address is being used."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
	});
});
