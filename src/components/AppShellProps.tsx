/** File written primarily by Mathias (s204480)
 *  Interface additions by Gustav (s204490)
 */
import {useEffect, useState} from "react";
import {useOutletContext} from "react-router-dom";

export interface AppShellProps {
	headerText?: string;
	footer?: {
		data?: Array<{description: string; value: number}>;
		message?: Array<{text: string}>;
		loading?: boolean;
	};
	aside?: {
		data?: Array<{description: string; value: string | number}>;
	};
	asideExtra?: JSX.Element;
	hide?: {
		navBar?: boolean;
		aside?: boolean;
		asideData?: boolean;
		activeNav?: boolean;
		startComputation?: boolean;
		burger?: boolean;
		BackToSetup?: boolean;
	};
	backTo?: string;
	computation?: {
		validInput: boolean;
		start: any;
		link: string;
		state?: any;
		problem?: string;
		preComputed?: boolean;
	};
	stopBackendFunc?: () => void;
}

type AppShellPropsUseState = React.Dispatch<React.SetStateAction<AppShellProps>>;

export let currentAppShellProps: AppShellProps;

export function appShellPropsSetter(appShellProps: AppShellProps): void {
	const setAppShellProps = useOutletContext<AppShellPropsUseState>();

	currentAppShellProps = {
		backTo: currentAppShellProps.backTo,
		aside: currentAppShellProps.aside,
		...appShellProps
	};

	useEffect(() => {
		setAppShellProps(currentAppShellProps);
	}, [appShellProps]);
}

export function appShellPropsGetter(
	initAppShellProps: AppShellProps
): [AppShellProps, AppShellPropsUseState] {
	const [appShellProps, setAppShellProps] = useState<AppShellProps>(initAppShellProps);
	currentAppShellProps = appShellProps;
	return [appShellProps, setAppShellProps];
}
