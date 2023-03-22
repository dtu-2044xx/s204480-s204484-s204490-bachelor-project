import {useEffect, useState} from "react";
import {useOutletContext} from "react-router-dom";

interface AppShellProps {
	headerText?: string;
	footerText?: string;
	backTo?: string;
	hideNavBar?: boolean;
}

type AppShellPropsUseState = React.Dispatch<React.SetStateAction<AppShellProps>>;

export function appShellPropsSetter(appShellProps: AppShellProps): void {
	const setAppShellProps = useOutletContext<AppShellPropsUseState>();
	console.log("in settter: ", appShellProps);
	useEffect(() => {
		setAppShellProps(appShellProps);
	}, []);
}

export function appShellPropsGetter(initAppShellProps: AppShellProps): [AppShellProps, AppShellPropsUseState] {
	const [appShellProps, setAppShellProps] = useState<AppShellProps>(initAppShellProps);
	console.log("in getter: ", appShellProps);
	return [appShellProps, setAppShellProps];
}
