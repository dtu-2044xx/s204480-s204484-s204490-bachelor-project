import {useState, useEffect} from "react";
import {AppShell, Button, Header, Footer, Navbar, Title, Burger} from "@mantine/core";
import {Link, Outlet} from "react-router-dom";
import {appShellPropsGetter} from "./AppShellProps";
import FootBuilder from "./FootBuilder";
import {type INavbar, NavLinkBuilder} from "./NavLinkBuilder";
import {useViewportSize} from "@mantine/hooks";
import type {AppProps} from "../App";

const navbarData: INavbar = {
	navSections: [
		{
			topic: "Settings",
			pages: [{label: "Theme", linkTo: "/"}]
		},
		{
			topic: "Permutation Setup",
			pages: [
				{label: "EA Permutation", linkTo: "/SetupPermutationEA"},
				{label: "SA Permutation", linkTo: "/SetupPermutationSA"},
				{label: "ACO Permutation", linkTo: "/SetupPermutationACO"}
			]
		},
		{
			topic: "Benchmark Setup",
			pages: [
				{label: "EA Benchmark", linkTo: "/SetupBenchmarkEA"},
				{label: "SA Benchmark", linkTo: "/SetupBenchmarkSA"},
				{label: "ACO Benchmark", linkTo: "/SetupBenchmarkACO"}
			]
		}
	]
};

export default function AppShellMain(setState: AppProps): JSX.Element {
	const [opened, setOpened] = useState(false),
		{height, width} = useViewportSize(),
		[appShellProps, setAppShellProps] = appShellPropsGetter({
			backTo: "/",
			color: "blue"
		});
	useEffect(() => {
		setState.setAppColor(appShellProps.color);
	}, [appShellProps]);

	return (
		<AppShell
			className="AppShell"
			padding="lg"
			navbarOffsetBreakpoint={
				(appShellProps.hide?.navBar ?? false) || !opened ? width + 1 : width - 1
			}
			navbar={
				<Navbar
					className="Navbar"
					style={{
						display: (appShellProps.hide?.navBar ?? false) || !opened ? "none" : "block"
					}}
					width={{base: 200}}
					p="xs"
				>
					<NavLinkBuilder navSections={navbarData.navSections} />
				</Navbar>
			}
			header={
				<Header
					className="Header"
					style={{padding: 0, display: "flex", alignItems: "center", height: "100%"}}
					height={40}
					p="xs"
				>
					{/* Header content */}
					<Burger
						hidden={appShellProps.hide?.burger ?? false}
						opened={opened}
						onClick={() => {
							setOpened((o) => !o);
						}}
						size="md"
						mr="xl"
					/>
					<Button
						variant="subtle"
						style={{backgroundColor: "transparent"}}
						component={Link}
						hidden={appShellProps.hide?.BackToSetup ?? true}
						to={appShellProps.backTo ?? "/"}
					>
						BACK TO SETUP
					</Button>
					<Title order={5}>{appShellProps.headerText}</Title>
				</Header>
			}
			footer={
				<Footer
					className="Footer"
					style={{
						padding: 0,
						paddingLeft: 20,
						display: "flex",
						justifyContent: "space-between",
						flexGrow: 1,
						alignItems: "center",
						height: "100%"
					}}
					height={40}
					p="md"
				>
					<>
						<FootBuilder footerText={appShellProps.footerText} />
						<Button
							style={{backgroundColor: "transparent"}}
							variant="subtle"
							color="green"
							disabled={!(appShellProps.computation?.validInput ?? false)}
							hidden={appShellProps.hide?.startComputation}
							onClick={() => {
								appShellProps.computation?.start();
							}}
							component={Link}
							to={appShellProps.computation?.link ?? "/"}
						>
							Start Computation
						</Button>
					</>
				</Footer>
			}
			styles={(theme) => ({
				main: {
					backgroundColor:
						theme.colorScheme === "dark" ? theme.colors.dark[8] : theme.colors.gray[0]
				}
			})}
		>
			{/* Your application here */}
			<Outlet context={setAppShellProps} />
		</AppShell>
	);
}
