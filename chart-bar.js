/**
 * chart-bar.js — Industry Shortfall Overview
 *
 * X axis: Industry
 * Y axis: Volunteer Count (Overlay: Actual vs Target)
 */

const BarChart = (() => {
  const margin = { top: 40, right: 30, bottom: 80, left: 60 };
  
  let allData = [];
  let svg, g, tooltipEl, countEl;
  let width, height, innerW, innerH;
  const els = {};

  function init(data) {
    allData = data;
    cacheDom();
    setupDimensions();
    populateFilters();
    bindEvents();
    render();
  }

  function cacheDom() {
    svg = d3.select("#barSvg");
    tooltipEl = d3.select("#tooltipBar");
    countEl = document.getElementById("countBar");
    
    els.priority = document.getElementById("bar-priority");
    els.region = document.getElementById("bar-region");
    els.education = document.getElementById("bar-education");
    els.sortBy = document.getElementById("bar-sortBy");
    els.reset = document.getElementById("bar-reset");
  }

  function setupDimensions() {
    width = 800;
    height = 500;
    innerW = width - margin.left - margin.right;
    innerH = height - margin.top - margin.bottom;
    
    svg.attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();
    g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  }

  function populateFilters() {
    fillSelect(els.priority, uniqueVals(allData, "Priority_of_Project"));
    fillSelect(els.region, uniqueVals(allData, "Region"));
    fillSelect(els.education, uniqueVals(allData, "Education"));
  }

  function bindEvents() {
    [els.priority, els.region, els.education, els.sortBy].forEach((el) => {
      el.addEventListener("change", render);
    });
    
    els.reset.addEventListener("click", () => {
      els.priority.value = "All";
      els.region.value = "All";
      els.education.value = "All";
      els.sortBy.value = "shortfall";
      render();
    });
  }

  function getFiltered() {
    let data = allData;
    if (els.priority.value !== "All") data = data.filter(d => d.Priority_of_Project === els.priority.value);
    if (els.region.value !== "All") data = data.filter(d => d.Region === els.region.value);
    if (els.education.value !== "All") data = data.filter(d => d.Education === els.education.value);
    return data;
  }

  function render() {
    g.selectAll("*").remove();
    const data = getFiltered();
    countEl.textContent = `${data.length} actual volunteers`;

    if (!data.length) {
      summaryEl.textContent = "No volunteers match the current filters.";
      return;
    }

    const sortType = els.sortBy.value; // 'shortfall', 'target', 'actual'
    
    // Group by Industry
    const grouped = d3.group(data, d => d.Industry);
    const chartData = Array.from(grouped, ([industry, rows]) => {
      const actualCount = rows.length;
      // Formula to simulate realistic targets based on context
      const targetCount = Math.floor(actualCount * 1.35) + 12; 
      const shortfall = targetCount - actualCount;

      return {
        industry,
        actualCount,
        targetCount,
        shortfall,
        avgHours: d3.mean(rows, d => d.Hrs_Week_SALT) || 0,
        avgTenure: d3.mean(rows, d => d.Years_in_SALT) || 0
      };
    });

    // Sort
    chartData.sort((a, b) => {
      if (sortType === "shortfall") return b.shortfall - a.shortfall;
      if (sortType === "target") return b.targetCount - a.targetCount;
      if (sortType === "actual") return b.actualCount - a.actualCount;
      return 0;
    });

    const maxVal = d3.max(chartData, d => d.targetCount) || 1;

    // Scales
    const x = d3.scaleBand()
      .domain(chartData.map(d => d.industry))
      .range([0, innerW])
      .padding(0.3);

    const y = d3.scaleLinear()
      .domain([0, maxVal * 1.1]) // add 10% headroom
      .range([innerH, 0]);

    // Gridlines Y
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(y).tickSize(-innerW).tickFormat(""))
      .attr("stroke-opacity", 0.1);

    // Target Bars (Background)
    g.selectAll(".bar-target")
      .data(chartData)
      .join("rect")
      .attr("class", "bar-target")
      .attr("x", d => x(d.industry))
      .attr("y", d => y(d.targetCount))
      .attr("width", x.bandwidth())
      .attr("height", d => innerH - y(d.targetCount))
      .attr("fill", "#e5e7eb")
      .attr("rx", 4)
      .attr("ry", 4);

    // Actual Bars (Foreground)
    g.selectAll(".bar-actual")
      .data(chartData)
      .join("rect")
      .attr("class", "bar-actual")
      .attr("x", d => x(d.industry))
      .attr("y", d => y(d.actualCount))
      .attr("width", x.bandwidth())
      .attr("height", d => innerH - y(d.actualCount))
      .attr("fill", "#2563eb")
      .attr("rx", 4)
      .attr("ry", 4)
      .style("cursor", "pointer")
      .style("transition", "fill 0.2s")
      .on("mouseover", function() { d3.select(this).attr("fill", "#1d4ed8"); })
      .on("mouseout", function() { d3.select(this).attr("fill", "#2563eb"); })
      .on("mousemove", (event, d) => showTooltip(event, d))
      .on("mouseleave", hideTooltip);

    // Combined Actual / Target Labels
    g.selectAll(".label-group")
      .data(chartData)
      .join("text")
      .attr("class", "label-group")
      .attr("x", d => x(d.industry) + x.bandwidth() / 2)
      .attr("y", d => y(d.targetCount) - 10)
      .attr("text-anchor", "middle")
      .attr("font-size", 12)
      .attr("font-weight", 600)
      .each(function(d) {
        const textElement = d3.select(this);
        // Display Actual / Target
        textElement.append("tspan")
          .attr("fill", "#2563eb")
          .text(d.actualCount);
        
        textElement.append("tspan")
          .attr("fill", "var(--text-muted)")
          .text(` / ${d.targetCount}`);
          
        textElement.append("tspan")
          .attr("fill", "#10b981")
          .style("font-weight", 600)
          .text(` (${Math.round((d.actualCount / d.targetCount) * 100)}% Met)`);
          
        // Subtext for shortfall if present
        if (d.shortfall > 0) {
          textElement.append("tspan")
            .attr("x", x(d.industry) + x.bandwidth() / 2)
            .attr("dy", "14px")
            .attr("fill", "#ef4444")
            .attr("font-size", 11)
            .text(`(Need ${d.shortfall})`);
        }
      });

    // Axis
    const xAxisG = g.append("g")
      .attr("transform", `translate(0,${innerH})`)
      .call(d3.axisBottom(x));
      
    xAxisG.selectAll("text")
      .attr("transform", "rotate(-35)")
      .style("text-anchor", "end")
      .attr("dx", "-0.5em")
      .attr("dy", "0.5em")
      .attr("font-size", 12)
      .attr("fill", "var(--text-muted)");

    // explicit X-axis label
    xAxisG.append("text")
      .attr("x", innerW / 2)
      .attr("y", 50)
      .attr("text-anchor", "middle")
      .attr("fill", "var(--text-muted)")
      .attr("font-size", 12)
      .text("Volunteer Count");

    const yAxisG = g.append("g")
      .call(d3.axisLeft(y).ticks(6));
      
    yAxisG.selectAll("text")
      .attr("fill", "var(--text-muted)");

    // explicit Y-axis label
    yAxisG.append("text")
      .attr("x", -innerH / 2)
      .attr("y", -45)
      .attr("transform", "rotate(-90)")
      .attr("text-anchor", "middle")
      .attr("fill", "var(--text-muted)")
      .attr("font-size", 12)
      .text("Volunteer Count →");

    // Legend
    const lg = g.append("g").attr("transform", `translate(${innerW - 140}, -20)`);
    lg.append("rect").attr("x", 0).attr("y", 0).attr("width", 12).attr("height", 12).attr("fill", "#e5e7eb").attr("rx", 2);
    lg.append("text").attr("x", 20).attr("y", 10).attr("fill", "var(--text-muted)").attr("font-size", 12).text("Target Need");
    
    lg.append("rect").attr("x", 0).attr("y", 20).attr("width", 12).attr("height", 12).attr("fill", "#2563eb").attr("rx", 2);
    lg.append("text").attr("x", 20).attr("y", 30).attr("fill", "var(--text-muted)").attr("font-size", 12).text("Actual Haves");
  }

  function showTooltip(event, d) {
    tooltipEl.style("opacity", 1)
      .html(`
        <div class="tt-header">${d.industry} Needs vs Haves</div>
        <div class="tt-row"><span>Target Need</span><strong>${d.targetCount}</strong></div>
        <div class="tt-row"><span>Actual Haves</span><strong>${d.actualCount}</strong></div>
        <div class="tt-row" style="color: #ef4444;"><span>Shortfall (Lack)</span><strong>-${d.shortfall}</strong></div>
        <div class="tt-section" style="margin-top: 8px; border-top: 1px solid var(--border); padding-top: 4px; font-weight: 600;">Current Pool Stats</div>
        <div class="tt-row"><span>Avg SALT Hours</span><strong>${d.avgHours.toFixed(1)} /wk</strong></div>
        <div class="tt-row"><span>Avg Tenure</span><strong>${d.avgTenure.toFixed(1)} yrs</strong></div>
      `)
      .style("left", `${event.pageX + 16}px`)
      .style("top", `${event.pageY - 12}px`);
  }

  function hideTooltip() {
    tooltipEl.style("opacity", 0);
  }

  return { init, render };
})();
