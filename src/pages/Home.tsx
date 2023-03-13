import {useState} from "react";
import {AppShell, NavLink, Navbar, Header, Text, MediaQuery, Burger, MantineProvider, NumberInput} from "@mantine/core";
import SetupPermutationSA from "./setup/permutation/SA";
import SetupPermutationEA from "./setup/permutation/EA";
import SetupPermutationACO from "./setup/permutation/ACO";
import SetupBenchmarkEA from "./setup/bencmark/EA";
import SetupBenchmarkSA from "./setup/bencmark/SA";
import SetupBencmarkACO from "./setup/bencmark/ACO";


export default function Home(): JSX.Element {
	const 
		[opened, setOpened] = useState(false),
		[page, setPage] = useState<JSX.Element>(<SetupPermutationSA />);

	return (
		<MantineProvider withCSSVariables withGlobalStyles withNormalizeCSS>
			<AppShell
				style={{paddingLeft: 30, paddingRight: 30, paddingBottom: 20}}
				navbarOffsetBreakpoint="sm"
				asideOffsetBreakpoint="sm"
				navbar={
					<Navbar
						style={{paddingLeft: 0, paddingRight: 0}}
						p="md"
						hiddenBreakpoint="sm"
						hidden={!opened}
						width={{sm: 150}}
					>
						<NavLink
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
					</Navbar>
				}
				/*
				header={
					<Header height={{base: 50}} p="md">
						<div style={{display: "flex", alignItems: "center", height: "100%"}}>
							<MediaQuery largerThan="sm" styles={{display: "none"}}>
								<Burger
									opened={opened}
									onClick={() => {
										setOpened((o) => !o);
									}}
									size="sm"
									mr="xl"
								/>
							</MediaQuery>

							<Text>Application header</Text>
						</div>
					</Header>
				}
				*/
			>
				{page}
			</AppShell>
		</MantineProvider>
	);
}
