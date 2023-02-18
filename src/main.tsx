import React from "react";
import ReactDOM from "react-dom/client";
import TSPCompute from "./pages/TSPCompute";
import "./style.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
	<React.StrictMode>
		<TSPCompute />
	</React.StrictMode>
);
