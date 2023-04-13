import {expect, describe, test} from "vitest";
import {strToBits, calcHyperY, calcHyperX} from "../../src/functions";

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

describe("calcHyperY function", () => {
	test("Should calculate even length bitstring y-coordinates correctly", () => {
		expect(calcHyperY([0, 0, 0, 0])).to.eql(0, "The coordinate is incorrect");
		expect(calcHyperY([1, 0, 0, 0])).to.eql(1, "The coordinate is incorrect");
		expect(calcHyperY([0, 1, 0, 0])).to.eql(2, "The coordinate is incorrect");
		expect(calcHyperY([1, 1, 0, 0])).to.eql(3, "The coordinate is incorrect");
		expect(calcHyperY([0, 0, 1, 0])).to.eql(-1, "The coordinate is incorrect");
		expect(calcHyperY([0, 0, 0, 1])).to.eql(-2, "The coordinate is incorrect");
		expect(calcHyperY([0, 0, 1, 1])).to.eql(-3, "The coordinate is incorrect");
	});
	test("Should calculate odd length bitstring y-coordinates correctly", () => {
		expect(calcHyperY([0, 0, 0, 0, 0])).to.eql(0, "The coordinate is incorrect");
		expect(calcHyperY([1, 0, 0, 0, 0])).to.eql(1, "The coordinate is incorrect");
		expect(calcHyperY([0, 1, 0, 0, 0])).to.eql(2, "The coordinate is incorrect");
		expect(calcHyperY([1, 1, 1, 0, 0])).to.eql(3, "The coordinate is incorrect");
		expect(calcHyperY([0, 0, 1, 1, 0])).to.eql(-1, "The coordinate is incorrect");
		expect(calcHyperY([0, 0, 1, 0, 1])).to.eql(-2, "The coordinate is incorrect");
		expect(calcHyperY([0, 0, 1, 1, 1])).to.eql(-3, "The coordinate is incorrect");
	});
});

describe("calcHyperX function", () => {
	test("Should calculate bitstring x-coordinates correctly", () => {
		expect(calcHyperX([0, 0, 0, 0])).to.eql(0, "The coordinate is incorrect");
		expect(calcHyperX([1, 0, 0, 0])).to.eql(1, "The coordinate is incorrect");
		expect(calcHyperX([1, 1, 0, 0])).to.eql(2, "The coordinate is incorrect");
		expect(calcHyperX([1, 1, 1, 0])).to.eql(3, "The coordinate is incorrect");
		expect(calcHyperX([1, 1, 1, 1])).to.eql(4, "The coordinate is incorrect");
	});
});
