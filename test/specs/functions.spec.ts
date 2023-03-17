import {expect, describe, test} from "vitest";
import {strToBits} from "../../src/functions";

describe("strToBits function", () => {
	test("Should convert a binary number, in a string type, into an array of numbers", () => {
		expect(strToBits("10001101", 8)).to.eql(
			[1, 0, 0, 0, 1, 1, 0, 1],
			"The string was not converted correctly"
		);
	});
	test("Should add zero to the beginning if the given bitstring is shorter than the desired length", () => {
		expect(strToBits("10001101", 9)).to.eql(
			[0, 1, 0, 0, 0, 1, 1, 0, 1],
			"The string was not converted correctly"
		);
	});
});
