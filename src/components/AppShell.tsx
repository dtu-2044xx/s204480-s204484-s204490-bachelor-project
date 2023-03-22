import {useState} from "react";
import {AppShell, Button, Header, Footer, Navbar, Title} from "@mantine/core";
import {Link, Outlet} from "react-router-dom";
import {appShellPropsGetter} from "./AppShellProps";
import {type Navlink, NavLinkBuilder} from "./NavLinkBuilder";

const navLinks: Navlink[] = [
	{
		setup: "Permutation Setup",
		algorithms: [
			{label: "EA Permutation", linkTo: "/SetupPermutationEA"},
			{label: "SA Permutation", linkTo: "/SetupPermutationSA"},
			{label: "ACO Permutation", linkTo: "/"}
		]
	},
	{
		setup: "Benchmark Setup",
		algorithms: [
			{label: "EA Benchmark", linkTo: "/SetupBenchmarkEA"},
			{label: "SA Benchmark", linkTo: "/SetupBenchmarkSA"},
			{label: "ACO Benchmark", linkTo: "/SetupBenchmarkACO"}
		]
	}
];

export default function AppShellMain(): JSX.Element {
	const [opened, setOpened] = useState(false),
		[appShellProps, setAppShellProps] = appShellPropsGetter({
			headerText: "welcome",
			footerText: "",
			backTo: ""
		});

	return (
		<AppShell
			padding="md"
			navbar={
				<Navbar
					hidden={appShellProps.hideNavBar}
					style={{padding: 0}}
					width={{base: 200}}
					p="xs"
				>
					<NavLinkBuilder navLinks={navLinks} />
				</Navbar>
			}
			footer={
				<Footer style={{padding: 0}} height={30} p="md">
					{appShellProps.footerText}
					<Button component={Link} to={appShellProps.backTo ? appShellProps.backTo : "/"}>
						Go Back
					</Button>
					<Button>start</Button>
				</Footer>
			}
			header={
				<Header style={{padding: 0}} height={30} p="xs">
					{/* Header content */}
					<Title order={4}>{appShellProps.headerText}</Title>
				</Header>
			}
			/* 
			styles={(theme) => ({
				main: {
					backgroundColor:
						theme.colorScheme === "dark" ? theme.colors.dark[8] : theme.colors.gray[0]
				}
			})}
			 */
		>
			{/* Your application here */}
			<Outlet context={setAppShellProps} />
		</AppShell>
	);
}
