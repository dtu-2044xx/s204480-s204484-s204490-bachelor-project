import {Button, Alert} from "@mantine/core";
import {useState} from "react";
import {open} from "@tauri-apps/api/dialog";
import {IconAlertCircle} from "@tabler/icons-react";

interface filePickerProps {
	buttonText: string;
	setFilePath: React.Dispatch<React.SetStateAction<string>>;
	setProblem: React.Dispatch<React.SetStateAction<string | undefined>>;
	defaultFilePath: string;
}

export default function FilePicker({buttonText, setFilePath, setProblem, defaultFilePath}: filePickerProps): JSX.Element {
	const
		// Set values
		[text, setText] = useState<string>(buttonText),
		[AlertObj, setAlertObj] = useState<JSX.Element>(<></>),
		// File picker
		getFilePath = async (): Promise<void> => {
			try {
				const selectedPath = await open({
					multiple: false,
					title: "Open Text File"
				});
				console.log(selectedPath);
				if (selectedPath === null) return;
				const path = selectedPath as string;
				const fileName = path.replace(/^.*[\\/]/, "");
				setFilePath(path);
				setText(determineProblem(fileName, false));
			} catch (err) {
				console.log(err);
			}
		};

	function determineProblem(fileName: string, defaultFile: boolean): string {
		const extension = fileName.replace(/^.*\./, "");
		console.log(extension);
		setAlertObj(<></>);
		switch (extension.toLowerCase()) {
			case "tsp":
				setProblem("tsp");
				return fileName + " (Traveling Salesman Problem)";
			case "nsk":
				setProblem("nsk");
				return fileName + " (Napsack Problem)";
			default:

				if (defaultFile) {
					return "ERROR";
				}

				if (determineProblem(defaultFilePath, true) === "ERROR") {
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
								determineProblem(defaultFilePath, true) +
								" was choosen"
						})
					);
				}
				return buttonText;
		}
	}

	interface alertProps {
		title: string;
		message: string;
	}
	function ErrorMessage({title, message}: alertProps): JSX.Element {
		return (
			<Alert icon={<IconAlertCircle size="1em" />} title={title} color="red">
				{message}
			</Alert>
		);
	}

	return (
		<>
			<Button variant="filled" onClick={getFilePath}>
				{text}
			</Button>
			{AlertObj}
		</>
	);
}
