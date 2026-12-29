# Visual A3 – WHO Regional Vaccination Coverage Chart

A standalone vanilla HTML, CSS, JavaScript and D3.js implementation of the **Average Vaccination Coverage by WHO Region** chart.

## Run locally

Because the chart loads a CSV file with `fetch` through D3, run it using a local web server rather than opening `index.html` directly.

For example, from this folder:

```bash
python -m http.server 8000
```

Then open http://localhost:8000 in your browser.

## Files

- `index.html` – standalone preview page
- `css/style.css` – chart and page styling
- `js/whoRegionChart.js` – reusable chart component
- `js/main.js` – temporary controls for testing the component
- `data/wuenic_region.csv` – rows from the WUENIC `region` sheet where `region_type` is `who`

## Dashboard integration

The chart exposes this function globally:

```js
window.updateWHORegionChart({
  vaccine: "dtp3",
  year: 2025,
  whoRegions: "All Regions", // or an array, e.g. ["afr", "eur"]
  incomeGroup: "All Groups" // intentionally not applied to official WHO regional estimates
});
```

When the shared dashboard filters change, call `window.updateWHORegionChart(sharedFilters)`.
The preview controls in `main.js` are only for standalone testing and can be removed or replaced during integration.

## Data handling note

This chart uses the official WHO regional aggregate records from the `region` sheet (`region_type = who`). It does not calculate regional coverage by averaging country-level records. The World Bank income-group filter is therefore not applied to this chart.
