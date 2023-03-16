import {expect} from "chai";
import {beforeEach} from "mocha";
import {Key} from "webdriverio";

class SetupBenchmarkEA {
	get title() {
		return $("#title");
	}
	get mu() {
		return $("#mu");
	}
	get lambda() {
		return $("#lambda");
	}
	get bitStrSize() {
		return $("#bitStrSize");
	}
	get mutateMethod() {
		return $("#mutateMethod");
	}
	get fitnessFunc() {
		return $("#fitnessFunc");
	}
	get startBtn() {
		return $("#startBtn");
	}

	async open() {
		await $("#SetupBenchmarkEA").click();
	}
}

async function changeSelect(selectElem, value) {
	await selectElem.setValue("");
	await browser.keys([Key.Ctrl, "a", Key.Backspace]);
	await selectElem.setValue(value);
	await browser.keys([Key.ArrowDown, Key.Enter]);
}

describe("EA benchmark setup page", () => {
	const page = new SetupBenchmarkEA();

	beforeEach(async () => {
		await page.open();
	});

	it("Should be able to start the computation with default values", async () => {
		expect(await page.startBtn.isClickable()).to.be.true;
		await page.startBtn.click();
		await $("#backBtn").click();
	});
	it("Should not allow mu, lambda and bitstring size to be 0 or less", async () => {
		await page.mu.setValue(0);
		await page.lambda.setValue(0);
		await page.bitStrSize.setValue(0);
		await browser.keys([Key.Tab]);
		expect(await page.mu.getValue()).to.be.equal("1");
		expect(await page.lambda.getValue()).to.be.equal("1");
		expect(await page.bitStrSize.getValue()).to.be.equal("1");
		await page.mu.setValue(-1);
		await page.lambda.setValue(-1);
		await page.bitStrSize.setValue(-1);
		await browser.keys([Key.Tab]);
		expect(await page.mu.getValue()).to.be.equal("1");
		expect(await page.lambda.getValue()).to.be.equal("1");
		expect(await page.bitStrSize.getValue()).to.be.equal("1");
	});
});
