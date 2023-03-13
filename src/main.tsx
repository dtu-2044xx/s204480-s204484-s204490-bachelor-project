import React from "react";
import ReactDOM from "react-dom/client";
import {MemoryRouter, Routes, Route} from "react-router-dom";
import BenchmarkCompute from "./pages/BenchmarkCompute";
import SABenchmarkSetup from "./pages/SABenchmarkSetup";
import TSPCompute from "./pages/TSPCompute";
import "./style.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
	<React.StrictMode>
		<MemoryRouter>
			<Routes>
				<Route path="/" element={<SABenchmarkSetup />} />
				<Route path="/TSPComputation" element={<TSPCompute />} />
				<Route path="/BenchmarkCompute" element={<BenchmarkCompute />} />
			</Routes>
		</MemoryRouter>
	</React.StrictMode>
);
