/// <reference types="vitest" />
import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [react()],
	test: {
		environment: "jsdom",
		reporters: ["default", "junit"],
		watch: false,
		outputFile: "./junitReports/unit.xml"
	}
});
