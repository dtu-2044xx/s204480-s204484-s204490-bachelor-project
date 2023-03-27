import type {
	NumberInputProps,
	TextInputProps,
	SelectProps,
	ButtonProps,
	NavbarProps,
	NavLinkProps,
	AppShellProps,
	HeaderProps,
	FooterProps
} from "@mantine/core";

const NumberInputDefaultProps: Partial<NumberInputProps> = {
		hideControls: true,
		radius: 0
	},
	TextInputDefaultProps: Partial<TextInputProps> = {
		radius: 0
	},
	SelectDefaultProps: Partial<SelectProps> = {
		radius: 0
	},
	ButtonDefaultProps: Partial<ButtonProps> = {
		radius: 0
	},
	NavBarDefaultProps: Partial<NavbarProps> = {
		className: "NavBarCSS"
	},
	NavLinkDefaultProps: Partial<NavLinkProps> = {
		className: "NavLinkCSS"
	},
	AppShellDefaultProps: Partial<AppShellProps> = {
		padding: "md"
	},
	HeaderDefaultProps: Partial<HeaderProps> = {
		className: "Header",
		display: "flex",
		style: {alignItems: "center"},
		p: 0,
		pl: "sm"
	},
	FooterDefaultProps: Partial<FooterProps> = {
		className: "Footer",
		p: 0,
		pl: "sm",
		display: "flex",
		style: {alignItems: "center", justifyContent: "space-between"}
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
	}
};
