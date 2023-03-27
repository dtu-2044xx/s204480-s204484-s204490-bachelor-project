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
import Wellcome from "./pages/Wellcome";
import {DefaultMantineComponentProps} from "./pages/DefaultMantineComponentProps";

export interface SetAppProps {
	setAppColor: React.Dispatch<React.SetStateAction<string | undefined>>;
}

export default function App(): JSX.Element {
	const [colorScheme, setColorScheme] = useLocalStorage<ColorScheme>({
			key: "mantine-color-scheme",
			defaultValue: "light"
		}),
		[color, setColor] = useLocalStorage<string | undefined>({
			key: "color",
			defaultValue: "blue"
		}),
		toggleColorScheme = (value?: ColorScheme): void => {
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
						primaryColor: color ?? "blue",
						components: DefaultMantineComponentProps
					}}
				>
					<MemoryRouter>
						<Routes>
							<Route element={<AppShellMain setAppColor={setColor} />}>
								<Route path="/" element={<Wellcome />} />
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
								<Route path="/SetupBenchmarkACO" element={<SetupBencmarkACO />} />
								<Route path="/SetupBenchmarkEA" element={<SetupBenchmarkEA />} />
								<Route path="/SetupBenchmarkSA" element={<SetupBenchmarkSA />} />
								<Route path="/ComputationTSP" element={<ComputationTSP />} />
								<Route
									path="/ComputationBenchmark"
									element={<ComputationBenchmark />}
								/>
							</Route>
						</Routes>
					</MemoryRouter>
				</MantineProvider>
			</ColorSchemeProvider>
		</div>
	);
}
