import {expect, describe, test} from "vitest";
import {verticalPos, horizontalPos} from "../../src/components/Hypercube";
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

describe("horizontalPos function", () => {
	test("Should calculate even length bitstring's horizontal coordinate correctly", () => {
		expect(horizontalPos([0, 0, 0, 0])).to.eql(0, "The coordinate is incorrect");
		expect(horizontalPos([1, 0, 0, 0])).to.eql(2, "The coordinate is incorrect");
		expect(horizontalPos([0, 1, 0, 0])).to.eql(1, "The coordinate is incorrect");
		expect(horizontalPos([1, 1, 0, 0])).to.eql(3, "The coordinate is incorrect");
		expect(horizontalPos([0, 0, 1, 0])).to.eql(-1, "The coordinate is incorrect");
		expect(horizontalPos([0, 0, 0, 1])).to.eql(-2, "The coordinate is incorrect");
		expect(horizontalPos([0, 0, 1, 1])).to.eql(-3, "The coordinate is incorrect");
	});
	test("Should calculate odd length bitstring's horizontal coordinate correctly", () => {
		expect(horizontalPos([0, 0, 0, 0, 0])).to.eql(0, "The coordinate is incorrect");
		expect(horizontalPos([1, 0, 0, 0, 0])).to.eql(2, "The coordinate is incorrect");
		expect(horizontalPos([0, 1, 0, 0, 0])).to.eql(1, "The coordinate is incorrect");
		expect(horizontalPos([1, 1, 1, 0, 0])).to.eql(3, "The coordinate is incorrect");
		expect(horizontalPos([0, 0, 1, 1, 0])).to.eql(-1, "The coordinate is incorrect");
		expect(horizontalPos([0, 0, 1, 0, 1])).to.eql(-2, "The coordinate is incorrect");
		expect(horizontalPos([0, 0, 1, 1, 1])).to.eql(-3, "The coordinate is incorrect");
	});
});

describe("verticalPos function", () => {
	test("Should calculate bitstring's vertical coordinate correctly", () => {
		expect(verticalPos([0, 0, 0, 0])).to.eql(0, "The coordinate is incorrect");
		expect(verticalPos([1, 0, 0, 0])).to.eql(1, "The coordinate is incorrect");
		expect(verticalPos([1, 1, 0, 0])).to.eql(2, "The coordinate is incorrect");
		expect(verticalPos([1, 1, 1, 0])).to.eql(3, "The coordinate is incorrect");
		expect(verticalPos([1, 1, 1, 1])).to.eql(4, "The coordinate is incorrect");
	});
});
