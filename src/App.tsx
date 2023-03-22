import {type ColorScheme, ColorSchemeProvider, MantineProvider, Paper} from "@mantine/core";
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

export default function App(): JSX.Element {
	const [colorScheme, setColorScheme] = useLocalStorage<ColorScheme>({
			key: "mantine-color-scheme",
			defaultValue: "light"
		}),
		toggleColorScheme = (value?: ColorScheme) => {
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
				<MantineProvider withGlobalStyles withNormalizeCSS theme={{colorScheme}}>
					<Paper>
						<MemoryRouter>
							<Routes>
								<Route element={<AppShellMain />}>
									<Route path="/" element={<SetupPermutationACO />} />
									<Route
										path="/SetupPermutationEA"
										element={<SetupPermutationEA />}
									/>
									<Route
										path="/SetupPermutationSA"
										element={<SetupPermutationSA />}
									/>
									<Route
										path="/SetupBenchmarkACO"
										element={<SetupBencmarkACO />}
									/>
									<Route
										path="/SetupBenchmarkEA"
										element={<SetupBenchmarkEA />}
									/>
									<Route
										path="/SetupBenchmarkSA"
										element={<SetupBenchmarkSA />}
									/>
									<Route path="/ComputationTSP" element={<ComputationTSP />} />
									<Route
										path="/ComputationBenchmark"
										element={<ComputationBenchmark />}
									/>
								</Route>
							</Routes>
						</MemoryRouter>
					</Paper>
				</MantineProvider>
			</ColorSchemeProvider>
		</div>
	);
}
