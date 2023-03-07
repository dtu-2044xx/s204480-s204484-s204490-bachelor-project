import {assert} from "chai";

describe("Benchmark Setup page", () => {
	it("Should have a title an a working number input", async () => {
		const header = await $("#title");
		const text = await header.getText();
		await expect(header).toHaveText("Benchmark Setup");
		assert.equal(text, "Benchmark Setup");
		const muBox = await $("#muBox");
		muBox.addValue(5);
		await expect(muBox).toHaveValue("5");
		const val = await muBox.getValue();
		assert.equal(val, "5");
	});
});
