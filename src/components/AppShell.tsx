import {useState} from "react";
import {AppShell, Button, Header, Footer, Navbar, Title, Burger} from "@mantine/core";
import {Link, Outlet, useNavigate} from "react-router-dom";
import {appShellPropsGetter} from "./AppShellProps";
import FootBuilder from "./FootBuilder";
import {type INavbar, NavLinkBuilder} from "./NavLinkBuilder";
import {useHotkeys, useViewportSize} from "@mantine/hooks";

const navbarData: INavbar = {
	navSections: [
		{
			topic: "Permutation Setup",
			pages: [
				{label: "EA Permutation", linkTo: "/SetupPermutationEA", id: "SetupPermutationEA"},
				{label: "SA Permutation", linkTo: "/SetupPermutationSA", id: "SetupPermutationSA"},
				{
					label: "ACO Permutation",
					linkTo: "/SetupPermutationACO",
					id: "SetupPermutationACO"
				}
			]
		},
		{
			topic: "Benchmark Setup",
			pages: [
				{label: "EA Benchmark", linkTo: "/SetupBenchmarkEA", id: "SetupBenchmarkEA"},
				{label: "SA Benchmark", linkTo: "/SetupBenchmarkSA", id: "SetupBenchmarkSA"},
				{label: "ACO Benchmark", linkTo: "/SetupBenchmarkACO", id: "SetupBenchmarkACO"}
			]
		}
	]
};

export default function AppShellMain(): JSX.Element {
	const [opened, setOpened] = useState(true);
	const {width} = useViewportSize();
	const [appShellProps, setAppShellProps] = appShellPropsGetter({
		backTo: "/"
	});
	const navigate = useNavigate();

	useHotkeys([
		[
			"mod+,",
			() => {
				if (appShellProps.headerText !== "Settings") {
					navigate("/Settings");
				} else {
					navigate(appShellProps.backTo ?? "/");
				}
			}
		],
		[
			"mod+.",
			() => {
				navigate("/");
			}
		],
		[
			"p",
			() => {
				console.log(appShellProps);
			}
		]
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
					<NavLinkBuilder
						navSections={navbarData.navSections}
						hideActiveNav={appShellProps.hide?.activeNav}
					/>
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
						id="backBtn"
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
							id="startBtn"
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
