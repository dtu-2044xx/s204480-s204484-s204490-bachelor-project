import {expect} from "chai";
import {beforeEach} from "mocha";
import {Key} from "webdriverio";

async function changeSelect(selectElem, value) {
	await selectElem.setValue("");
	await browser.keys([Key.Ctrl, "a", Key.Backspace]);
	await selectElem.setValue(value);
	await browser.keys([Key.ArrowDown, Key.Enter]);
}

describe("EA Setup page", () => {
	let title;
	let fileBtn;
	let genCount;
	let timeLimit;
	let fitnessLimit;
	let changeLimit;
	let mu;
	let lambda;
	let mutateMethod;
	let crossoverMethod;
	let eaType;
	let startBtn;
	let validity;

	beforeEach(async () => {
		title = await $("#title");
		fileBtn = await $("#fileBtn");
		genCount = await $("#genCount");
		timeLimit = await $("#timeLimit");
		fitnessLimit = await $("#fitnessLimit");
		changeLimit = await $("#changeLimit");
		mu = await $("#mu");
		lambda = await $("#lambda");
		mutateMethod = await $("#mutateMethod");
		crossoverMethod = await $("#crossoverMethod");
		eaType = await $("#eaType");
		startBtn = await $("#startBtn");
		validity = await $("#validity");
	});

	it("Should be able to start the computation with default values", async () => {
		let canStart = await startBtn.isClickable();
		expect(canStart).to.be.true;
		startBtn.click();
		const backBtn = await $("button=Back to setup");
		backBtn.click();
	});

	it("Should not be able to start the computation with invalid parameters", async () => {
		let validityText = await validity.getText();
		expect(validityText).to.have.string("");
		let canStart = await startBtn.isClickable();
		expect(canStart).to.be.true;

		await genCount.setValue(0);
		await timeLimit.setValue(0);
		await changeLimit.setValue(0);
		await fitnessLimit.setValue(1);
		validityText = await validity.getText();
		expect(validityText).to.have.string(
			"Desired fitness cannot be the only end condition as it might not be possible to reach."
		);
		canStart = await startBtn.isClickable();
		expect(canStart).to.be.false;

		await fitnessLimit.setValue(0);
		validityText = await validity.getText();
		expect(validityText).to.have.string("An end condition has to be chosen.");
		canStart = await startBtn.isClickable();
		expect(canStart).to.be.false;

		await genCount.setValue(1);
		await mu.setValue(1);
		await changeSelect(crossoverMethod, "Order crossover");
		validityText = await validity.getText();
		expect(validityText).to.have.string(
			"To use crossover, a population size of at least 2 is required."
		);
		canStart = await startBtn.isClickable();
		expect(canStart).to.be.false;

		await mu.setValue(2);
		await changeSelect(crossoverMethod, "Position based crossover");
		validityText = await validity.getText();
		expect(validityText).to.have.string(
			"Position based crossover has not been implemented yet, so please choose another crossover method."
		);
		canStart = await startBtn.isClickable();
		expect(canStart).to.be.false;

		await crossoverMethod.setValue("");
		await browser.keys([Key.Tab, Key.ArrowRight]);
		validityText = await validity.getText();
		expect(validityText).to.have.string(
			"(µ,λ)-EA has not been implemented yet, so please choose (µ+λ)-EA instead."
		);
		canStart = await startBtn.isClickable();
		expect(canStart).to.be.false;

		await crossoverMethod.setValue("");
		await browser.keys([Key.Tab, Key.ArrowLeft]);
		await changeSelect(crossoverMethod, "None (clone an individual)");
		await changeSelect(mutateMethod, "None");
		validityText = await validity.getText();
		expect(validityText).to.have.string(
			"Method for mutation and crossover cannot both be none."
		);
		canStart = await startBtn.isClickable();
		expect(canStart).to.be.false;
	});
});
