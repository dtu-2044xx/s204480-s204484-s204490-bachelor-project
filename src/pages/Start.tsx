import {appShellPropsSetter} from "../components/AppShellProps";

export default function Start(): JSX.Element {
	appShellPropsSetter({
		headerText: "Welcome to VENOM",
		hide: {
			burger: false,
			activeNav: true,
			startComputation: true,
			navBar: false,
			BackToSetup: true
		}
	});

	return <div>Hej</div>;
}
