import {beforeEach} from "mocha";
import {Key} from "webdriverio";

class SetupBenchmarkSA {
	get title() {
		return $("#title");
	}
	get temp() {
		return $("#temp");
	}
	get cooling() {
		return $("#cooling");
	}
	get bitStrSize() {
		return $("#bitStrSize");
	}
	get fitnessFunc() {
		return $("#fitnessFunc");
	}
	get mutateMethod() {
		return $("#mutateMethod");
	}
	get mutateProb() {
		return $("#mutateProb");
	}
	get startBtn() {
		return $("#startBtn");
	}

	async open() {
		await $("#SetupBenchmarkSA").click();
	}
}

describe("SA benchmark setup page", () => {
	const page = new SetupBenchmarkSA();

	beforeEach(async () => {
		await page.open();
	});

	it("Should be able to start the computation with default values", async () => {
		// expect(await page.startBtn.isClickable()).to.be.true;
		await expect(page.startBtn).toBeClickable();
		await page.startBtn.click();
		await $("#backBtn").click();
	});
	it("Should not allow temperatue and bitstring size to be 0 or less", async () => {
		await page.temp.setValue(0);
		await page.bitStrSize.setValue(0);
		await browser.keys([Key.Tab]);
		// expect(await page.temp.getValue()).to.be.equal("1");
		// expect(await page.bitStrSize.getValue()).to.be.equal("1");
		await expect(page.temp).toHaveValue("1");
		await expect(page.bitStrSize).toHaveValue("1");
		await page.temp.setValue(-1);
		await page.bitStrSize.setValue(-1);
		await browser.keys([Key.Tab]);
		// expect(await page.temp.getValue()).to.be.equal("1");
		// expect(await page.bitStrSize.getValue()).to.be.equal("1");
		await expect(page.temp).toHaveValue("1");
		await expect(page.bitStrSize).toHaveValue("1");
	});
	it("Should not allow mutation probability to be negative", async () => {
		await page.mutateProb.setValue(-1);
		await browser.keys([Key.Tab]);
		// expect(await page.mutateProb.getValue()).to.be.equal("0");
		await expect(page.mutateProb).toHaveValue("0");
	});
});
