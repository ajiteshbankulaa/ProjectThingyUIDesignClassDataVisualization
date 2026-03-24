/**
 * chart-scatter.js (Now a Likelihood Packed Bubble Chart)
 *
 * Metric: Likelihood to Accept/Commit (Cohort Avg SALT / Global Avg SALT)
 * Bubble Size/Color: Maps strictly to Likelihood % to eliminate volume biases.
 */

const ScatterChart = (() => {
  const margin = { top: 20, right: 20, bottom: 20, left: 20 };
  
  let allData = [];
  let svg, g, tooltipEl, countEl;
  let width, height;
  let forceSim = null;
  const els = {};
  
  const INCOME_BANDS = [
    { label: "< $50k", max: 50000 },
    { label: "$50k - $100k", max: 100000 },
    { label: "> $100k", max: Infinity }
  ];

  function getIncomeLevel(incomeRaw) {
    const inc = parseFloat(incomeRaw);
    for (const b of INCOME_BANDS) {
      if (inc <= b.max) return b.label;
    }
    return "Unknown";
  }

  function init(data) {
    allData = data.map(d => ({
      ...d,
      Income_Level: getIncomeLevel(d.Income),
      Has_Children: parseInt(d.Children) > 0 ? "Has Children" : "No Children"
    }));

    cacheDom();
    setupDimensions();
    populateFilters();
    bindEvents();
    render();
  }

  function cacheDom() {
    svg = d3.select("#scatterSvg");
    tooltipEl = d3.select("#tooltipScatter");
    countEl = document.getElementById("countScatter");
    
    els.priority = document.getElementById("sc-priority");
    els.industry = document.getElementById("sc-industry");
    els.factorContainer = document.getElementById("sc-factors");
    els.resetBtn = document.getElementById("sc-reset");
  }

  function setupDimensions() {
    width = 800;
    height = 700; // Increased to give the bubbles more room
    svg.attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove(); 
    g = svg.append("g");
  }

  function populateFilters() {
    fillSelect(els.priority, uniqueVals(allData, "Priority_of_Project"));
    fillSelect(els.industry, uniqueVals(allData, "Industry"));
  }

  function bindEvents() {
    [els.priority, els.industry].forEach(el => el.addEventListener("change", render));
    
    els.factorContainer.addEventListener("change", (e) => {
      const boxes = Array.from(els.factorContainer.querySelectorAll("input"));
      const checked = boxes.filter(b => b.checked);
      if (checked.length === 0) e.target.checked = true; // force 1
      else if (checked.length > 3) {
        e.target.checked = false;
        alert("Please select a maximum of 3 grouping factors strictly for readability.");
      } else render();
    });
    
    els.resetBtn.addEventListener("click", () => {
      els.priority.value = "All";
      els.industry.value = "All";
      const boxes = Array.from(els.factorContainer.querySelectorAll("input"));
      boxes.forEach(b => {
        if (b.value === "Education" || b.value === "Region") b.checked = true;
        else b.checked = false;
      });
      render();
    });
  }

  function getFiltered() {
    let data = allData;
    if (els.priority.value !== "All") data = data.filter(d => d.Priority_of_Project === els.priority.value);
    if (els.industry.value !== "All") data = data.filter(d => d.Industry === els.industry.value);
    return data;
  }

  function render() {
    const data = getFiltered();
    if (!data.length) {
      countEl.textContent = "0 volunteers";
      g.selectAll("*").remove();
      if(forceSim) forceSim.stop();
      return;
    }
    
    if(forceSim) forceSim.stop();
    g.selectAll("*").remove();

    countEl.textContent = `${data.length} volunteers`;

    // 1. Calculate Baseline Norm (Global Average SALT Hours for current filters)
    const globalSaltMean = d3.mean(data, d => d.Hrs_Week_SALT) || 1;

    // 2. Rollup Data
    const checkedBoxes = Array.from(els.factorContainer.querySelectorAll("input")).filter(b => b.checked);
    const keys = checkedBoxes.map(b => b.value);
    
    let rolled = d3.rollups(data, 
      rows => analyzeCohort(rows, globalSaltMean), 
      // dynamically group by arbitrary keys
      ...keys.map(k => d => d[k]) 
    );
    
    // flatten nested Map/Array from d3.rollups into a single array for physical simulation
    const flatCohorts = flattenRollup(rolled, keys.length - 1);
    
    // Filter out micro cohorts (less than 3 people) to avoid massive noise
    const validCohorts = flatCohorts.filter(c => c.count > 2);
    
    drawBubbles(validCohorts, keys, globalSaltMean);
  }

  function flattenRollup(rollupData, depthLeft, currentName = [], results = []) {
    if (depthLeft === 0) {
      for (const [key, val] of rollupData) {
        results.push({
          name: [...currentName, key].join(" — "),
          ...val
        });
      }
    } else {
      for (const [key, val] of rollupData) {
        flattenRollup(val, depthLeft - 1, [...currentName, key], results);
      }
    }
    return results;
  }
  
  function analyzeCohort(rows, globalSaltMean) {
    const cohortAvg = d3.mean(rows, d => d.Hrs_Week_SALT);
    return {
      count: rows.length,
      avgSalt: cohortAvg,
      avgJob: d3.mean(rows, d => d.Hrs_Week_Job),
      likelihood: (cohortAvg / globalSaltMean) // 1.0 = Normal, > 1.0 = Highly Likely
    };
  }

  function drawBubbles(cohorts, keys, globalMean) {
    // Radius Scale: Sized by strictly "Likelihood to Contribute"
    const rScale = d3.scaleSqrt()
      .domain([0, d3.max(cohorts, d => d.likelihood)])
      .range([10, 60]); 
      
    // Color Scale: Diverging from Red (Lazy) -> White (Normal) -> Green (Committed)
    const colorScale = d3.scaleDiverging()
      .domain([0.5, 1.0, 1.5]) // <50% norm to >150% norm
      .interpolator(d3.interpolateRdYlGn)
      .clamp(true);

    const nodes = cohorts.map(d => ({
      ...d,
      r: rScale(d.likelihood),
      x: width / 2 + (Math.random() - 0.5) * 50,
      y: height / 2 + (Math.random() - 0.5) * 50
    }));

    const nodeG = g.selectAll(".node")
      .data(nodes)
      .join("g")
      .attr("class", "node")
      .style("cursor", "crosshair")
      .on("mousemove", (event, d) => showTooltip(event, d, globalMean))
      .on("mouseleave", hideTooltip);

    const circles = nodeG.append("circle")
      .attr("r", d => d.r)
      .attr("fill", d => colorScale(d.likelihood))
      .attr("stroke", "#334155")
      .attr("stroke-width", 1);
      
    // Labels for big enough bubbles
    nodeG.append("text")
      .text(d => {
        const maxChars = Math.max(5, Math.floor(d.r / 2.5));
        return d.name.length > maxChars ? d.name.substring(0, maxChars - 1) + "…" : d.name;
      })
      .style("text-anchor", "middle")
      .style("font-size", d => Math.min(d.r / 3, 11) + "px")
      .style("font-weight", 700)
      .style("fill", "#0f172a")
      .style("pointer-events", "none")
      .attr("dy", "-0.2em")
      .style("display", d => d.r < 25 ? "none" : "block");

    nodeG.append("text")
      .text(d => `${Math.round(d.likelihood * 100)}%`)
      .style("text-anchor", "middle")
      .style("font-size", d => Math.min(d.r / 3.5, 9) + "px")
      .style("font-weight", 600)
      .style("fill", "#334155")
      .style("pointer-events", "none")
      .attr("dy", "1.0em")
      .style("display", d => d.r < 25 ? "none" : "block");

    // Sort Horizontally by Overrepresentation %
    const forceXScale = d3.scaleLinear()
      .domain([0, d3.max(cohorts, d => d.likelihood)])
      .range([120, width - 120]);

    // Force Simulation to pack them organically, mapping them to the horizontal scale
    forceSim = d3.forceSimulation(nodes)
      .force("charge", d3.forceManyBody().strength(-3)) // slight repulsion
      .force("collide", d3.forceCollide().radius(d => d.r + 4).iterations(3)) // more padding
      .force("x", d3.forceX(d => forceXScale(d.likelihood)).strength(1.5)) // Strongly pull to their likelihood rank
      .force("y", d3.forceY(height / 2 + 60).strength(0.1)) // Gently pull towards vertical center
      .on("tick", () => {
        // Enforce bounding box so bubbles never leave the drawn SVG
        nodes.forEach(d => {
          d.x = Math.max(d.r + 2, Math.min(width - d.r - 2, d.x));
          d.y = Math.max(d.r + 2, Math.min(height - d.r - 2, d.y));
          
          // Strictly repel from top-left legend area (width 300, height 120)
          if (d.x < 300 + d.r && d.y < 130 + d.r) {
            d.x += 5; // forcefully push right
            d.y += 5; // forcefully push down
          }
        });

        circles
          .attr("cx", d => d.x)
          .attr("cy", d => d.y);
        nodeG.selectAll("text")
          .attr("x", d => d.x)
          .attr("y", d => d.y);
      });
      
    // Visual Encodings Legend
    const legG = g.append("g").attr("transform", `translate(10, 20)`);
    legG.append("text").attr("x", 0).attr("y", 0).style("font-size", 11).style("fill", "#334155").style("font-weight", 600).text("Bubble Size = Overrepresentation %");
    
    legG.append("text").attr("x", 0).attr("y", 20).style("font-size", 11).style("fill", "#334155").style("font-weight", 600).text("Color Meaning:");
    
    // Red (Below)
    legG.append("rect").attr("x", 0).attr("y", 28).attr("width", 12).attr("height", 12).attr("fill", "#ef4444").attr("rx", 2);
    legG.append("text").attr("x", 18).attr("y", 38).style("font-size", 11).style("fill", "#475569").text("Underrepresented (<100%)");
    
    // Yellow (Near)
    legG.append("rect").attr("x", 0).attr("y", 46).attr("width", 12).attr("height", 12).attr("fill", "#fcd34d").attr("rx", 2);
    legG.append("text").attr("x", 18).attr("y", 56).style("font-size", 11).style("fill", "#475569").text("Average (100%)");
    
    // Green (Above)
    legG.append("rect").attr("x", 0).attr("y", 64).attr("width", 12).attr("height", 12).attr("fill", "#10b981").attr("rx", 2);
    legG.append("text").attr("x", 18).attr("y", 74).style("font-size", 11).style("fill", "#475569").text("Overrepresented (>100%)");
  }

  function showTooltip(event, d, globalMean) {
    const isHigh = d.likelihood >= 1;
    const lColor = isHigh ? '#10b981' : '#ef4444'; 
    const lWord = isHigh ? 'Overrepresented' : 'Underrepresented';

    tooltipEl.style("opacity", 1)
      .html(`
        <div class="tt-header">${d.name}</div>
        <div class="tt-row"><span>Cohort Size</span><strong>${d.count} vols</strong></div>
        <div class="tt-section" style="margin-top: 8px; border-top: 1px solid var(--border); padding-top: 4px; font-weight: 600;">Representation</div>
        <div class="tt-row" style="color:${lColor};"><span>Metric</span><strong>${(d.likelihood * 100).toFixed(0)}%</strong></div>
        <div class="tt-row" style="font-size:10px; color:var(--text-muted);"><span>Diagnosis:</span><strong>${lWord}</strong></div>
      `)
      .style("left", `${event.pageX + 16}px`)
      .style("top", `${event.pageY - 12}px`);
  }

  function hideTooltip() {
    tooltipEl.style("opacity", 0);
  }

  return { init, render };
})();
