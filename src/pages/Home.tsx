import {useState} from "react";
import {
	AppShell,
	NavLink,
	Navbar,
	Header,
	Text,
	Burger,
	MantineProvider,
	Stack
} from "@mantine/core";
import SetupPermutationSA from "./setup/permutation/SA";
import SetupPermutationEA from "./setup/permutation/EA";
import SetupPermutationACO from "./setup/permutation/ACO";
import SetupBenchmarkEA from "./setup/bencmark/EA";
import SetupBenchmarkSA from "./setup/bencmark/SA";
import SetupBencmarkACO from "./setup/bencmark/ACO";

export default function Home(): JSX.Element {
	const [opened, setOpened] = useState(true),
		[page, setPage] = useState<JSX.Element>(<SetupPermutationSA />);

	return (
		<MantineProvider withCSSVariables withGlobalStyles withNormalizeCSS>
			<Stack style={{paddingLeft: 30, paddingRight: 30, paddingBottom: 20}}>
				<AppShell
					// hidden
					navbar={
						<Navbar
							style={{paddingLeft: 0, paddingRight: 0}}
							p="md"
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
									id="SetupPermutationEA"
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
									id="SetupPermutationACO"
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
									id="SetupBenchmarkEA"
									label="EA Benchmark"
									style={{borderRadius: 0}}
									onClick={() => {
										setPage(<SetupBenchmarkEA />);
									}}
								/>
								<NavLink
									id="SetupBenchmarkSA"
									label="SA Benchmark"
									style={{borderRadius: 0}}
									onClick={() => {
										setPage(<SetupBenchmarkSA />);
									}}
								/>
								<NavLink
									id="SetupBenchmarkACO"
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
						<Header height={{base: 50}} p="md">
							<div style={{display: "flex", alignItems: "center", height: "100%"}}>
								<Burger
									opened={opened}
									onClick={() => {
										setOpened((o) => !o);
									}}
									size="sm"
									mr="xl"
								/>
								<Text>Application header</Text>
							</div>
						</Header>
					}
				>
					{page}
				</AppShell>
			</Stack>
		</MantineProvider>
	);
}
