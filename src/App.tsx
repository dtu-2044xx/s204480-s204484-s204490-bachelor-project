/** File written primarily by Mathias (s204480)
 * Addtional routes written by everyone
 */
import {type ColorScheme, ColorSchemeProvider, MantineProvider} from "@mantine/core";
import {useHotkeys, useLocalStorage} from "@mantine/hooks";
import {MemoryRouter, Routes, Route} from "react-router-dom";
import "./App.css";
import AppShellMain from "./components/AppShell";
import ComputationBenchmark from "./pages/computation/Benchmark";
import ComputationTSP from "./pages/computation/TSP";
import SetupBenchmarkEA from "./pages/setup/bencmark/EA";
import SetupBenchmarkSA from "./pages/setup/bencmark/SA";
import SetupBencmarkMMAS from "./pages/setup/bencmark/MMAS";
import SetupPermutationMMAS from "./pages/setup/permutation/MMAS";
import SetupPermutationEA from "./pages/setup/permutation/EA";
import SetupPermutationSA from "./pages/setup/permutation/SA";
import SettingsPage from "./pages/SettingsPage";
import Start from "./pages/Start";
import {DefaultMantineComponentProps} from "./DefaultMantineComponentProps";
import type {SettingsParam} from "./pages/SettingsPage";
import MultipleComputation from "./pages/computation/MultipleComputation";
import SetupBitstringEA from "./pages/setup/bitstring/EA";
import SetupBitstringSA from "./pages/setup/bitstring/SA";
import ComputationKnapsack from "./pages/computation/KS";
import ClusterResults from "./pages/ClusterResults";

export default function App(): JSX.Element {
	const defaultSettings: SettingsParam = {color: "blue", centralIp: "127.0.0.1:5556"};
	const [colorScheme, setColorScheme] = useLocalStorage<ColorScheme>({
		key: "mantine-color-scheme",
		defaultValue: "light"
	});
	/** Contains the user's settings values, which are persistent */
	const [settings, setSettings] = useLocalStorage<SettingsParam>({
		key: "Settings",
		defaultValue: defaultSettings
	});
	const toggleColorScheme = (value?: ColorScheme): void => {
		setColorScheme(value ?? (colorScheme === "dark" ? "light" : "dark"));
	};

	useHotkeys([
		[
			"mod+J",
			() => {
				toggleColorScheme();
			}
		]
	]);

	/** Contains the routes our program has. The app shell allows the user to travel between them. */
	return (
		<div className="App">
			<ColorSchemeProvider colorScheme={colorScheme} toggleColorScheme={toggleColorScheme}>
				<MantineProvider
					withGlobalStyles
					withNormalizeCSS
					theme={{
						colorScheme,
						primaryColor: settings.color,
						components: DefaultMantineComponentProps
					}}
				>
					<MemoryRouter>
						<Routes>
							<Route element={<AppShellMain />}>
								<Route path="/" element={<Start />} />
								<Route
									path="/Settings"
									element={
										<SettingsPage
											setSettings={setSettings}
											settingsParam={settings}
										/>
									}
								/>
								<Route
									path="/SetupPermutationMMAS"
									element={
										<SetupPermutationMMAS
											setSettings={setSettings}
											settingsParam={settings}
										/>
									}
								/>
								<Route
									path="/SetupPermutationEA"
									element={
										<SetupPermutationEA
											setSettings={setSettings}
											settingsParam={settings}
										/>
									}
								/>
								<Route
									path="/SetupPermutationSA"
									element={
										<SetupPermutationSA
											setSettings={setSettings}
											settingsParam={settings}
										/>
									}
								/>
								<Route
									path="/SetupBitstringEA"
									element={
										<SetupBitstringEA
											setSettings={setSettings}
											settingsParam={settings}
										/>
									}
								/>
								<Route
									path="/SetupBitstringSA"
									element={
										<SetupBitstringSA
											setSettings={setSettings}
											settingsParam={settings}
										/>
									}
								/>
								<Route
									path="/SetupBenchmarkMMAS"
									element={
										<SetupBencmarkMMAS
											setSettings={setSettings}
											settingsParam={settings}
										/>
									}
								/>
								<Route
									path="/SetupBenchmarkEA"
									element={
										<SetupBenchmarkEA
											setSettings={setSettings}
											settingsParam={settings}
										/>
									}
								/>
								<Route
									path="/SetupBenchmarkSA"
									element={
										<SetupBenchmarkSA
											setSettings={setSettings}
											settingsParam={settings}
										/>
									}
								/>
								<Route path="/ComputationTSP" element={<ComputationTSP />} />
								<Route path="/ComputationKS" element={<ComputationKnapsack />} />
								<Route
									path="/ComputationBenchmark"
									element={<ComputationBenchmark />}
								/>
								<Route
									path="/ComputationMultiple"
									element={<MultipleComputation />}
								/>
								<Route
									path="/ClusterResults"
									element={
										<ClusterResults
											setSettings={setSettings}
											settingsParam={settings}
										/>
									}
								/>
							</Route>
						</Routes>
					</MemoryRouter>
				</MantineProvider>
			</ColorSchemeProvider>
		</div>
	);
}
