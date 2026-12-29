import { showTooltip, hideTooltip } from "./tooltip.js";
// The vaccines i chose to show, each with a fixed colour and a readable name
const VACCINES = [
  { code: "DTP3",  name: "Diphtheria-tetanus-pertussis, dose 3", color: "#257de0" },
  { code: "MCV1",  name: "Measles, dose 1",                      color: "#f47230" },
  { code: "MCV2",  name: "Measles, dose 2",                      color: "#00b894" },
  { code: "PCVC",  name: "Pneumococcal, final dose",             color: "#f2a600" },
  { code: "ROTAC", name: "Rotavirus, final dose",                color: "#ee7fac" }
];

export function createLineChart(container, legendContainer, data) {
  const width = 860;
  const height = 400;
  const margin = { top: 16, right: 64, bottom: 48, left: 56 };

  const svg = d3.select(container)
    .append("svg")
    .attr("viewBox", [0, 0, width, height]);

  // translate data values into pixel positions
  const x = d3.scaleLinear()
    .domain([1980, 2025])
    .range([margin.left, width - margin.right]);

  const y = d3.scaleLinear()
    .domain([0, 100])
    .range([height - margin.bottom, margin.top]);

  // grid lines
  svg.append("g")
    .attr("class", "grid")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5)
      .tickSize(-(width - margin.left - margin.right))
      .tickFormat(""));

  // axes: format "d" writes 1980 instead of 1,980
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(10).tickFormat(d3.format("d")));

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5).tickFormat(d => `${d}%`));

  // axis titles
  svg.append("text")
    .attr("x", (margin.left + width - margin.right) / 2)
    .attr("y", height - 8)
    .attr("text-anchor", "middle")
    .text("Year");

  svg.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -(margin.top + height - margin.bottom) / 2)
    .attr("y", 14)
    .attr("text-anchor", "middle")
    .text("Vaccination coverage (% of target group)");

  // one list of points per vaccine.
  // Missing years get coverage = null, so the line breaks instead of guessing.
  const series = VACCINES.map(vaccine => {
    const rows = data.filter(d => d.vaccine === vaccine.code);
    const byYear = new Map(rows.map(d => [d.year, d.coverage]));
    const values = d3.range(1980, 2026).map(year => ({
      year,
      coverage: byYear.get(year) ?? null
    }));
    return { ...vaccine, values };
  });

  // lines: one path per vaccine
  const line = d3.line()
    .defined(d => d.coverage !== null)
    .x(d => x(d.year))
    .y(d => y(d.coverage));

  const paths = svg.append("g")
    .selectAll("path")
    .data(series)
    .join("path")
    .attr("fill", "none")
    .attr("stroke", d => d.color)
    .attr("stroke-width", 2)
    .attr("d", d => line(d.values));

  // end labels: write the vaccine code next to the end of its line
  const labelData = [];

  for (const vaccine of series) {
    // Keep only the years that have a value
    const points = vaccine.values.filter(v => v.coverage !== null);

    // No data at all, skip vaccine
    if (points.length === 0) continue;

    // The last point is where the line ends
    const last = points[points.length - 1];

    labelData.push({
      code: vaccine.code,
      x: x(last.year) + 8,
      y: y(last.coverage)
    });
  }

  // Sort the labels from top to bottom
  labelData.sort((a, b) => a.y - b.y);

  // If a label is too close to the one above it, move it down
  for (let i = 1; i < labelData.length; i++) {
    const above = labelData[i - 1];
    const current = labelData[i];

    if (current.y < above.y + 14) {
      current.y = above.y + 14;
    }
  }

  const labels = svg.append("g")
    .selectAll("text")
    .data(labelData)
    .join("text")
    .attr("x", d => d.x)
    .attr("y", d => d.y)
    .attr("dy", "0.35em")
    .text(d => d.code);

  // legend: one button per vaccine
  let highlighted = null;

  const buttons = d3.select(legendContainer)
    .selectAll("button")
    .data(series)
    .join("button")
    .attr("type", "button")
    .attr("aria-pressed", "false")
    .on("click", (event, d) => {
      highlighted = highlighted === d.code ? null : d.code;
      updateHighlight();
    });

  buttons.append("span").attr("class", "swatch").style("background", d => d.color);
  buttons.append("span").text(d => `${d.code}: ${d.name}`);

  // highlight: fade every line except the chosen one
  function updateHighlight() {
    paths
      .attr("opacity", d => highlighted === null || d.code === highlighted ? 1 : 0.15)
      .attr("stroke-width", d => d.code === highlighted ? 3.5 : 2);
    labels.attr("opacity", d => highlighted === null || d.code === highlighted ? 1 : 0.25);
    buttons.attr("aria-pressed", d => String(d.code === highlighted));
  }


  // hover: show the values of the year under the mouse
  const hover = svg.append("g");

  function showYear(event) {
    // Turn the mouse position into a year
    const mouseX = d3.pointer(event)[0];
    let year = Math.round(x.invert(mouseX));
    if (year < 1980) year = 1980;
    if (year > 2025) year = 2025;

    // Remove the old line and dots, then draw the new vertical line
    hover.selectAll("*").remove();
    hover.append("line")
      .attr("x1", x(year))
      .attr("x2", x(year))
      .attr("y1", margin.top)
      .attr("y2", height - margin.bottom)
      .attr("stroke", "#9aa5b1");

    // Start the tooltip text with the year, then add one row per vaccine
    let html = `<strong>${year}</strong>`;

    for (const vaccine of series) {
      // If one vaccine is highlighted, skip the others
      if (highlighted !== null && vaccine.code !== highlighted) continue;

      const point = vaccine.values.find(v => v.year === year);
      let text = "no data";

      if (point.coverage !== null) {
        text = point.coverage + "%";

        hover.append("circle")
          .attr("cx", x(year))
          .attr("cy", y(point.coverage))
          .attr("r", 4)
          .attr("fill", vaccine.color);
      }

      html += `<br><span class="dot" style="background:${vaccine.color}"></span>${vaccine.code}: ${text}`;
    }

    showTooltip(event, html);
  }

  function hideYear() {
    hover.selectAll("*").remove();
    hideTooltip();
  }

  // mouse area: an invisible rectangle over the chart that notices the mouse.
  svg.append("rect")
    .attr("x", margin.left - 10)
    .attr("y", margin.top)
    .attr("width", width - margin.left - margin.right + 20)
    .attr("height", height - margin.top - margin.bottom)
    .attr("fill", "transparent")
    .on("mousemove", showYear)
    .on("mouseleave", hideYear);
}