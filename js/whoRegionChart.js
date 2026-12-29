// Reusable WHO regional chart.
// The dashboard can call updateWHORegionChart(filters) whenever shared filters change.

const WHO_REGION_LABELS = {
  afr: "African Region",
  amr: "Region of the Americas",
  emr: "Eastern Mediterranean Region",
  eur: "European Region",
  sear: "South-East Asia Region",
  wpr: "Western Pacific Region"
};

let whoRegionData = [];
let whoRegionChartReady = false;

async function loadWHORegionData() {
  if (whoRegionChartReady) return whoRegionData;

  whoRegionData = await d3.csv("data/wuenic_region.csv", d => ({
    regionType: d.region_type,
    region: d.region.toLowerCase(),
    vaccine: d.vaccine.toLowerCase(),
    year: Number(d.year),
    coverage: Number(d.coverage)
  }));

  whoRegionChartReady = true;
  return whoRegionData;
}


async function updateWHORegionChart(filters = {}) {
  const data = await loadWHORegionData();
  const vaccine = (filters.vaccine || "dtp3").toLowerCase();
  const year = Number(filters.year || 2025);

  const selectedRegions =
    filters.whoRegions ?? filters.whoRegion ?? "All Regions";

  let regionList = Array.isArray(selectedRegions)
    ? selectedRegions
    : selectedRegions === "All Regions"
      ? "All Regions"
      : [selectedRegions];

  if (Array.isArray(regionList)) {
    regionList = regionList.map(region =>
      String(region).toLowerCase()
    );
  }

  const filteredData = data.filter(d =>
    d.regionType === "who" &&
    d.vaccine === vaccine &&
    d.year === year &&
    (
      regionList === "All Regions" ||
      regionList.includes(d.region)
    )
  ).sort((a, b) => b.coverage - a.coverage);

  drawWHORegionChart(filteredData, vaccine, year);
}


function drawWHORegionChart(data, vaccine, year) {
  const container = d3.select("#whoRegionChart");
  container.selectAll("*").remove();

  const containerNode = container.node();
  const width = Math.max(320, containerNode.getBoundingClientRect().width);
  // Reserve enough room for full WHO region names instead of short codes.
  const leftMargin = Math.min(220, Math.max(155, width * 0.24));
  const margin = { top: 20, right: 65, bottom: 55, left: leftMargin };
  const rowHeight = 42;
  const height = Math.max(250, data.length * rowHeight + margin.top + margin.bottom);
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const svg = container.append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("width", "100%")
    .attr("height", height);

  if (data.length === 0) {
    svg.append("text")
      .attr("class", "emptyMessage")
      .attr("x", width / 2)
      .attr("y", height / 2)
      .attr("text-anchor", "middle")
      .text("No regional data available for this selection.");
    return;
  }

  const x = d3.scaleLinear().domain([0, 100]).range([0, innerWidth]);
  const y = d3.scaleBand()
    .domain(data.map(d => d.region))
    .range([0, innerHeight])
    .padding(0.22);

  const chart = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  chart.append("g")
    .attr("class", "axis")
    .call(d3.axisBottom(x).ticks(5).tickFormat(d => `${d}%`))
    .attr("transform", `translate(0,${innerHeight})`);

  // X-axis title
chart.append("text")
    .attr("class", "axisTitle")
    .attr("x", innerWidth / 2)
    .attr("y", innerHeight + 43)
    .attr("text-anchor", "middle")
    .text("Vaccination Coverage (%)");

// Y-axis title
chart.append("text")
    .attr("class", "axisTitle")
    .attr("transform", "rotate(-90)")
    .attr("x", -innerHeight / 2)
    .attr("y", -margin.left + 18)
    .attr("text-anchor", "middle")
    .text("WHO Region");

  chart.selectAll(".regionLabel")
    .data(data)
    .join("text")
    .attr("class", "regionLabel")
    .attr("x", -12)
    .attr("y", d => y(d.region) + y.bandwidth() / 2)
    .attr("text-anchor", "end")
    .attr("dominant-baseline", "middle")
    .text(d => WHO_REGION_LABELS[d.region] || d.region.toUpperCase());

  chart.selectAll(".bar")
    .data(data)
    .join("rect")
    .attr("class", "bar")
    .attr("x", 0)
    .attr("y", d => y(d.region))
    .attr("width", d => x(d.coverage))
    .attr("height", y.bandwidth())
    .append("title")
    .text(d => `${WHO_REGION_LABELS[d.region] || d.region.toUpperCase()}: ${d.coverage}%`);

  chart.selectAll(".valueLabel")
    .data(data)
    .join("text")
    .attr("class", "valueLabel")
    .attr("x", d => x(d.coverage) + 7)
    .attr("y", d => y(d.region) + y.bandwidth() / 2)
    .attr("dominant-baseline", "middle")
    .text(d => `${d.coverage}%`);
}

// Keep this function available to other dashboard scripts.
window.updateWHORegionChart = updateWHORegionChart;
