import {writeFile} from "fs";
import {beforeEach} from "mocha";
import {Key, type ChainablePromiseElement} from "webdriverio";

class SetupPermutationMMAS {
	get title(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#title");
	}

	get generations(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#genCount");
	}

	get ants(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#ants");
	}

	get alpha(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#alpha");
	}

	get beta(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#beta");
	}

	get evaporation(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#evaporation");
	}

	get mmasType(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#mmasType");
	}

	get numberOfRuns(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#numberOfRuns");
	}

	get startBtn(): ChainablePromiseElement<WebdriverIO.Element> {
		return $("#startBtn");
	}

	async open(): Promise<void> {
		await $("#SetupPermutationMMAS").click();
	}
}

async function changeSelect(
	selectElem: ChainablePromiseElement<WebdriverIO.Element>,
	value: string
): Promise<void> {
	await selectElem.setValue("a");
	await browser.keys([Key.Ctrl, "a", Key.Backspace]);
	await selectElem.setValue(value);
	await browser.keys([Key.ArrowDown, Key.Enter]);
}

interface IResult {
	ants: number;
	alpha: number;
	beta: number;
	evaporation: number;
	mmasType: string;
	average?: string;
}

describe("MMAS permutation experiment", () => {
	const page = new SetupPermutationMMAS();
	let resultObj: IResult;

	const resultArr: IResult[] = [];

	beforeEach(async () => {
		await page.open();
	});

	it("MMAS permutation tuning", async () => {
		for (let j = 0; j < 2; j++) {
			let a = 10;
			let b = 8.5;
			let c = 0;

			for (let i = 0; i < 25; i++) {
				await page.numberOfRuns.setValue(5);
				await page.generations.setValue(3000);
				await page.ants.setValue(30);
				await changeSelect(page.mmasType, "MMAS*");

				if (j === 0) {
					await page.ants.setValue(a);
					resultObj = {
						ants: a,
						alpha: 0.8,
						beta: 9.6,
						evaporation: 0.088,
						mmasType: "MMAS*"
					};
					a += 2;
				}
				if (j === 1) {
					await page.beta.setValue(b);
					resultObj = {
						ants: 30,
						alpha: 0.8,
						beta: b,
						evaporation: 0.088,
						mmasType: "MMAS*"
					};
					b += 0.1;
				}
				if (j === 2) {
					await page.evaporation.setValue(c);
					resultObj = {
						ants: 30,
						alpha: 0.8,
						beta: 9.6,
						evaporation: c,
						mmasType: "MMAS*"
					};
					c += 0.008;
				}

				await page.startBtn.click();
				const checkmark = await $("#checkmark");
				await checkmark.waitUntil(
					async function () {
						return await checkmark.isDisplayed();
					},
					{
						timeout: 10000000
					}
				);

				const average = await $("#averageNum").getText();
				resultArr.push({...resultObj, average});

				await $("#backBtn").click();
			}
		}
		writeFile(
			"./experiment_results/MMAS-perm-tuning.txt",
			JSON.stringify(resultArr),
			function (err) {
				if (err) {
					console.error("Could not write to experiment results file");
				}
			}
		);
	});
});
