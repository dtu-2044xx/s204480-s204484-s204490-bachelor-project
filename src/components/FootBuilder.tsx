import {Loader, Text} from "@mantine/core";
import {type AppShellProps} from "./AppShellProps";

export default function FootBuilder(input: AppShellProps): JSX.Element {
	const message = input.footerText?.message?.filter((item) => {
		return item.text !== "";
	});

	if (message?.length) {
		return (
			<div style={{display: "flex", gap: "2rem"}}>
				{message?.map((content, index) => {
					return (
						<Text color={"red"} key={index}>
							{content.text}
						</Text>
					);
				})}
			</div>
		);
	}
	return (
		<div style={{display: "flex", gap: "2rem"}}>
			{input.footerText?.data?.map((content, index) => {
				return (
					<Text key={index}>
						{content.description}
						{content.value}
					</Text>
				);
			})}
			{input.footerText?.loading === true && <Loader size="sm" />}
		</div>
	);
}
