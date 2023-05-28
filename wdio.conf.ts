import {homedir, platform} from "os";
import path, {resolve} from "path";
import {type ChildProcessByStdio, spawn, spawnSync} from "child_process";
import {parse} from "toml";
import {fileURLToPath} from "url";
import {readFileSync} from "fs";
import type internal from "stream";

const onWindows = platform() === "win32";
const fileName = fileURLToPath(import.meta.url);
const projectRoot = path.dirname(fileName);
const srcTauri = resolve(projectRoot, "src-tauri");
const cargoConfig = parse(readFileSync(resolve(srcTauri, "Cargo.toml"), "utf-8"));
const cargoName: string = cargoConfig.package.name;
// create the path to the expected application binary
const releaseApp = resolve(
	projectRoot,
	"target",
	"release",
	onWindows ? `${cargoName}.exe` : cargoName
);

// keep track of the `tauri-driver` child process
let tauriDriver: ChildProcessByStdio<internal.Writable, null, null>;

export const config = {
	autoCompileOpts: {
		autoCompile: true,
		tsNodeOpts: {
			transpileOnly: true,
			project: "./tsconfig.json"
		}
	},
	specs: ["./test/experiments/**/*.ts"],
	maxInstances: 1,
	capabilities: [
		{
			maxInstances: 1,
			"tauri:options": {
				application: releaseApp
			}
		}
	],
	reporters: [
		"spec",
		[
			"junit",
			{
				outputDir: "./junitReports",
				outputFileFormat: function (options: {cid: string; capabilities: string}) {
					return `report-${options.cid}.xml`;
				}
			}
		]
	],
	framework: "mocha",
	mochaOpts: {
		ui: "bdd",
		timeout: 10000000
	},
	port: 4444,

	// ensure the rust project is built since we expect this binary to exist for the webdriver sessions
	onPrepare: () => {
		// ensure the frontend has been built
		console.log("Building frontend");
		const npmCMD = onWindows ? "npm.cmd" : "npm";
		const frontendBuildResult = spawnSync(npmCMD, ["run", "build"], {
			cwd: projectRoot,
			stdio: "pipe",
			encoding: "utf-8"
		});
		console.log(frontendBuildResult.stderr);
		console.log("Front end built");

		// ensure the release app has been built
		console.log("Building backend");
		const cargoBuildResult = spawnSync("cargo", ["build", "--release"], {
			cwd: projectRoot,
			stdio: "pipe",
			encoding: "utf-8"
		});
		console.log(cargoBuildResult.stderr);
		console.log("Entire program is built");
	},

	// ensure we are running `tauri-driver` before the session starts so that we can proxy the webdriver requests
	beforeSession: () => {
		const dir = onWindows ? homedir() + "\\.cargo" : "/usr/local/cargo/";
		tauriDriver = spawn(resolve(dir, "bin", "tauri-driver"), [], {
			stdio: [null, process.stdout, process.stderr]
		});
	},

	// clean up the `tauri-driver` process we spawned at the start of the session
	afterSession: () => tauriDriver.kill()
};
