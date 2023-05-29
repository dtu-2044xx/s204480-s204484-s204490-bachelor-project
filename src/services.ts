/** File written by Gustav (s204490) */
import {invoke} from "@tauri-apps/api/tauri";

/** Stops the current bitstring computation in the backend */
export function stopBit(): void {
	invoke("stop_bit")
		.then(() => {})
		.catch(() => {});
}

/** Stops the current permutation computation in the backend */
export function stopPerm(): void {
	invoke("stop_perm")
		.then(() => {})
		.catch(() => {});
}
