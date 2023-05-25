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
	ScrollArea,
	Flex
} from "@mantine/core";
import {Link, Outlet, useNavigate} from "react-router-dom";
import {appShellPropsGetter} from "./AppShellProps";
import FootBuilder from "./FootBuilder";
import {type INavbar, NavLinkBuilder} from "./NavLinkBuilder";
import {useHotkeys, useViewportSize} from "@mantine/hooks";
import {IconCheck} from "@tabler/icons-react";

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
		},
		{
			topic: "Bitstring Setup",
			pages: [
				{label: "EA Bitstring", linkTo: "/SetupBitstringEA", id: "SetupBitstringEA"},
				{label: "SA Bitstring", linkTo: "/SetupBitstringSA", id: "SetupBitstringSA"}
			]
		},
		{
			topic: "Cluster results",
			pages: [{label: "results", linkTo: "/ClusterResults", id: "ClusterResults"}]
		}
	]
};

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
				"h",
				() => {
					navigate("/");
				}
			],
			[
				"p",
				() => {
					console.log(appShellProps);
				}
			],
			[
				"mod+Enter",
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
				"mod+i",
				() => {
					const hotInfo: HTMLElement = document.querySelector("#infoBtn") as HTMLElement;
					hotInfo.click();
				}
			],
			[
				"Escape",
				() => {
					const hotBack: HTMLElement = document.querySelector("#backBtn") as HTMLElement;
					hotBack.click();
				}
			],
			[
				"mod+e",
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
						/>
					</Navbar.Section>
				</Navbar>
			}
			aside={
				<Aside
					p="md"
					hidden={(appShellProps.hide?.aside ?? true) || !asideOpened}
					hiddenBreakpoint={width + 1}
					width={{base: (appShellProps.hide?.aside ?? true) || !asideOpened ? 0 : 280}}
				>
					<Button
						mb="lg"
						hidden={appShellProps.hide?.download ?? true}
						onClick={appShellProps?.asideExstra?.download}
					>
						Download
					</Button>
					<Aside.Section grow component={ScrollArea} type="never">
						<div
							className="Aside-container"
							style={{maxWidth: "100%", overflowX: "hidden"}}
						>
							{appShellProps.aside?.data?.map((item, index) => {
								return (
									<div key={index} className="Aside-item">
										<div className="Aside-left">{item.description}: </div>
										<div className="Aside-right">{item.value}</div>
									</div>
								);
							})}
						</div>
					</Aside.Section>
				</Aside>
			}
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
							onClick={appShellProps.stopBackendFunc}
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
							INFO
						</Button>
					</Group>
				</Header>
			}
			footer={
				<Footer className="main-footer" height={30} px={0}>
					<Group className="footer-left">
						<FootBuilder footer={appShellProps.footer} />
					</Group>
					<Group className="footer-right">
						<Flex>
							<Button<typeof Link>
								style={{backgroundColor: "transparent"}}
								size="md"
								mr="lg"
								compact
								px={0}
								variant="subtle"
								color="green"
								fw="bold"
								disabled={!(appShellProps.computation?.validInput ?? false)}
								hidden={appShellProps.hide?.startComputation}
								onClick={() => {
									console.log("TODO");
								}}
								component={Link}
								to={appShellProps.computation?.link ?? "/"}
								state={appShellProps.computation?.state}
							>
								Send to Cluster
							</Button>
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
								}}
								component={Link}
								to={appShellProps.computation?.link ?? "/"}
								state={appShellProps.computation?.state}
							>
								{appShellProps.computation?.preComputed ?? false
									? "View Computed Data"
									: "Start Computation"}
							</Button>
						</Flex>
						<Group
							display={
								appShellProps.hide?.startComputation ?? false ? "flex" : "none"
							}
						>
							{/* <Text>Computing:</Text> */}
							<Loader
								size="sm"
								display={appShellProps.footer?.loading ?? false ? "block" : "none"}
							/>
							<IconCheck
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
			{/* Your application here */}
			<Outlet context={setAppShellProps} />
		</AppShell>
	);
}
