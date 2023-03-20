import {useState} from "react";
import {
	Text,
	AppShell,
	NavLink,
	Navbar,
	Header,
	Burger,
	MantineProvider,
	ColorSchemeProvider,
	type ColorScheme
} from "@mantine/core";
import {useHotkeys, useLocalStorage} from "@mantine/hooks";
import SetupPermutationSA from "./setup/permutation/SA";
import SetupPermutationEA from "./setup/permutation/EA";
import SetupPermutationACO from "./setup/permutation/ACO";
import SetupBenchmarkEA from "./setup/bencmark/EA";
import SetupBenchmarkSA from "./setup/bencmark/SA";
import SetupBencmarkACO from "./setup/bencmark/ACO";

export default function Home(): JSX.Element {
	const 
		[opened, setOpened] = useState(true),
		[page, setPage] = useState<JSX.Element>(<SetupPermutationSA />),
		// Light and Dark mode
		[colorScheme, setColorScheme] = useLocalStorage<ColorScheme>({
			key: "mantine-color-scheme",
			defaultValue: "light",
			getInitialValueInEffect: true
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
		<ColorSchemeProvider colorScheme={colorScheme} toggleColorScheme={toggleColorScheme}>
			<MantineProvider
				withCSSVariables
				withGlobalStyles
				withNormalizeCSS
				theme={{colorScheme, radius: {md: 0, sm: 0}}}
			>
				<AppShell
					style={{paddingLeft: 30, paddingRight: 30, paddingBottom: 20}}
					// hidden
					navbar={
						<Navbar
							style={{paddingLeft: 0, paddingRight: 0}}
							// p="md"
							// hidden
							hidden={!opened}
							width={{base: 180}}
						>
							<NavLink
								label="Permutation Setup"
								defaultOpened
								childrenOffset={20}
								style={{borderRadius: 0}}
							>
								<NavLink
									id="EAPermSetup"
									label="EA Permutation"
									style={{borderRadius: 0}}
									onClick={() => {
										setPage(<SetupPermutationEA />);
									}}
								/>
								<NavLink
									label="SA Permutation"
									style={{borderRadius: 0}}
									onClick={() => {
										setPage(<SetupPermutationSA />);
									}}
								/>
								<NavLink
									label="ACO Permutation"
									style={{borderRadius: 0}}
									onClick={() => {
										setPage(<SetupPermutationACO />);
									}}
								/>
							</NavLink>
							<NavLink
								label="Benchmark Setup"
								defaultOpened
								childrenOffset={20}
								style={{borderRadius: 0}}
							>
								<NavLink
									label="EA Benchmark"
									style={{borderRadius: 0}}
									onClick={() => {
										setPage(<SetupBenchmarkEA />);
									}}
								/>
								<NavLink
									label="SA Benchmark"
									style={{borderRadius: 0}}
									onClick={() => {
										setPage(<SetupBenchmarkSA />);
									}}
								/>
								<NavLink
									label="ACO Benchmark"
									style={{borderRadius: 0}}
									onClick={() => {
										setPage(<SetupBencmarkACO />);
									}}
								/>
							</NavLink>
						</Navbar>
					}
					header={
						<Header height={{base: 50}} p="xm">
							<div
								style={{
									display: "flex",
									alignItems: "center",
									height: "100%"
								}}
							>
								<Burger
									opened={opened}
									onClick={() => {
										setOpened((o) => !o);
									}}
									size="md"
									mr="xl"
								/>
								<Text>Application header</Text>
							</div>
						</Header>
					}
				>
					{page}
				</AppShell>
			</MantineProvider>
		</ColorSchemeProvider>
	);
}
