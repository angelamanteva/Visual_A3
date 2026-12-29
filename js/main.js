// During dashboard integration, the shared filter controller should call
// window.updateWHORegionChart(sharedFilters) instead of using these controls.

const PREVIEW_REGIONS = [
  { code: "afr", label: "African Region" },
  { code: "amr", label: "Region of the Americas" },
  { code: "emr", label: "Eastern Mediterranean Region" },
  { code: "eur", label: "European Region" },
  { code: "sear", label: "South-East Asia Region" },
  { code: "wpr", label: "Western Pacific Region" }
];

async function initialisePreview() {
  const rows = await d3.csv("data/wuenic_region.csv");
  const whoRows = rows.filter(d => d.region_type.toLowerCase() === "who");
  const vaccines = [...new Set(whoRows.map(d => d.vaccine.toLowerCase()))].sort();
  const years = [...new Set(whoRows.map(d => Number(d.year)))].sort((a, b) => b - a);

  const vaccineSelect = d3.select("#vaccineFilter");
  vaccineSelect.selectAll("option").data(vaccines).join("option")
    .attr("value", d => d).text(d => d.toUpperCase());
  vaccineSelect.property("value", vaccines.includes("dtp3") ? "dtp3" : vaccines[0]);

  const yearSelect = d3.select("#yearFilter");
  yearSelect.selectAll("option").data(years).join("option")
    .attr("value", d => d).text(d => d);
  yearSelect.property("value", years.includes(2025) ? 2025 : years[0]);

  const checkboxContainer = d3.select("#regionCheckboxes");
  const regionOptions = checkboxContainer.selectAll("label")
    .data(PREVIEW_REGIONS)
    .join("label")
    .attr("class", "checkboxOption");

  regionOptions.append("input")
    .attr("type", "checkbox")
    .attr("class", "regionCheckbox")
    .attr("value", d => d.code)
    .property("checked", true);
  regionOptions.append("span").text(d => d.label);

  const allRegions = d3.select("#allRegions");
  const dropdownButton = d3.select("#regionDropdownButton");
  const dropdownMenu = d3.select("#regionDropdownMenu");
  const dropdownSummary = d3.select("#regionDropdownSummary");

  dropdownButton.on("click", () => {
    const isExpanded = dropdownButton.attr("aria-expanded") === "true";
    dropdownButton.attr("aria-expanded", String(!isExpanded));
    dropdownMenu.property("hidden", isExpanded);
  });

  // Close the dropdown when the user clicks elsewhere.
  document.addEventListener("click", event => {
    if (!document.querySelector("#regionDropdown").contains(event.target)) {
      dropdownMenu.property("hidden", true);
      dropdownButton.attr("aria-expanded", "false");
    }
  });

  function updateFromPreviewControls() {
    const selected = checkboxContainer.selectAll(".regionCheckbox:checked")
      .nodes().map(node => node.value);
    const allSelected = selected.length === PREVIEW_REGIONS.length;
    allRegions.property("checked", allSelected);

    const selectedLabels = PREVIEW_REGIONS
      .filter(region => selected.includes(region.code))
      .map(region => region.code.toUpperCase());

    dropdownSummary.text(
      allSelected ? "All Regions" :
      selected.length === 0 ? "No Regions Selected" :
      selectedLabels.join(", ")
    );

    window.updateWHORegionChart({
      vaccine: vaccineSelect.property("value"),
      year: Number(yearSelect.property("value")),
      whoRegions: allSelected ? "All Regions" : selected,
      incomeGroup: "All Groups" // Official WHO regional aggregates are not income-group filtered.
    });

    window.updateCountriesChart({
        vaccine: vaccineSelect.property("value"),
        year: Number(yearSelect.property("value")),
        whoRegions: allSelected ? "All Regions" : selected,
        incomeGroup: d3.select("#incomeFilter").property("value")
    });
  }

  allRegions.on("change", function () {
    checkboxContainer.selectAll(".regionCheckbox").property("checked", this.checked);
    updateFromPreviewControls();
  });

  checkboxContainer.selectAll(".regionCheckbox").on("change", updateFromPreviewControls);
  vaccineSelect.on("change", updateFromPreviewControls);
  yearSelect.on("change", updateFromPreviewControls);

  // Update charts when World Bank Income Group changes
  d3.select("#incomeFilter").on("change", updateFromPreviewControls);
  
  updateFromPreviewControls();
}

initialisePreview().catch(error => {
    console.error("Could not initialise the WHO regional chart:", error);

    d3.select("#whoRegionChart").text(
        "Unable to load the regional data. Please run this project through a local web server."
    );
});

// Highest 10 button
d3.select("#highest10Btn").on("click", () => {
    window.setCountryRanking("Highest 10");

    d3.select("#highest10Btn").classed("active", true);
    d3.select("#lowest10Btn").classed("active", false);
});

// Lowest 10 button
d3.select("#lowest10Btn").on("click", () => {
    window.setCountryRanking("Lowest 10");

    d3.select("#highest10Btn").classed("active", false);
    d3.select("#lowest10Btn").classed("active", true);
});
