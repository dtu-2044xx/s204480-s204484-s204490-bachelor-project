import {NavLink} from "@mantine/core";
import {useState} from "react";
import {Link} from "react-router-dom";

export interface INavbar {
	navSections: Array<{
		topic: string;
		pages: Array<{label: string; linkTo: string}>;
	}>;
}

export function NavLinkBuilder(input: INavbar): JSX.Element {
	const [active, setActive] = useState<number>(0);
	return (
		<>
			{input.navSections.map((section, indexOut) => {
				return (
					<NavLink
						className="Navlink"
						key={section.topic}
						label={section.topic}
						defaultOpened
						childrenOffset={20}
					>
						{section.pages.map((page, indexIn) => {
							return (
								<NavLink
									className="Navlink"
									key={page.label}
									label={page.label}
									active={
										input.navSections.length * indexIn + indexOut === active
									}
									variant="filled"
									onClick={() => {
										setActive(input.navSections.length * indexIn + indexOut);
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
