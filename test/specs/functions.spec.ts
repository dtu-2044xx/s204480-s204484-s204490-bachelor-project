import {strToBits} from "../../src/functions";

describe("strToBits function", () => {
	it("Should convert a binary number, in a string type, into an array of numbers", () => {
		expect(strToBits("10001101", 8)).toEqual([1, 0, 0, 0, 1, 1, 0, 1]);
	});
});
