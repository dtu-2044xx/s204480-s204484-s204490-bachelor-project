import {WebviewWindow} from "@tauri-apps/api/window";

export function newWindow(PagePath: string): void {
	createWindow(PagePath)
		.then(() => {
			console.log("new window created");
		})
		.catch((err) => {
			console.log(err);
		});
}

async function createWindow(PagePath: string): Promise<void> {
	const webview = new WebviewWindow("theUniqueLabel", {
		url: PagePath
	});

	await webview.once("tauri://created", function () {
		// webview window successfully created
	});

	await webview.once("tauri://error", function (e) {
		console.log(e);
		// an error occurred during webview window creation
	});
}
