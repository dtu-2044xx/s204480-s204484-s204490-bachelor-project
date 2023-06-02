/** File written Mathias (s204480) */
import {Text} from "@mantine/core";
import {type AppShellProps} from "./AppShellProps";

export default function FootBuilder(input: AppShellProps): JSX.Element {
	/** Message printed on the left side of the footer */
	const message = input.footer?.message?.filter((item) => {
		return item.text !== "";
	});

	/** If there is a message to print, then the left side would only contain the message */
	if (message?.length) {
		return (
			<div style={{display: "flex", gap: "2rem"}}>
				{message?.map((content, index) => {
					return (
						<Text id="validity" color={"red"} key={index}>
							{content.text}
						</Text>
					);
				})}
			</div>
		);
	}
	/** Prints different text fields, e.g. the statistical data in the computation pages */
	return (
		<div className="footer-data-container footer-data-group">
			{input.footer?.data?.map((content, index) => {
				if (content.value === -1) {
					return null;
				}
				return (
					<div key={index} className="footer-data-category footer-data-group">
						<Text
							className="footer-data-item footer-data-description"
							// display="inline-block"
						>
							{content.description}
						</Text>
						<Text
							id={content.description
								.replaceAll(/\s/g, "-")
								.replaceAll(/[^\w-]/g, "")}
							className="footer-data-item footer-data-value"
							// display="inline-block"
						>
							{": "} {content.value}
						</Text>
					</div>
				);
			})}
		</div>
	);
}
