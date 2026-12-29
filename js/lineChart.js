import { showTooltip, hideTooltip } from "./tooltip.js";

// The vaccines shown, each with a fixed colour and a readable name
const VACCINES = [
  { code: "DTP3",  name: "Diphtheria-tetanus-pertussis, dose 3", color: "#257de0" },
  { code: "MCV1",  name: "Measles, dose 1",                      color: "#f47230" },
  { code: "MCV2",  name: "Measles, dose 2",                      color: "#00b894" },
  { code: "PCVC",  name: "Pneumococcal, final dose",             color: "#f2a600" },
  { code: "ROTAC", name: "Rotavirus, final dose",                color: "#ee7fac" }
];

export function createLineChart(container, legendContainer, coverage, regional) {
  const width = 860;
  const height = 400;
  const margin = { top: 28, right: 64, bottom: 48, left: 64 };

  const svg = d3.select(container)
    .append("svg")
    .attr("viewBox", [0, 0, width, height]);

  // scales: translate data values into pixel positions
  const x = d3.scaleLinear()
    .domain([1980, 2025])
    .range([margin.left, width - margin.right]);

  const y = d3.scaleLinear()
    .domain([0, 100])
    .range([height - margin.bottom, margin.top]);

  // COVID-19 period: a light band behind the lines
  svg.append("rect")
    .attr("x", x(2019.5))
    .attr("y", margin.top)
    .attr("width", x(2021.5) - x(2019.5))
    .attr("height", height - margin.top - margin.bottom)
    .attr("fill", "#eceff2");

  svg.append("text")
    .attr("x", x(2020.5))
    .attr("y", margin.top - 8)
    .attr("text-anchor", "middle")
    .text("COVID-19");

  // Grid lines
  svg.append("g")
    .attr("class", "grid")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5)
      .tickSize(-(width - margin.left - margin.right))
      .tickFormat(""));

  // Axes: format "d" writes 1980 instead of 1,980
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(10).tickFormat(d3.format("d")));

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5).tickFormat(d => `${d}%`));

  // Target: a dashed line at 90%
  svg.append("line")
    .attr("x1", margin.left)
    .attr("x2", width - margin.right)
    .attr("y1", y(90))
    .attr("y2", y(90))
    .attr("stroke", "#52606d")
    .attr("stroke-dasharray", "5 4");

  svg.append("text")
    .attr("x", margin.left - 9)
    .attr("y", y(90))
    .attr("dy", "0.35em")
    .attr("text-anchor", "end")
    .text("Target");

  // Axis titles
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

  // Lines and labels: create them empty, draw() fills them in
  const paths = svg.append("g")
    .selectAll("path")
    .data(VACCINES)
    .join("path")
    .attr("fill", "none")
    .attr("stroke", d => d.color);

  const labelGroup = svg.append("g");

  // The data shown right now: one entry per vaccine
  let series = [];

  // Load the numbers of one country (or the world) into "series"
  function loadSeries(place) {
    let rows;

    if (place === "World") {
      rows = regional.filter(d => d.region === "World");
    } else {
      rows = coverage.filter(d => d.iso3 === place);
    }

    series = [];

    for (const vaccine of VACCINES) {
      const values = [];

      for (let year = 1980; year <= 2025; year++) {
        const row = rows.find(d => d.vaccine === vaccine.code && d.year === year);

        // A missing year becomes null, so the line has a gap there
        if (row) {
          values.push({ year: year, coverage: row.coverage });
        } else {
          values.push({ year: year, coverage: null });
        }
      }

      series.push({ code: vaccine.code, name: vaccine.name, color: vaccine.color, values: values });
    }
  }

  // Draw the lines, labels and legend text for the current series
  function draw() {
    // Lines
    const line = d3.line()
      .defined(d => d.coverage !== null)
      .x(d => x(d.year))
      .y(d => y(d.coverage));

    paths.data(series).attr("d", d => line(d.values));

    // Labels: find where each line ends
    const labelData = [];
    const withoutData = [];

    for (const vaccine of series) {
      const points = vaccine.values.filter(v => v.coverage !== null);

      // This country has no data for this vaccine
      if (points.length === 0) {
        withoutData.push(vaccine.code);
        continue;
      }

      const last = points[points.length - 1];
      labelData.push({
        code: vaccine.code,
        x: x(last.year) + 8,
        y: y(last.coverage)
      });
    }

    // Labels: sort from top to bottom, move down if too close
    labelData.sort((a, b) => a.y - b.y);

    for (let i = 1; i < labelData.length; i++) {
      const above = labelData[i - 1];
      const current = labelData[i];

      if (current.y < above.y + 14) {
        current.y = above.y + 14;
      }
    }

    labelGroup.selectAll("text")
      .data(labelData)
      .join("text")
      .attr("x", d => d.x)
      .attr("y", d => d.y)
      .attr("dy", "0.35em")
      .text(d => d.code);

    // Legend: say so if a vaccine has no data here
    buttonText.text(d => {
      if (withoutData.includes(d.code)) return `${d.code}: no data`;
      return `${d.code}: ${d.name}`;
    });

    updateHighlight();
  }

  // Legend: one button per vaccine
  let highlighted = null;

  const buttons = d3.select(legendContainer)
    .selectAll("button")
    .data(VACCINES)
    .join("button")
    .attr("type", "button")
    .attr("aria-pressed", "false")
    .on("click", (event, d) => {
      highlighted = highlighted === d.code ? null : d.code;
      updateHighlight();
    });

  buttons.append("span").attr("class", "swatch").style("background", d => d.color);
  const buttonText = buttons.append("span");

  // Highlight: fade every line except the chosen one
  function updateHighlight() {
    paths
      .attr("opacity", d => highlighted === null || d.code === highlighted ? 1 : 0.15)
      .attr("stroke-width", d => d.code === highlighted ? 3.5 : 2);
    labelGroup.selectAll("text")
      .attr("opacity", d => highlighted === null || d.code === highlighted ? 1 : 0.25);
    buttons.attr("aria-pressed", d => String(d.code === highlighted));
  }

  // Hover: show the values of the year under the mouse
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

  // Mouse area: an invisible rectangle over the chart that notices the mouse
  svg.append("rect")
    .attr("x", margin.left - 10)
    .attr("y", margin.top)
    .attr("width", width - margin.left - margin.right + 20)
    .attr("height", height - margin.top - margin.bottom)
    .attr("fill", "transparent")
    .on("mousemove", showYear)
    .on("mouseleave", hideYear);

  // Show a country, for example "AUT", or "World"
  function showPlace(place) {
    loadSeries(place);
    draw();
  }

  showPlace("World");

  // Give this function to main.js, so the dropdown (and later the map) can use it
  return showPlace;
}