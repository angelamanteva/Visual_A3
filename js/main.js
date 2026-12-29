import { createLineChart } from "./lineChart.js";

try {
  // Load both files once. autoType turns "1980" (text) into 1980 (number).
  const [coverage, regional] = await Promise.all([
    d3.csv("data/coverage.csv", d3.autoType),
    d3.csv("data/regional.csv", d3.autoType)
  ]);
  console.log("Loaded:", coverage.length, "country rows,", regional.length, "average rows");

  // Line chart: returns a function that changes the country
  const showPlace = createLineChart("#line-chart", "#line-legend", coverage, regional);

  // Country dropdown: one option per country, "World" is already in index.html
  const countries = new Map();
  for (const row of coverage) {
    countries.set(row.iso3, row.country);
  }

  // Sort by name: country[0] is the code, country[1] is the name
  const sorted = Array.from(countries).sort((a, b) => a[1].localeCompare(b[1]));

  const select = d3.select("#country-select");
  for (const country of sorted) {
    select.append("option").attr("value", country[0]).text(country[1]);
  }

  // Runs every time the user chooses another country
  select.on("change", () => {
    showPlace(select.property("value"));
  });
} catch (error) {
  console.error(error);
  d3.select("#line-chart").text(`Problem: ${error.message}`);
}