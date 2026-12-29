const countryDataPath = "data/wuenic_country.csv";

let countryData = [];
let currentCountryFilters ={
    vaccine: "dtp3",
    year: 2025,
    incomeGroup: "All Groups",
    whoRegions: "All Regions"
};

let currentRanking = "Highest 10";

//load country data
async function loadCountryData() {
    if (countryData.length > 0) {
        return countryData;
    }

    // Load the country data from the CSV file and parse it into an array of objects.
    countryData = await d3.csv(countryDataPath, d => ({
        country: d.country,
        iso3c: d.iso3c,
        vaccine: d.vaccine,
        year: Number(d.year),
        coverage: Number(d.coverage),
        who: d.who,
        worldBank: d.world_bank.toLowerCase()
    }));

    return countryData;
}

//update chart based on selected filters
async function updateCountriesChart(filters = {}) {
    currentCountryFilters = {
        ...currentCountryFilters, //using a spread syntax to copy existing filters
        ...filters
    };

    const data = await loadCountryData();

    const vaccine = String(currentCountryFilters.vaccine).toLowerCase();
    const year = Number(currentCountryFilters.year);
    const selectedIncomeGroup = currentCountryFilters.incomeGroup;
    const selectedRegions = currentCountryFilters.whoRegions;

    let filteredData = data.filter(d =>
        d.vaccine === vaccine &&
        d.year === year
    );

    //Apply WHO region filter
    if (selectedRegions !== "All Regions") {
        const regions = Array.isArray(selectedRegions)
            ? selectedRegions.map(region => String(region))
            : [String(selectedRegions)];

        filteredData = filteredData.filter(d =>
            regions.includes(d.who)
        );
    }

    // Apply World Bank income group filter
    if (selectedIncomeGroup !== "All Groups") {
        filteredData = filteredData.filter(d =>
            d.worldBank === selectedIncomeGroup.toLowerCase()
        );
    }

    //sort countries by vaccination coverage
    filteredData.sort((a, b) => {
        if (currentRanking === "Highest 10") {
            return b.coverage - a.coverage;
        }
        
        return a.coverage - b.coverage || 
            a.country.localeCompare(b.country);
    });

    //select top 10 or bottom 10 countries based on ranking
    const chartData = filteredData.slice(0, 10);

    drawCountriesChart(chartData);
}

//draw the lollipop chart using D3.js
function drawCountriesChart(data) {
    const container =d3.select("#countriesChart");
    container.selectAll("*").remove();

    const contaierNode = container.node();

    if (!contaierNode) {
        console.error("Countries chart container not found");
        return;
    }
    
    if (data.length === 0) {
        container.append("p")
            .attr("class", "emptyChartMessage")
            .text("No data available for the selected filters.");
        return;
    }

    const margin = { top: 20, right: 45, bottom: 45, left: 190 };

    const width = Math.max(contaierNode.clientWidth,500);
    const height = 420;

    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    const svg = container.append("svg")
        .attr("width", width)
        .attr("height", height);

    const chart = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    // x axis scale
    const x = d3.scaleLinear()
        .domain([0, 100])
        .range([0, chartWidth]);
    
    // y axis scale
    const y = d3.scaleBand()
        .domain(data.map(d => d.country))
        .range([0, chartHeight])
        .padding(0.45);
    
    // x axis
        chart.append("g")
            .attr("transform", `translate(0,${chartHeight})`)
            .call(
                d3.axisBottom(x)
                .ticks(5)
                    .tickFormat(d => `${d}%`)
            );
    // X-axis label
        chart.append("text")
            .attr("class", "axisLabel")
            .attr("x", chartWidth / 2)
            .attr("y", chartHeight + 40)
            .attr("text-anchor", "middle")
            .text("Vaccination Coverage (%)");    

    // y axis
    chart.append("g")
        .attr("class", "countryAxis")
        .call(d3.axisLeft(y))
        .selectAll("text")
        .style("font-size", "12px");

    // Y-axis label
    chart.append("text")
        .attr("class", "axisLabel")
        .attr("transform", "rotate(-90)")
        .attr("x", -chartHeight / 2)
        .attr("y", -margin.left + 20)
        .attr("text-anchor", "middle")
        .text("Country");
    
    //lolipop stems
    chart.selectAll(".lollipopstem")
        .data(data)
        .enter()
        .append("line")
        .attr("class", "lollipopstem")
        .attr("x1", 0)
        .attr("x2", d => x(d.coverage))
        .attr("y1", d => y(d.country) + y.bandwidth() / 2)
        .attr("y2", d => y(d.country) + y.bandwidth() / 2)

    //lollipop dots
    chart.selectAll(".lollipopdot")
        .data(data)
        .enter()
        .append("circle")
        .attr("class", "lollipopdot")
        .attr("cx", d => x(d.coverage))
        .attr("cy", d => y(d.country) + y.bandwidth() / 2)
        .attr("r", 6)
        
    // coverage labels
    chart.selectAll(".coverageLabel")
        .data(data)
        .enter()
        .append("text")
        .attr("class", "coverageLabel")
        .attr("x", d => x(d.coverage) + 10)
        .attr("y", d => y(d.country) + y.bandwidth() / 2)
        .attr("dominant-baseline", "middle")
        .text(d => `${d.coverage}%`);
}
        
// switch between highest and lowest ranking 10 countries
function setCountryRanking(ranking) {
    currentRanking = ranking;
    updateCountriesChart();
}

// make chart functions accessible from main.js
window.updateCountriesChart = updateCountriesChart;
window.setCountryRanking = setCountryRanking;