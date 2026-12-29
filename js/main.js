import { createLineChart } from "./lineChart.js";

try {
  // Load both files once. autoType turns "1980" (text) into 1980 (number).
  const [coverage, regional] = await Promise.all([
    d3.csv("data/coverage.csv", d3.autoType),
    d3.csv("data/regional.csv", d3.autoType)
  ]);
  console.log("Loaded:", coverage.length, "country rows,", regional.length, "average rows");

// Global average, all vaccines (the chart picks the ones it shows)
  const world = regional.filter(d => d.region === "World");

  createLineChart("#line-chart", "#line-legend", world);
} catch (error) {
  console.error(error);
  d3.select("#line-chart").text(`Problem: ${error.message}`);
}