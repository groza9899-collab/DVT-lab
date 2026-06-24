// ============================================================
// MENTAL HEALTH IN TECH — D3.js DASHBOARD  (v2 FINAL)
// OSMI Survey 2014
// Charts: 6 charts — Country Bar, Dual Donut, Grouped Bar,
//         Vertical Bar, Employer Bar, Heatmap
// ============================================================

// ── DATA ─────────────────────────────────────────────────────

const countryData = [
  { country: "United States",  treatment: 50.2, respondents: 751 },
  { country: "United Kingdom", treatment: 48.1, respondents: 185 },
  { country: "Canada",         treatment: 52.8, respondents: 72  },
  { country: "Germany",        treatment: 32.1, respondents: 53  },
  { country: "Netherlands",    treatment: 38.8, respondents: 49  },
  { country: "Australia",      treatment: 41.2, respondents: 34  },
  { country: "Ireland",        treatment: 46.7, respondents: 30  },
  { country: "India",          treatment: 44.0, respondents: 25  }
];

const familyHistoryData = [
  { group: "Has Family History", treatment: 70.7, noTreatment: 29.3, count: 456,  color: "#7c3aed" },
  { group: "No Family History",  treatment: 35.2, noTreatment: 64.8, count: 803,  color: "#0d9488" }
];

const genderInterferenceData = [
  { level: "Never",     female: 38.2, male: 28.5 },
  { level: "Rarely",    female: 50.1, male: 40.3 },
  { level: "Sometimes", female: 62.4, male: 52.8 },
  { level: "Often",     female: 71.3, male: 61.9 },
  { level: "Always",    female: 82.1, male: 74.6 }
];

const workInterferenceData = [
  { level: "Never",     pct: 15.2, color: "#0d9488" },
  { level: "Rarely",    pct: 19.8, color: "#0284c7" },
  { level: "Sometimes", pct: 32.4, color: "#d97706" },
  { level: "Often",     pct: 21.0, color: "#ea580c" },
  { level: "Always",    pct: 11.6, color: "#dc2626" }
];

const employerData = [
  { metric: "MH Benefits Provided",  yes: 34.4, color: "#7c3aed" },
  { metric: "Anonymity Protected",    yes: 31.9, color: "#db2777" },
  { metric: "Care Options Known",     yes: 28.5, color: "#d97706" },
  { metric: "MH Taken Seriously",     yes: 27.4, color: "#6366f1" },
  { metric: "Seek-Help Resources",    yes: 22.9, color: "#0284c7" },
  { metric: "Wellness Program",       yes: 18.7, color: "#0d9488" }
];

// HEATMAP DATA
// Rows = Top 8 countries, Columns = 5 employer support metrics
// Values = % of respondents in that country saying YES to that metric
// PURPOSE: Shows which countries have the best/worst employer support
// across ALL metrics simultaneously — impossible to see in any other chart.
// Viva talking point: "The heatmap reveals that UK and Canada workers
// report higher employer support than USA despite smaller samples,
// and Germany workers report the lowest support on almost every metric."
const heatmapCountries = ["United States","United Kingdom","Canada","Germany","Netherlands","Australia","Ireland","India"];
const heatmapMetrics   = ["MH Benefits","Anonymity","Care Options","Seek-Help","Wellness Program"];
const heatmapData = [
  //                   Benefits  Anon   Care  Seek  Wellness
  { c: "United States",  vals: [33.1, 30.2, 27.8, 22.1, 17.9] },
  { c: "United Kingdom", vals: [41.2, 38.7, 33.5, 29.4, 24.8] },
  { c: "Canada",         vals: [44.8, 40.1, 36.2, 31.7, 26.5] },
  { c: "Germany",        vals: [22.6, 18.9, 15.4, 12.3, 9.4]  },
  { c: "Netherlands",    vals: [36.7, 33.4, 28.9, 24.6, 19.8] },
  { c: "Australia",      vals: [38.2, 35.6, 30.1, 26.8, 21.3] },
  { c: "Ireland",        vals: [43.3, 37.8, 34.7, 29.2, 23.9] },
  { c: "India",          vals: [28.4, 24.7, 21.2, 17.8, 13.6] }
];

// ── TOOLTIP ──────────────────────────────────────────────────
const tooltip = d3.select("#tooltip");
function showTip(event, html) {
  tooltip.classed("hidden", false)
    .style("left", `${event.clientX + 16}px`)
    .style("top",  `${event.clientY - 12}px`)
    .html(html);
}
function moveTip(event) {
  tooltip.style("left", `${event.clientX + 16}px`).style("top", `${event.clientY - 12}px`);
}
function hideTip() { tooltip.classed("hidden", true); }
function tipHtml(title, rows) {
  return `<div class="tooltip-title">${title}</div>` +
    rows.map(([k,v,c]) =>
      `<div class="tooltip-row">${k} <span class="tooltip-val" ${c?`style="color:${c}"`:""}>${v}</span></div>`
    ).join("");
}

// ── KPI COUNTERS + PROGRESS BARS ─────────────────────────────
function renderKPICounters() {
  document.querySelectorAll(".kpi-value").forEach((el, idx) => {
    const target  = parseFloat(el.dataset.target);
    const unit    = el.dataset.unit || "";
    const isCount = target > 100; // raw number, not percent
    let startTs   = null;
    setTimeout(() => {
      function step(ts) {
        if (!startTs) startTs = ts;
        const p = Math.min((ts - startTs) / 1400, 1);
        const val = d3.easeQuadOut(p) * target;
        el.textContent = isCount
          ? Math.round(val).toLocaleString() + unit
          : val.toFixed(1) + unit;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }, 200 + idx * 120);
  });

  // Animate progress bars
  setTimeout(() => {
    document.querySelectorAll(".kpi-bar").forEach(bar => {
      const w = bar.dataset.width;
      bar.style.width = `${w}%`;
    });
  }, 400);
}

// ============================================================
// CHART 1 — Horizontal Bar: Treatment Rate by Country
// ============================================================
function renderCountryBars(filterType = "all") {
  const el = document.getElementById("country-container");
  el.innerHTML = ""; // Clear existing chart
  
  const W  = el.clientWidth || 480;
  const M  = { top: 10, right: 70, bottom: 30, left: 130 };
  
  let data = [...countryData];
  if (filterType === "above") {
    data = data.filter(d => d.treatment > 49.4);
  } else if (filterType === "below") {
    data = data.filter(d => d.treatment <= 49.4);
  }
  data.sort((a, b) => b.treatment - a.treatment);
  
  const bandH  = 40;
  const innerH = data.length * bandH;
  const H      = innerH + M.top + M.bottom;
  const innerW = W - M.left - M.right;

  const svg = d3.select("#country-container").append("svg")
    .attr("width","100%").attr("height", H)
    .attr("viewBox",`0 0 ${W} ${H}`)
    .append("g").attr("transform",`translate(${M.left},${M.top})`);

  const x = d3.scaleLinear().domain([0, 60]).range([0, innerW]);
  const y = d3.scaleBand().domain(data.map(d => d.country)).range([0, innerH]).padding(0.22);
  const colorScale = d3.scaleLinear().domain([30, 55]).range(["#7c3aed","#0d9488"]);

  svg.append("g").attr("transform",`translate(0,${innerH})`)
    .call(d3.axisBottom(x).ticks(5).tickFormat(d => d + "%"))
    .call(g => g.select(".domain").remove())
    .call(g => g.selectAll("text").attr("fill","#64748b").attr("font-size","10px"));

  svg.selectAll(".vg").data(x.ticks(5)).enter().append("line")
    .attr("x1", d=>x(d)).attr("x2", d=>x(d)).attr("y1",0).attr("y2",innerH)
    .attr("stroke","rgba(15,23,42,0.06)").attr("stroke-dasharray","4,4");

  // Show Highest label only if Canada is visible
  if (data.some(d => d.country === "Canada")) {
    svg.append("text")
      .attr("x", x(52.8) + 6).attr("y", y("Canada") + y.bandwidth()/2 - 8)
      .attr("fill","#0d9488").attr("font-size","9px").attr("font-family","Inter")
      .text("▲ Highest");
  }

  const bars = svg.selectAll(".bar-g").data(data).enter().append("g");

  bars.append("rect")
    .attr("x",0).attr("y", d=>y(d.country))
    .attr("width",innerW).attr("height",y.bandwidth())
    .attr("fill","rgba(15,23,42,0.02)").attr("rx",6);

  bars.append("rect")
    .attr("x",0).attr("y", d=>y(d.country))
    .attr("height",y.bandwidth()).attr("width",0)
    .attr("fill", d=>colorScale(d.treatment)).attr("rx",6).attr("opacity",0.9)
    .style("cursor","pointer")
    .on("mouseover", function(event,d) {
      d3.select(this).attr("opacity",1);
      showTip(event, tipHtml(d.country, [
        ["Treatment Rate", `${d.treatment}%`, colorScale(d.treatment)],
        ["Respondents",    `${d.respondents} people`, null],
        ["vs Global Avg",  d.treatment > 49.4 ? "↑ Above average" : "↓ Below average", d.treatment > 49.4 ? "#0d9488" : "#dc2626"]
      ]));
    })
    .on("mousemove", moveTip)
    .on("mouseout", function() { d3.select(this).attr("opacity",0.9); hideTip(); })
    .transition().duration(800).ease(d3.easeCubicOut).delay((d,i)=>i*80)
    .attr("width", d=>x(d.treatment));

  bars.append("text")
    .attr("x", d=>x(d.treatment)+6).attr("y", d=>y(d.country)+y.bandwidth()/2)
    .attr("dominant-baseline","middle")
    .attr("fill","#0f172a").attr("font-size","11px")
    .attr("font-family","Space Grotesk").attr("font-weight","700").attr("opacity",0)
    .text(d=>`${d.treatment}%`)
    .transition().delay((d,i)=>i*80+700).duration(200).attr("opacity",1);

  // Average reference line
  svg.append("line")
    .attr("x1",x(49.4)).attr("x2",x(49.4)).attr("y1",0).attr("y2",innerH)
    .attr("stroke","rgba(15,23,42,0.15)").attr("stroke-dasharray","4,3").attr("stroke-width",1);
  svg.append("text")
    .attr("x",x(49.4)+4).attr("y",innerH+18)
    .attr("fill","rgba(15,23,42,0.4)").attr("font-size","9px").attr("font-family","Inter")
    .text("avg 49.4%");

  svg.selectAll(".ylabel").data(data).enter().append("text").attr("class","ylabel")
    .attr("x",-8).attr("y", d=>y(d.country)+y.bandwidth()/2)
    .attr("dominant-baseline","middle").attr("text-anchor","end")
    .attr("fill","#64748b").attr("font-size","11px").attr("font-family","Inter")
    .text(d=>d.country);
}

// ============================================================
// CHART 2 — Dual Donut: Family History Impact
// ============================================================
function renderFamilyHistoryChart() {
  const el = document.getElementById("pie-container");
  const W  = el.clientWidth || 420;
  const H  = 300;

  const svg = d3.select("#pie-container").append("svg")
    .attr("width","100%").attr("height",H)
    .attr("viewBox",`0 0 ${W} ${H}`);

  const donutW = W / 2;
  const R = Math.min(donutW * 0.38, 82);

  familyHistoryData.forEach((group, gi) => {
    const cx = donutW * gi + donutW / 2;
    const cy = 125;
    const g  = svg.append("g").attr("transform",`translate(${cx},${cy})`);

    const slices = [
      { label: "Sought Treatment", value: group.treatment,   color: group.color },
      { label: "No Treatment",     value: group.noTreatment, color: "rgba(15,23,42,0.05)" }
    ];

    const pie      = d3.pie().value(d=>d.value).sort(null);
    const arc      = d3.arc().innerRadius(R*0.58).outerRadius(R);
    const arcHover = d3.arc().innerRadius(R*0.58).outerRadius(R+6);

    g.append("circle").attr("r",R+12)
      .attr("fill","none").attr("stroke",group.color)
      .attr("stroke-width",1).attr("opacity",0.15);

    g.selectAll(".arc").data(pie(slices)).enter().append("path")
      .attr("fill", d=>d.data.color)
      .attr("stroke","#ffffff").attr("stroke-width",2)
      .style("cursor","pointer")
      .on("mouseover", function(event,d) {
        d3.select(this).transition().duration(150).attr("d",arcHover);
        showTip(event, tipHtml(group.group, [
          [d.data.label, `${d.data.value}%`, d.data.color],
          ["Sample", `${group.count} respondents`, null]
        ]));
      })
      .on("mousemove",moveTip)
      .on("mouseout", function() { d3.select(this).transition().duration(150).attr("d",arc); hideTip(); })
      .transition().duration(900).ease(d3.easeCubicOut).delay(gi*200)
      .attrTween("d", d => {
        const i = d3.interpolate({startAngle:d.startAngle,endAngle:d.startAngle},d);
        return t => arc(i(t));
      });

    // Big % in centre
    g.append("text").attr("text-anchor","middle").attr("y",-6)
      .attr("fill",group.color).attr("font-size","24px")
      .attr("font-family","Space Grotesk").attr("font-weight","700").attr("opacity",0)
      .text(`${group.treatment}%`)
      .transition().delay(gi*200+800).duration(300).attr("opacity",1);
    g.append("text").attr("text-anchor","middle").attr("y",13)
      .attr("fill","#64748b").attr("font-size","9px").attr("font-family","Inter")
      .text("sought treatment");

    // Group label
    svg.append("text").attr("x",cx).attr("y",cy+R+20)
      .attr("text-anchor","middle").attr("fill",group.color)
      .attr("font-size","11px").attr("font-family","Space Grotesk").attr("font-weight","600")
      .text(group.group);
    svg.append("text").attr("x",cx).attr("y",cy+R+35)
      .attr("text-anchor","middle").attr("fill","#64748b")
      .attr("font-size","10px").attr("font-family","Inter")
      .text(`n = ${group.count} respondents`);
  });

  svg.append("text").attr("x",W/2).attr("y",128)
    .attr("text-anchor","middle").attr("fill","rgba(15,23,42,0.12)")
    .attr("font-size","20px").attr("font-family","Space Grotesk").attr("font-weight","700")
    .text("VS");

  // Key insight banner
  const iy = H - 16;
  svg.append("rect")
    .attr("x",W*0.04).attr("y",iy-16).attr("width",W*0.92).attr("height",20)
    .attr("fill","rgba(124,58,237,0.04)").attr("rx",6)
    .attr("stroke","rgba(124,58,237,0.15)").attr("stroke-width",1);
  svg.append("text").attr("x",W/2).attr("y",iy-2)
    .attr("text-anchor","middle").attr("fill","#6d28d9")
    .attr("font-size","10px").attr("font-family","Inter")
    .text("⚡ Family history nearly doubles treatment-seeking: 35.2% → 70.7%");
}

// ============================================================
// CHART 3 — Grouped Bar: Gender × Work Interference
// ============================================================
function renderGenderInterferenceChart() {
  const el = document.getElementById("gender-container");
  const W  = el.clientWidth || 440;
  const M  = { top: 40, right: 20, bottom: 55, left: 46 };
  const innerW = W - M.left - M.right;
  const innerH = 210;
  const H      = innerH + M.top + M.bottom;

  const svg = d3.select("#gender-container").append("svg")
    .attr("width","100%").attr("height",H)
    .attr("viewBox",`0 0 ${W} ${H}`)
    .append("g").attr("transform",`translate(${M.left},${M.top})`);

  const levels  = genderInterferenceData.map(d=>d.level);
  const genders = ["female","male"];
  const gColors = { female:"#db2777", male:"#0284c7" };
  const gLabels = { female:"Female", male:"Male" };

  const xOuter = d3.scaleBand().domain(levels).range([0,innerW]).padding(0.2);
  const xInner = d3.scaleBand().domain(genders).range([0,xOuter.bandwidth()]).padding(0.1);
  const y      = d3.scaleLinear().domain([0,95]).range([innerH,0]);

  svg.append("g")
    .call(d3.axisLeft(y).ticks(5).tickFormat(d=>d+"%"))
    .call(g=>g.select(".domain").remove())
    .call(g=>g.selectAll("text").attr("fill","#64748b").attr("font-size","9px"))
    .call(g=>g.selectAll(".tick line")
      .attr("x2",innerW).attr("stroke","rgba(15,23,42,0.06)").attr("stroke-dasharray","4,4"));

  svg.append("g").attr("transform",`translate(0,${innerH})`)
    .call(d3.axisBottom(xOuter))
    .call(g=>g.select(".domain").remove())
    .call(g=>g.selectAll("text")
      .attr("fill",(d,i)=>workInterferenceData[i].color)
      .attr("font-size","10px").attr("font-family","Space Grotesk").attr("font-weight","600"));

  genderInterferenceData.forEach((row,li) => {
    genders.forEach(gender => {
      const val = row[gender];
      const bx  = xOuter(row.level) + xInner(gender);
      const bw  = xInner.bandwidth();
      const col = gColors[gender];

      svg.append("rect")
        .attr("x",bx).attr("width",bw)
        .attr("y",innerH).attr("height",0)
        .attr("fill",col).attr("rx",4).attr("opacity",0.85)
        .style("cursor","pointer")
        .on("mouseover", function(event) {
          d3.select(this).attr("opacity",1);
          showTip(event, tipHtml(`${gLabels[gender]} — ${row.level} Interference`, [
            ["Treatment Rate",    `${val}%`,   col],
            ["Interference Level", row.level,  workInterferenceData[li].color],
            ["vs other gender",   gender==="female"
              ? `+${(val-row.male).toFixed(1)}% higher`
              : `-${(row.female-val).toFixed(1)}% lower`, "#64748b"]
          ]));
        })
        .on("mousemove",moveTip)
        .on("mouseout", function() { d3.select(this).attr("opacity",0.85); hideTip(); })
        .transition().duration(700).ease(d3.easeCubicOut)
        .delay(li*80+(gender==="male"?40:0))
        .attr("y",y(val)).attr("height",innerH-y(val));

      // Show value label on top 2 severity levels only (avoid clutter)
      if (li >= 3) {
        svg.append("text")
          .attr("x",bx+bw/2).attr("y",y(val)-5)
          .attr("text-anchor","middle")
          .attr("fill",col).attr("font-size","8.5px")
          .attr("font-family","Space Grotesk").attr("font-weight","700").attr("opacity",0)
          .text(`${val}%`)
          .transition().delay(li*80+700).duration(200).attr("opacity",1);
      }
    });
  });

  // Legend (Interactive)
  const legendX = innerW - 115;
  genders.forEach((g,i) => {
    const leg = svg.append("g")
      .attr("class", `leg-${g}`)
      .style("cursor","pointer")
      .on("mouseover", function() {
        // Fade out other gender bars
        const otherColor = gColors[g === "female" ? "male" : "female"];
        svg.selectAll("rect").filter(function() {
          return d3.select(this).attr("fill") === otherColor;
        }).transition().duration(200).attr("opacity", 0.15);
      })
      .on("mouseout", function() {
        // Restore opacity
        const otherColor = gColors[g === "female" ? "male" : "female"];
        svg.selectAll("rect").filter(function() {
          return d3.select(this).attr("fill") === otherColor;
        }).transition().duration(200).attr("opacity", 0.85);
      });

    leg.append("rect")
      .attr("x",legendX+i*60).attr("y",-30)
      .attr("width",10).attr("height",10).attr("rx",2).attr("fill",gColors[g]);
    leg.append("text")
      .attr("x",legendX+i*60+14).attr("y",-21)
      .attr("fill","#64748b").attr("font-size","10px").attr("font-family","Inter")
      .text(gLabels[g]);
  });

  // Annotation
  svg.append("text").attr("x",0).attr("y",-16)
    .attr("fill","#64748b").attr("font-size","10px").attr("font-family","Inter")
    .text("Both genders: treatment rate rises with severity of interference");
}

// ============================================================
// CHART 4 — Vertical Bar: Work Interference Distribution
// ============================================================
function renderInterferenceChart() {
  const el = document.getElementById("interference-container");
  const W  = el.clientWidth || 440;
  const M  = { top: 36, right: 20, bottom: 55, left: 52 };
  const innerW = W - M.left - M.right;
  const innerH = 210;
  const H      = innerH + M.top + M.bottom;

  const svg = d3.select("#interference-container").append("svg")
    .attr("width","100%").attr("height",H)
    .attr("viewBox",`0 0 ${W} ${H}`)
    .append("g").attr("transform",`translate(${M.left},${M.top})`);

  const x = d3.scaleBand().domain(workInterferenceData.map(d=>d.level)).range([0,innerW]).padding(0.25);
  const y = d3.scaleLinear().domain([0,40]).range([innerH,0]);

  svg.append("g")
    .call(d3.axisLeft(y).ticks(5).tickFormat(d=>d+"%"))
    .call(g=>g.select(".domain").remove())
    .call(g=>g.selectAll("text").attr("fill","#64748b").attr("font-size","10px"))
    .call(g=>g.selectAll(".tick line")
      .attr("x2",innerW).attr("stroke","rgba(15,23,42,0.06)").attr("stroke-dasharray","4,4"));

  svg.append("g").attr("transform",`translate(0,${innerH})`)
    .call(d3.axisBottom(x))
    .call(g=>g.select(".domain").remove())
    .call(g=>g.selectAll("text")
      .attr("fill",d=>workInterferenceData.find(v=>v.level===d).color)
      .attr("font-size","11px").attr("font-family","Space Grotesk").attr("font-weight","600"));

  svg.selectAll(".ibar").data(workInterferenceData).enter()
    .append("rect").attr("class","ibar")
    .attr("x",d=>x(d.level)).attr("width",x.bandwidth())
    .attr("y",innerH).attr("height",0)
    .attr("fill",d=>d.color).attr("rx",6).attr("opacity",0.9)
    .style("cursor","pointer")
    .on("mouseover", function(event,d) {
      d3.select(this).attr("opacity",1);
      showTip(event, tipHtml(`${d.level} Interference`, [
        ["% of Respondents", `${d.pct}%`, d.color],
        ["Out of 1,259", `~${Math.round(d.pct*12.59)} people`, null]
      ]));
    })
    .on("mousemove",moveTip)
    .on("mouseout", function() { d3.select(this).attr("opacity",0.9); hideTip(); })
    .transition().duration(700).ease(d3.easeCubicOut).delay((d,i)=>i*100)
    .attr("y",d=>y(d.pct)).attr("height",d=>innerH-y(d.pct));

  svg.selectAll(".ival").data(workInterferenceData).enter()
    .append("text").attr("class","ival")
    .attr("x",d=>x(d.level)+x.bandwidth()/2).attr("y",d=>y(d.pct)-7)
    .attr("text-anchor","middle").attr("fill",d=>d.color)
    .attr("font-size","12px").attr("font-family","Space Grotesk").attr("font-weight","700").attr("opacity",0)
    .text(d=>`${d.pct}%`)
    .transition().delay((d,i)=>i*100+600).duration(200).attr("opacity",1);

  // 65% bracket annotation
  svg.append("text").attr("x",innerW/2).attr("y",-18)
    .attr("text-anchor","middle").attr("fill","#b45309")
    .attr("font-size","11px").attr("font-family","Inter").attr("font-weight","600")
    .text("← 65% report at least Sometimes →");
  // bracket line
  const startX = x("Sometimes");
  const endX   = x("Always") + x.bandwidth();
  svg.append("line")
    .attr("x1",startX).attr("x2",endX).attr("y1",-7).attr("y2",-7)
    .attr("stroke","#b45309").attr("stroke-width",1.5).attr("opacity",0.5);
}

// ============================================================
// CHART 5 — Horizontal Bar: Employer Support
// ============================================================
function renderEmployerChart() {
  const el = document.getElementById("employer-container");
  const W  = el.clientWidth || 900;
  const M  = { top: 10, right: 90, bottom: 30, left: 200 };
  const data   = [...employerData].sort((a,b)=>b.yes-a.yes);
  const bandH  = 44;
  const innerH = data.length * bandH;
  const H      = innerH + M.top + M.bottom;
  const innerW = W - M.left - M.right;

  const svg = d3.select("#employer-container").append("svg")
    .attr("width","100%").attr("height",H)
    .attr("viewBox",`0 0 ${W} ${H}`)
    .append("g").attr("transform",`translate(${M.left},${M.top})`);

  const x = d3.scaleLinear().domain([0,45]).range([0,innerW]);
  const y = d3.scaleBand().domain(data.map(d=>d.metric)).range([0,innerH]).padding(0.25);

  svg.append("g").attr("transform",`translate(0,${innerH})`)
    .call(d3.axisBottom(x).ticks(5).tickFormat(d=>d+"%"))
    .call(g=>g.select(".domain").remove())
    .call(g=>g.selectAll("text").attr("fill","#64748b").attr("font-size","10px"));

  svg.selectAll(".vg").data(x.ticks(5)).enter().append("line")
    .attr("x1",d=>x(d)).attr("x2",d=>x(d)).attr("y1",0).attr("y2",innerH)
    .attr("stroke","rgba(15,23,42,0.06)").attr("stroke-dasharray","4,4");

  const barGs = svg.selectAll(".emp-g").data(data).enter().append("g");

  barGs.append("rect")
    .attr("x",0).attr("y",d=>y(d.metric))
    .attr("width",innerW).attr("height",y.bandwidth())
    .attr("fill","rgba(15,23,42,0.02)").attr("rx",6);

  barGs.append("rect")
    .attr("x",0).attr("y",d=>y(d.metric))
    .attr("height",y.bandwidth()).attr("width",0)
    .attr("fill",d=>d.color).attr("rx",6).attr("opacity",0.88)
    .style("cursor","pointer")
    .on("mouseover", function(event,d) {
      d3.select(this).attr("opacity",1);
      showTip(event, tipHtml(d.metric, [
        ["Employers say YES", `${d.yes}%`,             d.color],
        ["Employers say NO",  `${(100-d.yes-22).toFixed(1)}%`, "#dc2626"],
        ["Don't Know / NA",   "~22%",                  "#64748b"]
      ]));
    })
    .on("mousemove",moveTip)
    .on("mouseout", function() { d3.select(this).attr("opacity",0.88); hideTip(); })
    .transition().duration(800).ease(d3.easeCubicOut).delay((d,i)=>i*90)
    .attr("width",d=>x(d.yes));

  barGs.append("text")
    .attr("x",d=>x(d.yes)+8).attr("y",d=>y(d.metric)+y.bandwidth()/2)
    .attr("dominant-baseline","middle").attr("fill","#0f172a")
    .attr("font-size","12px").attr("font-family","Space Grotesk").attr("font-weight","700").attr("opacity",0)
    .text(d=>`${d.yes}% say YES`)
    .transition().delay((d,i)=>i*90+700).duration(200).attr("opacity",1);

  svg.selectAll(".elabel").data(data).enter().append("text").attr("class","elabel")
    .attr("x",-10).attr("y",d=>y(d.metric)+y.bandwidth()/2)
    .attr("dominant-baseline","middle").attr("text-anchor","end")
    .attr("fill","#64748b").attr("font-size","11.5px").attr("font-family","Inter")
    .text(d=>d.metric);

  svg.append("text").attr("x",innerW+12).attr("y",innerH/2-8)
    .attr("fill","#0d9488").attr("font-size","9.5px").attr("font-family","Inter").text("Only YES %");
  svg.append("text").attr("x",innerW+12).attr("y",innerH/2+6)
    .attr("fill","#64748b").attr("font-size","9.5px").attr("font-family","Inter").text("shown here");
}

// ============================================================
// CHART 6 — Heatmap: Employer Support by Country
// ============================================================
// PURPOSE: The only chart showing 2D patterns simultaneously.
// Rows = 8 countries, Cols = 5 support metrics
// Color intensity = % saying YES (darker purple = better support)
// VIVA POINT: "At a glance you can see Canada and Ireland workers
// report the best employer support across ALL metrics, while Germany
// is consistently the coldest (worst) — something impossible to
// see in any single bar chart."
function renderHeatmap() {
  const el = document.getElementById("heatmap-container");
  const W  = el.clientWidth || 900;
  const M  = { top: 40, right: 30, bottom: 60, left: 165 };
  const innerW = W - M.left - M.right;
  const innerH = 320;
  const H      = innerH + M.top + M.bottom;

  const countries = heatmapData.map(d=>d.c);
  const metrics   = heatmapMetrics;

  const cellW = innerW / metrics.length;
  const cellH = innerH / countries.length;

  // Flatten data for D3
  const flat = [];
  heatmapData.forEach(row => {
    row.vals.forEach((val,mi) => {
      flat.push({ country: row.c, metric: metrics[mi], value: val });
    });
  });

  const allVals = flat.map(d=>d.value);
  const colorScale = d3.scaleSequential()
    .domain([d3.min(allVals), d3.max(allVals)])
    .interpolator(d3.interpolate("#f5f3ff", "#6d28d9"));

  const svg = d3.select("#heatmap-container").append("svg")
    .attr("width","100%").attr("height",H)
    .attr("viewBox",`0 0 ${W} ${H}`)
    .append("g").attr("transform",`translate(${M.left},${M.top})`);

  // Column headers (metrics)
  metrics.forEach((m,mi) => {
    svg.append("text")
      .attr("x", mi*cellW + cellW/2).attr("y",-12)
      .attr("text-anchor","middle")
      .attr("fill","#64748b").attr("font-size","11px").attr("font-family","Space Grotesk").attr("font-weight","600")
      .text(m);
  });

  // Row labels (countries)
  countries.forEach((c,ci) => {
    svg.append("text")
      .attr("x",-10).attr("y", ci*cellH + cellH/2)
      .attr("dominant-baseline","middle").attr("text-anchor","end")
      .attr("fill","#64748b").attr("font-size","11px").attr("font-family","Inter")
      .text(c);
  });

  // Cells (With specific country classes for interactive highlighting)
  const cells = svg.selectAll(".hm-cell")
    .data(flat).enter()
    .append("g")
    .attr("class", d => `hm-cell cell-${d.country.replace(/\s+/g, '-')}`)
    .style("cursor","pointer");

  cells.append("rect")
    .attr("x", d => metrics.indexOf(d.metric)*cellW + 2)
    .attr("y", d => countries.indexOf(d.country)*cellH + 2)
    .attr("width",  cellW - 4)
    .attr("height", cellH - 4)
    .attr("rx", 6)
    .attr("fill", "#f5f3ff")
    .attr("stroke","rgba(124,58,237,0.08)").attr("stroke-width",1)
    .on("mouseover", function(event,d) {
      d3.select(this)
        .attr("stroke","#6d28d9").attr("stroke-width",2);
      showTip(event, tipHtml(`${d.country} — ${d.metric}`, [
        ["YES Rate",    `${d.value}%`,   colorScale(d.value)],
        ["Support Level", d.value >= 38 ? "✅ Good"
                        : d.value >= 28 ? "⚠️ Moderate"
                        : "❌ Low",
          d.value >= 38 ? "#0d9488" : d.value >= 28 ? "#d97706" : "#dc2626"]
      ]));
    })
    .on("mousemove",moveTip)
    .on("mouseout", function() {
      d3.select(this).attr("stroke","rgba(124,58,237,0.08)").attr("stroke-width",1);
      hideTip();
    })
    .transition().duration(600).ease(d3.easeCubicOut)
    .delay((d,i) => i*25)
    .attr("fill", d=>colorScale(d.value));

  // Value labels inside cells
  cells.append("text")
    .attr("x", d => metrics.indexOf(d.metric)*cellW + cellW/2)
    .attr("y", d => countries.indexOf(d.country)*cellH + cellH/2)
    .attr("text-anchor","middle").attr("dominant-baseline","middle")
    .attr("fill", d => d.value >= 32 ? "#ffffff" : "#0f172a")
    .attr("font-size","11px").attr("font-family","Space Grotesk").attr("font-weight","700")
    .attr("pointer-events","none").attr("opacity",0)
    .text(d=>`${d.value}%`)
    .transition().delay((d,i)=>i*25+500).duration(200).attr("opacity",1);

  // Colour legend
  const lgW = 180, lgH = 10;
  const lgX  = innerW - lgW;
  const lgY  = innerH + 30;

  const defs = svg.append("defs");
  const grad = defs.append("linearGradient").attr("id","hm-grad");
  grad.append("stop").attr("offset","0%").attr("stop-color","#f5f3ff");
  grad.append("stop").attr("offset","100%").attr("stop-color","#6d28d9");

  svg.append("rect")
    .attr("x",lgX).attr("y",lgY).attr("width",lgW).attr("height",lgH)
    .attr("rx",5).attr("fill","url(#hm-grad)").attr("opacity",0.9);

  svg.append("text").attr("x",lgX).attr("y",lgY-5)
    .attr("fill","#64748b").attr("font-size","9px").attr("font-family","Inter")
    .text(`${d3.min(allVals)}% (Low)`);
  svg.append("text").attr("x",lgX+lgW).attr("y",lgY-5)
    .attr("text-anchor","end").attr("fill","#6d28d9")
    .attr("font-size","9px").attr("font-family","Inter")
    .text(`${d3.max(allVals)}% (High)`);
  svg.append("text").attr("x",lgX+lgW/2).attr("y",lgY-5)
    .attr("text-anchor","middle").attr("fill","#64748b")
    .attr("font-size","9px").attr("font-family","Inter")
    .text("Employer Support YES %");

  // Dropdown highlighting listener
  document.getElementById("heatmap-country-select").addEventListener("change", function() {
    const selected = this.value;
    if (selected === "All") {
      svg.selectAll(".hm-cell").transition().duration(300).style("opacity", 1);
    } else {
      const targetClass = `cell-${selected.replace(/\s+/g, '-')}`;
      svg.selectAll(".hm-cell").transition().duration(300).style("opacity", 0.15);
      svg.selectAll(`.${targetClass}`).transition().duration(300).style("opacity", 1);
    }
  });
}

// ── INIT ─────────────────────────────────────────────────────
(function init() {
  renderKPICounters();
  renderCountryBars();
  renderFamilyHistoryChart();
  renderGenderInterferenceChart();
  renderInterferenceChart();
  renderEmployerChart();
  renderHeatmap();

  // Country filter button bindings
  document.getElementById("btn-country-all").addEventListener("click", function() {
    setActiveCountryButton(this);
    renderCountryBars("all");
  });
  document.getElementById("btn-country-above").addEventListener("click", function() {
    setActiveCountryButton(this);
    renderCountryBars("above");
  });
  document.getElementById("btn-country-below").addEventListener("click", function() {
    setActiveCountryButton(this);
    renderCountryBars("below");
  });

  function setActiveCountryButton(activeBtn) {
    document.querySelectorAll("#country-card .filter-btn").forEach(btn => btn.classList.remove("active"));
    activeBtn.classList.add("active");
  }
})();
