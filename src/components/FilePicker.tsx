/** File written by Mathias (s204480) */
import {Button, Alert} from "@mantine/core";
import {useState} from "react";
import {open} from "@tauri-apps/api/dialog";
import {IconAlertCircle} from "@tabler/icons-react";
import {BaseDirectory, exists, readTextFile} from "@tauri-apps/api/fs";
import {type TSPFileData} from "../pages/computation/TSP";
import {type KSFileData} from "../pages/computation/KS";
import {type BenchFileData} from "../pages/computation/Benchmark";

interface FilePickerProps {
	buttonText?: string;
	setFilePath?: (val: string) => void;
	setProblem?: (val: string) => void;
	defaultFilePath?: string;
	SetRessourceFileSelect?: (val: null) => void;
	setJSON?: (val: TSPFileData | KSFileData | BenchFileData) => void;
	setFileIsPreComputed?: (val: boolean) => void;
}

interface alertProps {
	title: string;
	message: string;
}

export default function FilePicker({
	buttonText = "Choose File",
	setFilePath = () => {},
	setProblem = () => {},
	defaultFilePath = "",
	SetRessourceFileSelect = () => {},
	setJSON = () => {},
	setFileIsPreComputed = () => {}
}: FilePickerProps): JSX.Element {
	const [text, setText] = useState<string>(buttonText);
	const [AlertObj, setAlertObj] = useState<JSX.Element>(<></>);
	/**	Opens a file selector dialog and saves the path of the file chosen */
	async function getFilePath(): Promise<void> {
		try {
			const selectedPath = await open({
				multiple: false,
				title: "Open Text File"
			});
			console.log(selectedPath);
			if (selectedPath === null) return;
			SetRessourceFileSelect(null);

			const filePickerAlert: HTMLElement | null = document.querySelector("#filePickerAlert");
			filePickerAlert?.setAttribute("hidden", "false");

			const path = selectedPath as string;
			const fileName = path.replace(/^.*[\\/]/, "");
			setFilePath(path);
			setText(determineType(fileName, path, false));
		} catch (err) {
			console.log(err);
		}
	}

	/** Parse the chosen JSON file into an object */
	function parseJSON(path: string): void {
		(async () => {
			const fileExists = await exists(path, {dir: BaseDirectory.LocalData});
			if (!fileExists) return;
			const parsedJSON: TSPFileData | KSFileData | BenchFileData = JSON.parse(
				await readTextFile(path, {dir: BaseDirectory.LocalData})
			);
			setJSON(parsedJSON);
			setProblem(parsedJSON.problemType);
			setFileIsPreComputed(true);
		})().catch((error) => {
			console.log(error);
		});
	}

	/** Looks at the file extension and determines which type of file was chosen, e.g. a tsp or a precomputed data file */
	function determineType(fileName: string, path: string, defaultFile: boolean): string {
		const extension = fileName.replace(/^.*\./, "");
		console.log(extension);
		setAlertObj(<></>);
		setFileIsPreComputed(false);
		switch (extension.toLowerCase()) {
			case "tsp":
				setProblem("tsp");
				return fileName + " (Traveling Salesman Problem)";
			case "ks":
				setProblem("ks");
				return fileName + " (Knapsack Problem)";
			case "json":
				parseJSON(path);
				return fileName + " (Pre-computed problem)";
			default:
				if (defaultFile) {
					return "ERROR";
				}

				if (determineType(defaultFilePath, path, true) === "ERROR") {
					setAlertObj(
						ErrorMessage({
							title: "ERROR",
							message:
								"The default file " +
								defaultFilePath.replace(/^.*[\\/]/, "") +
								" was not regonized as a problem type"
						})
					);
				} else {
					setFilePath(defaultFilePath);
					setAlertObj(
						ErrorMessage({
							title: "Selected File NOT regonized as a problem type",
							message:
								"The default file: " +
								determineType(defaultFilePath, path, true) +
								" was choosen"
						})
					);
				}
				return buttonText;
		}
	}

	/** Creates an error message dialog box */
	function ErrorMessage({title, message}: alertProps): JSX.Element {
		return (
			<Alert
				id="filePickerAlert"
				icon={<IconAlertCircle size="1em" />}
				title={title}
				color="red"
			>
				{message}
			</Alert>
		);
	}

	return (
		<>
			<Button variant="filled" onClick={getFilePath}>
				<div id="filePickerText">{text}</div>
			</Button>
			{AlertObj}
		</>
	);
}
