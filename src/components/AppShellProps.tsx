import {useEffect, useState} from "react";
import {useOutletContext} from "react-router-dom";

export interface AppShellProps {
	headerText?: string;
	footerText?: {
		data?: Array<{description: string; value: number}>;
		message?: Array<{text: string}>;
	};
	hide?: {navBar?: boolean; startComputation?: boolean; burger?: boolean; BackToSetup?: boolean};
	backTo?: string;
	computation?: {validInput: boolean; start: any; link: string};
	color?: string;
}

type AppShellPropsUseState = React.Dispatch<React.SetStateAction<AppShellProps>>;

export let currentAppShellProps: AppShellProps;

export function appShellPropsSetter(appShellProps: AppShellProps): void {
	const setAppShellProps = useOutletContext<AppShellPropsUseState>();

	if (appShellProps.backTo) {
		currentAppShellProps.backTo = appShellProps.backTo;
	} else {
		appShellProps.backTo = currentAppShellProps.backTo;
	}

	if (appShellProps.color) {
		currentAppShellProps.color = appShellProps.color;
	} else {
		appShellProps.color = currentAppShellProps.color;
	}

	useEffect(() => {
		setAppShellProps(appShellProps);
	}, [appShellProps]);
}

export function appShellPropsGetter(
	initAppShellProps: AppShellProps
): [AppShellProps, AppShellPropsUseState] {
	const [appShellProps, setAppShellProps] = useState<AppShellProps>(initAppShellProps);
	currentAppShellProps = appShellProps;
	return [appShellProps, setAppShellProps];
}
