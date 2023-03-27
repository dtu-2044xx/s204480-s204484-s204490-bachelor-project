import {useState, useEffect} from "react";
import {AppShell, Button, Header, Footer, Navbar, Title, Burger} from "@mantine/core";
import {Link, Outlet, useNavigate} from "react-router-dom";
import {appShellPropsGetter} from "./AppShellProps";
import FootBuilder from "./FootBuilder";
import {type INavbar, NavLinkBuilder} from "./NavLinkBuilder";
import {useHotkeys, useViewportSize} from "@mantine/hooks";
import type {SetAppProps} from "../App";

const navbarData: INavbar = {
	navSections: [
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

export default function AppShellMain(setState: SetAppProps): JSX.Element {
	const [opened, setOpened] = useState(true),
		[viewSettings, setViewSettings] = useState(false),
		{height, width} = useViewportSize(),
		[appShellProps, setAppShellProps] = appShellPropsGetter({
			backTo: "/",
			color: "blue"
		}),
		navigate = useNavigate();

	useEffect(() => {
		setState.setAppColor(appShellProps.color);
	}, [appShellProps]);

	useHotkeys([
		[
			"mod+,",
			() => {
				setViewSettings((o) => !o);
				if (viewSettings) {
					navigate("/");
				} else {
					navigate(appShellProps.backTo ?? "/");
				}
			}
		],
		[
			"p",
			() => {
				console.log(appShellProps);
			}
		],

	]);

	return (
		<AppShell
			navbarOffsetBreakpoint={
				(appShellProps.hide?.navBar ?? false) || !opened ? width + 1 : width - 1
			}
			navbar={
				<Navbar
					display={(appShellProps.hide?.navBar ?? false) || !opened ? "none" : "block"}
					width={{base: 190}}
				>
					<NavLinkBuilder navSections={navbarData.navSections} />
				</Navbar>
			}
			header={
				<Header className="main-header" height={40}>
					{/* Header content */}
					<Burger
						hidden={appShellProps.hide?.burger ?? false}
						opened={opened}
						onClick={() => {
							setOpened((o) => !o);
						}}
						size="md"
					/>
					<Button<typeof Link>
						variant="subtle"
						pl={0}
						style={{backgroundColor: "transparent"}}
						hidden={appShellProps.hide?.BackToSetup ?? true}
						component={Link}
						to={appShellProps.backTo ?? "/"}
					>
						BACK TO SETUP
					</Button>
					<Title className="title" order={5}>
						{appShellProps.headerText}
					</Title>
				</Header>
			}
			footer={
				<Footer height={40}>
					<>
						<FootBuilder footerText={appShellProps.footerText} />
						<Button<typeof Link>
							style={{backgroundColor: "transparent"}}
							variant="subtle"
							color="green"
							fw="bold"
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
