// Universal tooltip box 
const box = d3.select("body")
  .append("div")
  .attr("class", "tooltip");

export function showTooltip(event, html) {
  box.html(html).style("display", "block");

  const boxWidth = box.node().offsetWidth;
  const boxHeight = box.node().offsetHeight;

  let left = event.clientX + 16;

  
  if (event.clientX > window.innerWidth / 2) {
    left = event.clientX - boxWidth - 16;
  }

  box.style("left", left + "px");
  box.style("top", event.clientY - boxHeight / 2 + "px");
}

export function hideTooltip() {
  box.style("display", "none");
}