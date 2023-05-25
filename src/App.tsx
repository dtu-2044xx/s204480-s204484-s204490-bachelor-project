import {type ColorScheme, ColorSchemeProvider, MantineProvider} from "@mantine/core";
import {useHotkeys, useLocalStorage} from "@mantine/hooks";
import {MemoryRouter, Routes, Route} from "react-router-dom";
import "./App.css";
import AppShellMain from "./components/AppShell";
import ComputationBenchmark from "./pages/computation/Benchmark";
import ComputationTSP from "./pages/computation/TSP";
import SetupBenchmarkEA from "./pages/setup/bencmark/EA";
import SetupBenchmarkSA from "./pages/setup/bencmark/SA";
import SetupBencmarkACO from "./pages/setup/bencmark/ACO";
import SetupPermutationACO from "./pages/setup/permutation/ACO";
import SetupPermutationEA from "./pages/setup/permutation/EA";
import SetupPermutationSA from "./pages/setup/permutation/SA";
import SettingsPage from "./pages/SettingsPage";
import Start from "./pages/Start";
import {DefaultMantineComponentProps} from "./DefaultMantineComponentProps";
import type {SettingsParam} from "./pages/SettingsPage";
import ComputationBenchmarkMultiple from "./pages/computation/BenchmarkMultiple";
import ComputationPermMultiple from "./pages/computation/PermMultiple";
import SetupBitstringEA from "./pages/setup/bitstring/EA";
import SetupBitstringSA from "./pages/setup/bitstring/SA";
import ComputationKnapsack from "./pages/computation/KS";
import ComputationBitMultiple from "./pages/computation/BitMultiple";
import ClusterResults from "./pages/ClusterResults";

export default function App(): JSX.Element {
	const defaultSettings: SettingsParam = {color: "blue", centralIp: "127.0.0.1:5556"};
	const [colorScheme, setColorScheme] = useLocalStorage<ColorScheme>({
		key: "mantine-color-scheme",
		defaultValue: "light"
	});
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
									path="/SetupPermutationACO"
									element={<SetupPermutationACO />}
								/>
								<Route
									path="/SetupPermutationEA"
									element={<SetupPermutationEA />}
								/>
								<Route
									path="/SetupPermutationSA"
									element={<SetupPermutationSA />}
								/>
								<Route path="/SetupBitstringEA" element={<SetupBitstringEA />} />
								<Route path="/SetupBitstringSA" element={<SetupBitstringSA />} />
								<Route path="/SetupBenchmarkACO" element={<SetupBencmarkACO />} />
								<Route path="/SetupBenchmarkEA" element={<SetupBenchmarkEA />} />
								<Route path="/SetupBenchmarkSA" element={<SetupBenchmarkSA />} />
								<Route path="/ComputationTSP" element={<ComputationTSP />} />
								<Route path="/ComputationKS" element={<ComputationKnapsack />} />
								<Route
									path="/ComputationBenchmark"
									element={<ComputationBenchmark />}
								/>
								<Route
									path="/ComputationBenchmarkMultiple"
									element={<ComputationBenchmarkMultiple />}
								/>
								<Route
									path="/ComputationPermMultiple"
									element={<ComputationPermMultiple />}
								/>
								<Route
									path="/ComputationBitMultiple"
									element={<ComputationBitMultiple />}
								/>
								<Route path="/ClusterResults" element={<ClusterResults />} />
							</Route>
						</Routes>
					</MemoryRouter>
				</MantineProvider>
			</ColorSchemeProvider>
		</div>
	);
}
