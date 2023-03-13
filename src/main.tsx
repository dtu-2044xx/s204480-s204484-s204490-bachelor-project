import React from "react";
import ReactDOM from "react-dom/client";
import {MemoryRouter, Routes, Route} from "react-router-dom";
import BenchmarkCompute from "./pages/BenchmarkCompute";
import BenchmarkSetup from "./pages/BenchmarkSetup";
import TSPCompute from "./pages/TSPCompute";
import EASetup from "./pages/EASetup";
import SASetup from "./pages/SASetup";
import ACOSetup from "./pages/ACOSetup";
import Home from "./pages/Home";
import "./style.css";


ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
	<React.StrictMode>
		<MemoryRouter>
			<Routes>
				<Route path="/" element={<Home />} />
				<Route path="/EASetup" element={<EASetup />} />
				<Route path="/SAetup" element={<SASetup />} />
				<Route path="/ACOSetup" element={<ACOSetup />} />
				<Route path="/BenchmarkSetup" element={<BenchmarkSetup />} />
				<Route path="/TSPComputation" element={<TSPCompute />} />
				<Route path="/BenchmarkCompute" element={<BenchmarkCompute />} />
			</Routes>
		</MemoryRouter>
	</React.StrictMode>
);
