/* File written by Mathias (s204480) */
import {NavLink} from "@mantine/core";
import {useState} from "react";
import {Link} from "react-router-dom";

export interface INavbar {
	navSections: Array<{
		topic: string;
		pages: Array<{label: string; linkTo: string; id: string}>;
	}>;
	hideActiveNav?: boolean;
	onClick?: any;
}

/** Renders the sidebar's navigator */
export function NavLinkBuilder({
	navSections,
	hideActiveNav = false,
	onClick = () => {}
}: INavbar): JSX.Element {
	const [activeNav, setActiveNav] = useState<number>();
	return (
		<>
			{navSections.map((section, indexOut) => {
				return (
					<NavLink
						key={section.topic}
						label={section.topic}
						defaultOpened
						childrenOffset={20}
					>
						{section.pages.map((page, indexIn) => {
							return (
								<NavLink<typeof Link>
									className="navLink-inner"
									key={page.label}
									label={page.label}
									id={page.id}
									active={
										navSections.length * indexIn + indexOut === activeNav &&
										!hideActiveNav
									}
									variant="filled"
									onClick={() => {
										setActiveNav(navSections.length * indexIn + indexOut);
										onClick();
									}}
									component={Link}
									to={page.linkTo}
								/>
							);
						})}
					</NavLink>
				);
			})}
		</>
	);
}
