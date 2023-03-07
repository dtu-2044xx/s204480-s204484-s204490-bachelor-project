import {homedir, platform} from "os";
import path, {resolve} from "path";
import {spawn, spawnSync} from "child_process";
import {parse} from "toml";
import {fileURLToPath} from "url";
import {readFileSync, renameSync, rmdirSync} from "fs";

const onWindows = platform() === "win32";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.dirname(__filename);
const frontendBuild = resolve(projectRoot, "build");
const srcTauri = resolve(projectRoot, "src-tauri");

const cargoConfig = parse(readFileSync(resolve(srcTauri, "Cargo.toml"), "utf-8"));
const cargoName = cargoConfig.package.name;
// create the path to the expected application binary
const releaseApp = resolve(
	srcTauri,
	"target",
	"release",
	onWindows ? `${cargoName}.exe` : cargoName
);

// keep track of the `tauri-driver` child process
let tauriDriver;

export const config = {
	specs: ["./test/specs/**/*.js"],
	maxInstances: 1,
	capabilities: [
		{
			maxInstances: 1,
			"tauri:options": {
				application: releaseApp
			}
		}
	],
	reporters: ["spec"],
	framework: "mocha",
	mochaOpts: {
		ui: "bdd",
		timeout: 60000
	},
	port: 4444,

	// ensure the rust project is built since we expect this binary to exist for the webdriver sessions
	onPrepare: () => {
		// ensure the frontend has been built
		console.log("INFO: building frontend");
		const yarnCMD = "npm.cmd";
		const frontend_build_result = spawnSync(yarnCMD, ["run", "build"], {
			cwd: projectRoot,
			stdio: "pipe",
			encoding: "utf-8"
		});
		console.log(frontend_build_result.stderr);
		if (frontend_build_result.error !== undefined) {
			console.log(frontend_build_result.error);
			rmdirSync(frontendBuild, {recursive: true});
			renameSync(tmpDir, frontendBuild);
			process.exit(frontend_build_result.errno);
		}

		// ensure the release app has been built
		console.log("INFO: building program (rust)");
		const cargo_build_result = spawnSync("cargo", ["build", "--release"], {
			cwd: srcTauri,
			stdio: "pipe",
			encoding: "utf-8"
		});
		console.log(cargo_build_result.stderr);
		if (cargo_build_result.error?.errno !== undefined) {
			console.log(cargo_build_result.error);
			process.exit(cargo_build_result.error.errno);
		}
		console.log("INFO: program built");
	},

	// ensure we are running `tauri-driver` before the session starts so that we can proxy the webdriver requests
	beforeSession: () =>
		(tauriDriver = spawn(resolve(homedir(), ".cargo", "bin", "tauri-driver"), [], {
			stdio: [null, process.stdout, process.stderr]
		})),

	// clean up the `tauri-driver` process we spawned at the start of the session
	afterSession: () => tauriDriver.kill()
};
