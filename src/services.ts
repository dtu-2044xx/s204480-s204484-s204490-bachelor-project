// import {invoke} from "@tauri-apps/api/tauri";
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
