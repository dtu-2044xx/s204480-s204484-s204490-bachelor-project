import {NavLink} from "@mantine/core";
import {useState} from "react";
import {Link} from "react-router-dom";

interface Algorithm {
	label: string;
	linkTo: string;
}

export interface Navlink {
	setup: string;
	algorithms: Algorithm[];
}

interface NavLinkBuilderProp {
	navLinks: Navlink[];
}

export function NavLinkBuilder({navLinks}: NavLinkBuilderProp): JSX.Element {
	const [active, setActive] = useState(0);
	return (
		<>
			{navLinks.map((setup, indexOut) => {
				return (
					<NavLink
						key={setup.setup}
						label={setup.setup}
						defaultOpened
						childrenOffset={20}
					>
						{setup.algorithms.map((item, indexIn) => {
							return (
								<NavLink
									key={item.label}
									label={item.label}
									active={navLinks.length * indexIn + indexOut === active}
									variant="filled"
									onClick={() => {
										setActive(navLinks.length * indexIn + indexOut);
									}}
									component={Link}
									to={item.linkTo}
								/>
							);
						})}
					</NavLink>
				);
			})}
		</>
	);
}