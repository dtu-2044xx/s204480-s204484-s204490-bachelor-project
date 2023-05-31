/** File written by Gustav (s204490) */
import axios from "axios";

/** Stops the current bitstring computation in the backend */
export function stopBit(): void {
	/* invoke("stop_bit") */
	axios
		.post<Node[]>("http://127.0.0.1:8000/stop_bit")
		.then(() => {})
		.catch(() => {});
}

/** Stops the current permutation computation in the backend */
export function stopPerm(): void {
	/* invoke("stop_perm") */
	axios
		.post<Node[]>("http://127.0.0.1:8000/stop_perm")
		.then(() => {})
		.catch(() => {});
}

/**
 * Sends a setup object to Venom-Grid
 * @param setValidityLabel The validity labels state setter
 * @param setup The setup object as a JSON string
 * @param ip The IP of the Central node
 */
export function sendSetupToGrid(setValidityLabel: any, setup: string, ip: string): void {
	setValidityLabel("Checking connection to Venom-Grid");
	const ws = new WebSocket(ip);

	ws.onerror = () => {
		setValidityLabel(
			"Make sure the grid is online, that the correct IP address is being used and that it has workers connected"
		);
	};

	ws.onopen = () => {
		ws.send('"CheckStatus"');
	};

	/* When Central response with the files, their data structure is checked in order to save the files in the correct array */
	ws.onmessage = function (event) {
		try {
			const status: boolean = JSON.parse(event.data);
			if (status) {
				ws.send(setup);
				ws.close();
				setValidityLabel(
					"Parameters was sent to grid. The results will be shown in the Results page when its done"
				);
			} else {
				setValidityLabel(
					"Make sure the grid is online, that the correct IP address is being used and that it has workers connected"
				);
			}
		} catch (e) {
			console.log(
				"Caught an error, most likely from receiving a message from the central node that is not meant for this client.\nError was: ",
				e
			);
		}
	};
}
