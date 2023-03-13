import React from "react";
import ReactDOM from "react-dom/client";
import {MemoryRouter, Routes, Route} from "react-router-dom";
import BenchmarkCompute from "./pages/computation/Benchmark";
import BenchmarkSetup from "./pages/setup/bencmark/EA";
import TSPCompute from "./pages/computation/TSP";
import EASetup from "./pages/setup/permutation/EA";
import SASetup from "./pages/setup/permutation/SA";
import ACOSetup from "./pages/setup/permutation/ACO";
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
