import React from "react";
import ReactDOM from "react-dom/client";
import {MemoryRouter, Routes, Route} from "react-router-dom";
import BenchmarkCompute from "./pages/BenchmarkCompute";
import TSPCompute from "./pages/TSPCompute";
import "./style.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
	<React.StrictMode>
		<MemoryRouter>
			<Routes>
				<Route path="/" element={<BenchmarkCompute />} />
				<Route path="/TSPComputation" element={<TSPCompute />} />
			</Routes>
		</MemoryRouter>
	</React.StrictMode>
);
