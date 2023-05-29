/** File written by Mathias (s204480) */
import {Tooltip, Text} from "@mantine/core";

interface TextWithTooltipProps {
	label: string;
	info?: string;
	example?: string;
	important?: string;
}

/**
 *
 * @param label The label that is always rendered, and shows the tooltip on mouse hover
 * @param info White colored text, used for describing what the tooltip is associated with
 * @param example Blue colored text, used for describing a example use of what the tooltip is associated with
 * @param important Red colored text, used for noting something important of what the tooltip is associated with
 * @returns
 */
export function TextWithTooltip({
	label,
	info,
	example,
	important
}: TextWithTooltipProps): JSX.Element {
	return (
		<Tooltip
			label={
				<Text>
					<Text>{info}</Text>
					<Text color="red">{important}</Text>
					<Text color="blue">{example}</Text>
				</Text>
			}
			multiline
			width={220}
			position="right"
			withArrow
		>
			<Text sx={{cursor: "help"}}>{label}</Text>
		</Tooltip>
	);
}
