import React from "react";
import ReactDOM from "react-dom/client";
import {MemoryRouter, Routes, Route} from "react-router-dom";
import "./style.css";
import Home from "./pages/Home";
// Setup pages
import SetupPermutationACO from "./pages/setup/permutation/ACO";
import SetupPermutationEA from "./pages/setup/permutation/EA";
import SetupPermutationSA from "./pages/setup/permutation/SA";
import SetupBenchmarkACO from "./pages/setup/bencmark/ACO";
import SetupBenchmarkEA from "./pages/setup/bencmark/EA";
import SetupBenchmarkSA from "./pages/setup/bencmark/SA";
// Computation pages
import ComputationBenchmark from "./pages/computation/Benchmark";
import ComputationTSP from "./pages/computation/TSP";
import ComputationBenchmarkMultiple from "./pages/computation/BenchmarkMultiple";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
	<React.StrictMode>
		<MemoryRouter>
			<Routes>
				<Route path="/" element={<Home />} />
				<Route path="/SetupPermutationACO" element={<SetupPermutationACO />} />
				<Route path="/SetupPermutationEA" element={<SetupPermutationEA />} />
				<Route path="/SetupPermutationSA" element={<SetupPermutationSA />} />
				<Route path="/SetupBenchmarkACO" element={<SetupBenchmarkACO />} />
				<Route path="/SetupBenchmarkEA" element={<SetupBenchmarkEA />} />
				<Route path="/SetupBenchmarkSA" element={<SetupBenchmarkSA />} />
				<Route path="/ComputationTSP" element={<ComputationTSP />} />
				<Route path="/ComputationBenchmark" element={<ComputationBenchmark />} />
				<Route
					path="/ComputationBenchmarkMultiple"
					element={<ComputationBenchmarkMultiple />}
				/>
			</Routes>
		</MemoryRouter>
	</React.StrictMode>
);
