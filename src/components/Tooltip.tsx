import {Tooltip, Center, Text} from "@mantine/core";
import {IconInfoCircle} from "@tabler/icons-react";

export function InfoText(text: string): JSX.Element {
	return (
		<Tooltip label={text} multiline width={220} position="top-end" withArrow>
			<Text color="dimmed" sx={{cursor: "help"}}>
				<Center>
					<IconInfoCircle size="1.4em" stroke={1.5} />
				</Center>
			</Text>
		</Tooltip>
	);
}

interface TextWithTooltipProps {
	text: string;
	info?: string;
	example?: string;
	important?: string;
}
export function TextWithTooltip({
	text,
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
			<Text sx={{cursor: "help"}}>{text}</Text>
		</Tooltip>
	);
}
