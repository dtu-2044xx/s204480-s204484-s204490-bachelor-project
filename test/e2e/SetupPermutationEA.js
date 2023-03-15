import {expect} from "chai";
import {beforeEach} from "mocha";
import {Key} from "webdriverio";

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
		const btn = await $("#EAPermSetup");
		await btn.click();
	}
}

async function changeSelect(selectElem, value) {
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
		let validityText = await page.validity.getText();
		expect(validityText).to.have.string("");
		let canStart = await page.startBtn.isClickable();
		expect(canStart).to.be.true;
		page.startBtn.click();
		const backBtn = await $("#backBtn");
		backBtn.click();
	});
	it("Should not accept negative numbers as input", async () => {
		await page.genCount.setValue(-1);
		await page.fitnessLimit.setValue(-1);
		await page.changeLimit.setValue(-1);
		await browser.keys([Key.Tab]);
		expect(await page.genCount.getValue()).to.be.equal("0");
		expect(await page.fitnessLimit.getValue()).to.be.equal("0");
		expect(await page.changeLimit.getValue()).to.be.equal("0");
	});
	it("Should not allow mu and lambda to be 0 or less", async () => {
		await page.mu.setValue(0);
		await page.lambda.setValue(0);
		await browser.keys([Key.Tab]);
		expect(await page.mu.getValue()).to.be.equal("1");
		expect(await page.lambda.getValue()).to.be.equal("1");
		await page.mu.setValue(-1);
		await page.lambda.setValue(-1);
		await browser.keys([Key.Tab]);
		expect(await page.mu.getValue()).to.be.equal("1");
		expect(await page.lambda.getValue()).to.be.equal("1");
	});

	describe("Parameters can not have", () => {
		it("Fitness limit as the only end condition", async () => {
			await page.genCount.setValue(0);
			await page.timeLimit.setValue(0);
			await page.changeLimit.setValue(0);
			await page.fitnessLimit.setValue(1);
			const validityText = await page.validity.getText();
			expect(validityText).to.have.string(
				"Desired fitness cannot be the only end condition as it might not be possible to reach."
			);
			const canStart = await page.startBtn.isClickable();
			expect(canStart).to.be.false;
		});
		it("No end condition chosen", async () => {
			await page.fitnessLimit.setValue(0);
			const validityText = await page.validity.getText();
			expect(validityText).to.have.string("An end condition has to be chosen.");
			const canStart = await page.startBtn.isClickable();
			expect(canStart).to.be.false;
		});
		it("A population of less than 2 if cross-over is to be used", async () => {
			await page.genCount.setValue(1);
			await page.mu.setValue(1);
			await changeSelect(page.crossoverMethod, "Order crossover");
			const validityText = await page.validity.getText();
			expect(validityText).to.have.string(
				"To use crossover, a population size of at least 2 is required."
			);
			const canStart = await page.startBtn.isClickable();
			expect(canStart).to.be.false;
		});
		it("Position based cross-over chosen", async () => {
			await page.mu.setValue(2);
			await changeSelect(page.crossoverMethod, "Position based crossover");
			const validityText = await page.validity.getText();
			expect(validityText).to.have.string(
				"Position based crossover has not been implemented yet, so please choose another crossover method."
			);
			const canStart = await page.startBtn.isClickable();
			expect(canStart).to.be.false;
		});
		it("(mu,lambda) chosen", async () => {
			await page.crossoverMethod.setValue("");
			await browser.keys([Key.Tab, Key.ArrowRight]);
			const validityText = await page.validity.getText();
			expect(validityText).to.have.string(
				"(µ,λ)-EA has not been implemented yet, so please choose (µ+λ)-EA instead."
			);
			const canStart = await page.startBtn.isClickable();
			expect(canStart).to.be.false;
		});
		it("Mutate and cross-over method both set to None", async () => {
			await page.crossoverMethod.setValue("");
			await browser.keys([Key.Tab, Key.ArrowLeft]);
			await changeSelect(page.crossoverMethod, "None (clone an individual)");
			await changeSelect(page.mutateMethod, "None");
			const validityText = await page.validity.getText();
			expect(validityText).to.have.string(
				"Method for mutation and crossover cannot both be none."
			);
			const canStart = await page.startBtn.isClickable();
			expect(canStart).to.be.false;
		});
	});
});
