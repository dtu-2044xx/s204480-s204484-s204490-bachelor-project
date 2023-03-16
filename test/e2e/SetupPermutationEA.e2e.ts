import {beforeEach} from "mocha";
import {Key, ChainablePromiseElement} from "webdriverio";

class SetupPermutationEA {
	get title() {
		return $("#title");
	}
	get genCount() {
		return $("#genCount");
	}
	get timeLimit() {
		return $("#timeLimit");
	}
	get fitnessLimit() {
		return $("#fitnessLimit");
	}
	get changeLimit() {
		return $("#changeLimit");
	}
	get mu() {
		return $("#mu");
	}
	get lambda() {
		return $("#lambda");
	}
	get mutateMethod() {
		return $("#mutateMethod");
	}
	get crossoverMethod() {
		return $("#crossoverMethod");
	}
	get eaType() {
		return $("#eaType");
	}
	get startBtn() {
		return $("#startBtn");
	}
	get validity() {
		return $("#validity");
	}

	async open() {
		await $("#SetupPermutationEA").click();
	}
}

async function changeSelect(
	selectElem: ChainablePromiseElement<WebdriverIO.Element>,
	value: string
) {
	await selectElem.setValue("");
	await browser.keys([Key.Ctrl, "a", Key.Backspace]);
	await selectElem.setValue(value);
	await browser.keys([Key.ArrowDown, Key.Enter]);
}

describe("EA permutation setup page", () => {
	const page = new SetupPermutationEA();

	beforeEach(async () => {
		await page.open();
	});

	it("Should be able to start the computation with default values", async () => {
		// expect(await page.validity.getText()).to.have.string("");
		// expect(await page.startBtn.isClickable()).to.be.true;
		await expect(page.validity).toHaveText("");
		await expect(page.startBtn).toBeClickable();
		await page.startBtn.click();
		await $("#backBtn").click();
	});
	it("Should not accept negative numbers as input", async () => {
		await page.genCount.setValue(-1);
		await page.fitnessLimit.setValue(-1);
		await page.changeLimit.setValue(-1);
		await browser.keys([Key.Tab]);
		// expect(await page.genCount.getValue()).to.be.equal("0");
		// expect(await page.fitnessLimit.getValue()).to.be.equal("0");
		// expect(await page.changeLimit.getValue()).to.be.equal("0");
		await expect(page.genCount).toHaveValue("0");
		await expect(page.fitnessLimit).toHaveValue("0");
		await expect(page.changeLimit).toHaveValue("0");
	});
	it("Should not allow mu and lambda to be 0 or less", async () => {
		await page.mu.setValue(0);
		await page.lambda.setValue(0);
		await browser.keys([Key.Tab]);
		// expect(await page.mu.getValue()).to.be.equal("1");
		// expect(await page.lambda.getValue()).to.be.equal("1");
		await expect(page.mu).toHaveValue("1");
		await expect(page.lambda).toHaveValue("1");
		await page.mu.setValue(-1);
		await page.lambda.setValue(-1);
		await browser.keys([Key.Tab]);
		// expect(await page.mu.getValue()).to.be.equal("1");
		// expect(await page.lambda.getValue()).to.be.equal("1");
		await expect(page.mu).toHaveValue("1");
		await expect(page.lambda).toHaveValue("1");
	});

	describe("Parameters can not have", () => {
		it("Fitness limit as the only end condition", async () => {
			await page.genCount.setValue(0);
			await page.timeLimit.setValue(0);
			await page.changeLimit.setValue(0);
			await page.fitnessLimit.setValue(1);
			//expect(await page.validity.getText()).to.have.string(
			//	"Desired fitness cannot be the only end condition as it might not be possible to reach."
			//);
			//expect(await page.startBtn.isClickable()).to.be.false;
			await expect(page.validity).toHaveText(
				"Desired fitness cannot be the only end condition as it might not be possible to reach."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
		it("No end condition chosen", async () => {
			await page.fitnessLimit.setValue(0);
			// expect(await page.validity.getText()).to.have.string(
			// 	"An end condition has to be chosen."
			// );
			// expect(await page.startBtn.isClickable()).to.be.false;
			await expect(page.validity).toHaveText("An end condition has to be chosen.");
			await expect(page.startBtn).not.toBeClickable();
		});
		it("A population of less than 2 if cross-over is to be used", async () => {
			await page.genCount.setValue(1);
			await page.mu.setValue(1);
			await changeSelect(page.crossoverMethod, "Order crossover");
			// expect(await page.validity.getText()).to.have.string(
			// 	"To use crossover, a population size of at least 2 is required."
			// );
			// expect(await page.startBtn.isClickable()).to.be.false;
			await expect(page.validity).toHaveText(
				"To use crossover, a population size of at least 2 is required."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
		it("Position based cross-over chosen", async () => {
			await page.mu.setValue(2);
			await changeSelect(page.crossoverMethod, "Position based crossover");
			//expect(await page.validity.getText()).to.have.string(
			//	"Position based crossover has not been implemented yet, so please choose another crossover method."
			//);
			//expect(await page.startBtn.isClickable()).to.be.false;
			await expect(page.validity).toHaveText(
				"Position based crossover has not been implemented yet, so please choose another crossover method."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
		it("(mu,lambda) chosen", async () => {
			await page.crossoverMethod.setValue("");
			await browser.keys([Key.Tab, Key.ArrowRight]);
			// expect(await page.validity.getText()).to.have.string(
			// 	"(µ,λ)-EA has not been implemented yet, so please choose (µ+λ)-EA instead."
			// );
			// expect(await page.startBtn.isClickable()).to.be.false;
			await expect(page.validity).toHaveText(
				"(µ,λ)-EA has not been implemented yet, so please choose (µ+λ)-EA instead."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
		it("Mutate and cross-over method both set to None", async () => {
			await page.crossoverMethod.setValue("");
			await browser.keys([Key.Tab, Key.ArrowLeft]);
			await changeSelect(page.crossoverMethod, "None (clone an individual)");
			await changeSelect(page.mutateMethod, "None");
			// expect(await page.validity.getText()).to.have.string(
			// 	"Method for mutation and crossover cannot both be none."
			// );
			// expect(await page.startBtn.isClickable()).to.be.false;
			await expect(page.validity).toHaveText(
				"Method for mutation and crossover cannot both be none."
			);
			await expect(page.startBtn).not.toBeClickable();
		});
	});
});
