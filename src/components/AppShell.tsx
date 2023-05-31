/** File written by Mathias (s204480)
 *  Additional pages added by everyone
 */
import {useState} from "react";
import {
	AppShell,
	Button,
	Header,
	Footer,
	Navbar,
	Title,
	Burger,
	Loader,
	Aside,
	Group,
	ScrollArea
} from "@mantine/core";
import {Link, Outlet, useNavigate} from "react-router-dom";
import {appShellPropsGetter} from "./AppShellProps";
import FootBuilder from "./FootBuilder";
import {type INavbar, NavLinkBuilder} from "./NavLinkBuilder";
import {useHotkeys, useViewportSize} from "@mantine/hooks";
import {IconCheck} from "@tabler/icons-react";

/** Contains the paths and names of our pages the sidebar's navigator contains */
const navbarData: INavbar = {
	navSections: [
		{
			topic: "Permutation Setup",
			pages: [
				{label: "EA Permutation", linkTo: "/SetupPermutationEA", id: "SetupPermutationEA"},
				{label: "SA Permutation", linkTo: "/SetupPermutationSA", id: "SetupPermutationSA"},
				{
					label: "MMAS Permutation",
					linkTo: "/SetupPermutationMMAS",
					id: "SetupPermutationMMAS"
				}
			]
		},
		{
			topic: "Benchmark Setup",
			pages: [
				{label: "EA Benchmark", linkTo: "/SetupBenchmarkEA", id: "SetupBenchmarkEA"},
				{label: "SA Benchmark", linkTo: "/SetupBenchmarkSA", id: "SetupBenchmarkSA"},
				{label: "MMAS Benchmark", linkTo: "/SetupBenchmarkMMAS", id: "SetupBenchmarkMMAS"}
			]
		},
		{
			topic: "Bitstring Setup",
			pages: [
				{label: "EA Bitstring", linkTo: "/SetupBitstringEA", id: "SetupBitstringEA"},
				{label: "SA Bitstring", linkTo: "/SetupBitstringSA", id: "SetupBitstringSA"}
			]
		},
		{
			topic: "Grid results",
			pages: [{label: "Results", linkTo: "/GridResults", id: "GridResults"}]
		}
	]
};

/** Function that allows the user to press CTRL/CMD + (index of page), in order to quickly navigate to it, rather than clicking on it */
function hotkeysToNavbar(navData: INavbar): any {
	let count = 0;
	const data = navData.navSections.flatMap((section) =>
		section.pages.map((page) => [
			"mod+" + String(++count),
			() => {
				const hotBack: HTMLElement = document.querySelector("#" + page.id) as HTMLElement;
				hotBack.click();
			}
		])
	);
	return data;
}

export default function AppShellMain(): JSX.Element {
	const [navOpened, setNavOpened] = useState(true);
	const [asideOpened, setAsideOpened] = useState(false);
	const {width} = useViewportSize();
	const [appShellProps, setAppShellProps] = appShellPropsGetter({
		backTo: "/"
	});
	const navigate = useNavigate();

	useHotkeys(
		[
			[
				"mod+,", // Navigate to settings page hotkey
				() => {
					if (appShellProps.headerText !== "Settings") {
						navigate("/Settings");
					} else {
						navigate(appShellProps.backTo ?? "/");
					}
				}
			],
			[
				"mod+d", // Navigate to home page key
				() => {
					navigate("/");
				}
			],
			[
				"mod+p", // Debug printing of the appShellProps variable
				() => {
					console.log(appShellProps);
				}
			],
			[
				"mod+Enter", // Hotkey for quickly starting a run, insde of any setup page
				() => {
					const hotStart: HTMLElement = document.querySelector(
						"#startBtn"
					) as HTMLElement;
					if (appShellProps.computation?.validInput ?? false) {
						hotStart.click();
					}
				}
			],
			[
				"mod+i", // Hotkey for quickly opening the aside panel in any page
				() => {
					const hotInfo: HTMLElement = document.querySelector("#infoBtn") as HTMLElement;
					hotInfo.click();
				}
			],
			[
				"Escape", // Hotkey for going back to the last visited setup page
				() => {
					const hotBack: HTMLElement = document.querySelector("#backBtn") as HTMLElement;
					hotBack.click();
				}
			],
			[
				"mod+e", // Hotkey for opening and closing the sidebar navigator
				() => {
					setNavOpened((o) => !o);
				}
			],
			...hotkeysToNavbar(navbarData)
		],
		[""]
	);

	return (
		<AppShell
			/** Sidebar navigator setup */
			navbar={
				<Navbar
					hidden={(appShellProps.hide?.navBar ?? false) || !navOpened}
					hiddenBreakpoint={width + 1}
					width={{base: (appShellProps.hide?.navBar ?? false) || !navOpened ? 0 : 190}}
				>
					<Navbar.Section grow component={ScrollArea} type="never">
						<NavLinkBuilder
							navSections={navbarData.navSections}
							hideActiveNav={appShellProps.hide?.activeNav}
							onClick={appShellProps.stopBackendFunc}
						/>
					</Navbar.Section>
				</Navbar>
			}
			/** Right side info panel setup */
			aside={
				<Aside
					p="md"
					hidden={(appShellProps.hide?.aside ?? true) || !asideOpened}
					hiddenBreakpoint={width + 1}
					width={{base: (appShellProps.hide?.aside ?? true) || !asideOpened ? 0 : 280}}
				>
					{appShellProps.asideExtra}
					<Aside.Section
						hidden={appShellProps.hide?.asideData ?? true}
						grow
						component={ScrollArea}
						type="never"
					>
						<div
							className="Aside-container"
							style={{maxWidth: "100%", overflowX: "hidden"}}
						>
							{Object.entries({...appShellProps.aside?.data})
								.filter((element) => String(element[1]) !== "")
								.map((element, index) => {
									return (
										<div key={index} className="Aside-item">
											<div className="Aside-left">{element[0]}: </div>
											<div className="Aside-right">{String(element[1])}</div>
										</div>
									);
								})}
						</div>
					</Aside.Section>
				</Aside>
			}
			/** Header setup */
			header={
				<Header className="main-header" height={30} px={0}>
					{/* Header content */}
					<Group className="header-group header-left">
						<Burger
							pl="md"
							py={0}
							hidden={appShellProps.hide?.burger ?? false}
							opened={navOpened}
							onClick={() => {
								setNavOpened((o) => !o);
							}}
							size="sm"
						/>
						<Button<typeof Link>
							variant="subtle"
							px="md"
							compact
							id="backBtn"
							style={{backgroundColor: "transparent"}}
							hidden={appShellProps.hide?.BackToSetup ?? true}
							component={Link}
							onClick={() => {
								setNavOpened((o) => !o);
								appShellProps.stopBackendFunc?.();
							}}
							to={appShellProps.backTo ?? "/"}
						>
							BACK TO SETUP
						</Button>
					</Group>
					<Group className="header-group header-mid">
						<Title className="title" order={5}>
							{appShellProps.headerText}
						</Title>
					</Group>
					<Group className="header-group header-right">
						<Button
							variant="subtle"
							px="md"
							compact
							id="infoBtn"
							style={{
								backgroundColor: "transparent"
							}}
							hidden={appShellProps.hide?.aside ?? true}
							onClick={() => {
								setAsideOpened((o) => !o);
							}}
						>
							{appShellProps.hide?.asideData ?? true ? "Options" : "INFO"}
						</Button>
					</Group>
				</Header>
			}
			/** Footer setup */
			footer={
				<Footer className="main-footer" height={30} px={0}>
					<Group className="footer-left">
						<FootBuilder footer={appShellProps.footer} />
					</Group>
					<Group className="footer-right">
						<Button<typeof Link>
							style={{backgroundColor: "transparent"}}
							size="md"
							compact
							px={0}
							id="startBtn"
							variant="subtle"
							color="green"
							fw="bold"
							disabled={!(appShellProps.computation?.validInput ?? false)}
							hidden={appShellProps.hide?.startComputation}
							onClick={() => {
								appShellProps.computation?.start();
								setNavOpened(false);
							}}
							component={Link}
							to={appShellProps.computation?.link ?? "/"}
							state={appShellProps.computation?.state}
						>
							{appShellProps.computation?.preComputed ?? false
								? "View Computed Data"
								: "Start Computation"}
						</Button>
						<Group
							display={
								appShellProps.hide?.startComputation ?? false ? "flex" : "none"
							}
						>
							<Loader
								size="sm"
								display={appShellProps.footer?.loading ?? false ? "block" : "none"}
							/>
							<IconCheck
								id="checkmark"
								display={appShellProps.footer?.loading ?? true ? "none" : "block"}
							/>
						</Group>
					</Group>
				</Footer>
			}
			styles={(theme) => ({
				main: {
					backgroundColor:
						theme.colorScheme === "dark" ? theme.colors.dark[8] : theme.colors.gray[0]
				}
			})}
		>
			<Outlet context={setAppShellProps} />
		</AppShell>
	);
}
