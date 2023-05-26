/** File written by Mathias (s204480)
 * Sets default styletheme for various Mantine components that we use throughout our frontend
 */
import type {
	NumberInputProps,
	TextInputProps,
	SelectProps,
	ButtonProps,
	NavbarProps,
	NavLinkProps,
	AppShellProps,
	HeaderProps,
	FooterProps,
	CheckboxProps
} from "@mantine/core";

const NumberInputDefaultProps: Partial<NumberInputProps> = {
	hideControls: true,
	radius: 0
};
const TextInputDefaultProps: Partial<TextInputProps> = {
	radius: 0
};
const SelectDefaultProps: Partial<SelectProps> = {
	radius: 0
};
const ButtonDefaultProps: Partial<ButtonProps> = {
	radius: 0
};
const NavBarDefaultProps: Partial<NavbarProps> = {
	className: "NavBarCSS"
};
const NavLinkDefaultProps: Partial<NavLinkProps> = {
	className: "NavLinkCSS"
};
const AppShellDefaultProps: Partial<AppShellProps> = {
	padding: "md"
};
const HeaderDefaultProps: Partial<HeaderProps> = {
	className: "Header",
	display: "flex",
	style: {alignItems: "center"},
	p: 0,
	pl: "sm"
};
const FooterDefaultProps: Partial<FooterProps> = {
	className: "Footer",
	p: 0,
	pl: "sm",
	display: "flex",
	style: {alignItems: "center", justifyContent: "space-between"}
};
const CheckboxDefaultProps: Partial<CheckboxProps> = {
	className: "Checkbox",
	radius: 0
};

export const DefaultMantineComponentProps = {
	NumberInput: {
		defaultProps: NumberInputDefaultProps
	},
	TextInput: {
		defaultProps: TextInputDefaultProps
	},
	Select: {
		defaultProps: SelectDefaultProps
	},
	Button: {
		defaultProps: ButtonDefaultProps
	},
	NavBar: {
		defaultProps: NavBarDefaultProps
	},
	NavLink: {
		defaultProps: NavLinkDefaultProps
	},
	AppShell: {
		defaultProps: AppShellDefaultProps
	},
	Header: {
		defaultProps: HeaderDefaultProps
	},
	Footer: {
		defaultProps: FooterDefaultProps
	},
	Checkbox: {
		defaultProps: CheckboxDefaultProps
	}
};
