/* Customer Complaints data-story — chart engine (ECharts, vendored).
   Color: brand emphasis pattern — everything muted (ink-500), the one datum amber.
   Never the full categorical rotation (it fails CVD as a 7-way set). */

(function () {
  "use strict";

  const T = getComputedStyle(document.documentElement);
  const tok = (n) => T.getPropertyValue(n).trim();
  const C = {
    ink: tok("--ink-900"), surface: tok("--canvas-50"),
    axis: tok("--canvas-600"), grid: tok("--canvas-300"),
    accent: tok("--accent"), accentPress: tok("--accent-press"),
    muted: tok("--ink-500"), mutedSoft: tok("--canvas-400"),
    pos: tok("--success"), neg: tok("--error"),
    seq: ["#e7e5e0", "#c9c4ba", "#a08c72", "#6e5a3a", "#3a2e1c", "#111827"],
  };
  const FONT = tok("--font-ui") || "Barlow, sans-serif";

  const fmt = (n, d = 0) => Number(n).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
  const PROD_SHORT = {
    "Checking or savings account": "Checking",
    "Credit card or prepaid card": "Tarjetas",
    "Credit reporting, credit repair services, or other personal consumer reports": "Credit reporting",
    "Mortgage": "Hipoteca",
    "Money transfer, virtual currency, or money service": "Money transfer",
    "Debt collection": "Debt collection",
    "Vehicle loan or lease": "Auto",
    "Payday loan, title loan, or personal loan": "Payday",
    "Student loan": "Student loan",
  };
  const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

  // ---- shared option factories ----
  const baseText = { fontFamily: FONT, color: C.axis };
  function tooltip(fmtr) {
    return {
      trigger: "item", backgroundColor: C.ink, borderColor: C.ink, borderWidth: 0,
      padding: [8, 12], textStyle: { color: "#EAE8E3", fontFamily: FONT, fontSize: 13 },
      extraCssText: "border-radius:2px; box-shadow:0 4px 16px rgba(17,24,39,.24);",
      formatter: fmtr,
    };
  }
  const catAxis = (extra) => Object.assign({
    type: "category", axisLine: { lineStyle: { color: C.grid } },
    axisTick: { show: false }, axisLabel: { color: C.axis, fontFamily: FONT, fontSize: 12 },
  }, extra);
  const valAxis = (extra) => Object.assign({
    type: "value", splitLine: { lineStyle: { color: C.grid, opacity: 0.5 } },
    axisLine: { show: false }, axisTick: { show: false },
    axisLabel: { color: C.axis, fontFamily: FONT, fontSize: 12 },
  }, extra);

  // horizontal whisker (category Y, value X): data items [catName, low, high]
  function hWhisker(params, api) {
    const y = api.coord([api.value(1), api.value(0)])[1];
    const lo = api.coord([api.value(1), api.value(0)])[0];
    const hi = api.coord([api.value(2), api.value(0)])[0];
    const h = 5, st = { stroke: C.ink, lineWidth: 1.5 };
    return { type: "group", children: [
      { type: "line", shape: { x1: lo, y1: y, x2: hi, y2: y }, style: st },
      { type: "line", shape: { x1: lo, y1: y - h, x2: lo, y2: y + h }, style: st },
      { type: "line", shape: { x1: hi, y1: y - h, x2: hi, y2: y + h }, style: st },
    ] };
  }
  // vertical whisker (category X, value Y): data items [catName, low, high]
  function vWhisker(params, api) {
    const x = api.coord([api.value(0), api.value(1)])[0];
    const lo = api.coord([api.value(0), api.value(1)])[1];
    const hi = api.coord([api.value(0), api.value(2)])[1];
    const w = 5, st = { stroke: C.ink, lineWidth: 1.5 };
    return { type: "group", children: [
      { type: "line", shape: { x1: x, y1: lo, x2: x, y2: hi }, style: st },
      { type: "line", shape: { x1: x - w, y1: lo, x2: x + w, y2: lo }, style: st },
      { type: "line", shape: { x1: x - w, y1: hi, x2: x + w, y2: hi }, style: st },
    ] };
  }

  function elW(id) { const e = document.getElementById(id); return e ? e.clientWidth : 900; }
  // responsive left margin for long y-axis labels: never eat more than ~44% width
  function leftFor(id, desired) { return Math.min(desired, Math.round(elW(id) * 0.44)); }

  function mount(id, option) {
    const el = document.getElementById(id);
    if (!el) return;
    echarts.getInstanceByDom(el)?.dispose();
    const ch = echarts.init(el, null, { renderer: "svg" });
    ch.setOption(option);
  }

  // ================= renderers =================
  function q1Trend(rows) {
    rows.sort((a, b) => a.month_start.localeCompare(b.month_start));
    const data = rows.map((r) => [r.month_start, r.n_complaints]);
    mount("plot-q1-trend", {
      textStyle: baseText,
      grid: { left: 48, right: 20, top: 24, bottom: 32 },
      tooltip: tooltip((p) => `<b>${p.data[0].slice(0, 7)}</b><br>${fmt(p.data[1])} quejas`),
      xAxis: Object.assign(valAxis({ type: "time" }), { splitLine: { show: false }, axisLine: { lineStyle: { color: C.grid } } }),
      yAxis: valAxis({}),
      series: [{
        type: "line", data, showSymbol: false, smooth: false,
        lineStyle: { color: C.accent, width: 2 }, itemStyle: { color: C.accent },
        areaStyle: { color: "rgba(194,124,53,0.08)" },
        markLine: {
          symbol: "none", silent: true, label: { formatter: "la ola de 2021", color: C.accentPress, fontFamily: FONT, fontSize: 11, position: "insideEndTop" },
          lineStyle: { color: C.accentPress, type: "dashed", width: 1 },
          data: [{ xAxis: "2021-01-01" }],
        },
      }],
    });
  }

  function q1Channel(rows) {
    const years = [...new Set(rows.map((r) => r.year))].sort();
    const web = years.map((y) => rows.filter((r) => r.year === y && r.submitted_via === "Web").reduce((s, r) => s + r.n_complaints, 0));
    const other = years.map((y) => rows.filter((r) => r.year === y && r.submitted_via !== "Web").reduce((s, r) => s + r.n_complaints, 0));
    mount("plot-q1-channel", {
      textStyle: baseText,
      grid: { left: 52, right: 16, top: 40, bottom: 30 },
      legend: { data: ["Web", "Otros canales"], top: 4, right: 4, textStyle: { color: C.axis, fontFamily: FONT }, icon: "roundRect", itemWidth: 12, itemHeight: 12 },
      tooltip: Object.assign(tooltip(), { trigger: "axis", axisPointer: { type: "shadow" },
        formatter: (ps) => `<b>${ps[0].axisValue}</b><br>` + ps.map((p) => `${p.seriesName}: ${fmt(p.value)}`).join("<br>") }),
      xAxis: catAxis({ data: years }),
      yAxis: valAxis({}),
      series: [
        { name: "Web", type: "bar", stack: "t", data: web, itemStyle: { color: C.accent }, barMaxWidth: 46 },
        { name: "Otros canales", type: "bar", stack: "t", data: other, itemStyle: { color: C.muted } },
      ],
    });
  }

  function q1Product(rows) {
    const prods = [...new Set(rows.map((r) => r.product))];
    const growth = prods.map((p) => {
      const g = (rows.find((r) => r.product === p && r.year === 2022)?.n_complaints || 0) -
                (rows.find((r) => r.product === p && r.year === 2018)?.n_complaints || 0);
      return { p: PROD_SHORT[p] || p, g };
    }).sort((a, b) => a.g - b.g);
    mount("plot-q1-product", {
      textStyle: baseText,
      grid: { left: leftFor("plot-q1-product", 120), right: 44, top: 12, bottom: 28 },
      tooltip: tooltip((p) => `<b>${p.name}</b><br>${p.value > 0 ? "+" : ""}${fmt(p.value)} quejas`),
      xAxis: valAxis({}),
      yAxis: catAxis({ data: growth.map((d) => d.p), axisLabel: { color: C.axis, fontFamily: FONT, fontSize: 12, width: leftFor("plot-q1-product", 120) - 12, overflow: "truncate" } }),
      series: [{
        type: "bar", data: growth.map((d) => ({ value: d.g, itemStyle: { color: d.g >= 0 ? C.pos : C.neg } })),
        barMaxWidth: 22,
        label: { show: true, position: "right", formatter: (p) => (p.value > 0 ? "+" : "") + fmt(p.value), color: C.axis, fontFamily: FONT, fontSize: 11 },
      }],
    });
  }

  function q2Season(rows) {
    rows.sort((a, b) => a.month - b.month);
    const jul = rows.find((r) => r.month === 7);
    mount("plot-q2-season", {
      textStyle: baseText,
      grid: { left: 44, right: 20, top: 20, bottom: 30 },
      tooltip: tooltip((p) => `<b>${MONTHS[p.dataIndex]}</b><br>índice ${fmt(p.value, 1)}<br><span style="color:#96928a">crudo: ${fmt(rows[p.dataIndex].n_all_years)}</span>`),
      xAxis: catAxis({ data: rows.map((r) => MONTHS[r.month - 1]) }),
      yAxis: valAxis({ min: 80, max: 115, axisLabel: { formatter: "{value}", color: C.axis, fontFamily: FONT } }),
      series: [{
        type: "bar", barMaxWidth: 34,
        data: rows.map((r) => ({ value: r.seasonal_index, itemStyle: { color: r.month === 7 ? C.accent : C.muted } })),
        markLine: { symbol: "none", silent: true, data: [{ yAxis: 100 }],
          lineStyle: { color: C.ink, type: "dashed", width: 1 },
          label: { formatter: "promedio = 100", color: C.axis, fontFamily: FONT, fontSize: 11, position: "insideStartTop" } },
        markPoint: { silent: true, symbol: "pin", symbolSize: 0,
          data: [{ coord: [6, jul.seasonal_index], value: "julio: crudo 6.474 → índice 100,6",
            label: { color: C.accentPress, fontFamily: FONT, fontSize: 11, position: "top", offset: [0, -6] } }] },
      }],
    });
  }

  function q3Scatter(rows) {
    const data = rows.map((r) => ({
      name: PROD_SHORT[r.product] || r.product,
      value: [r.n_closed, r.no_relief_pct],
      itemStyle: { color: r.product === "Checking or savings account" ? C.accent : C.muted },
    }));
    mount("plot-q3-scatter", {
      textStyle: baseText,
      grid: { left: 52, right: 30, top: 20, bottom: 44 },
      tooltip: tooltip((p) => `<b>${p.data.name}</b><br>${fmt(p.value[0])} cerradas<br>${fmt(p.value[1], 1)}% sin compensación`),
      xAxis: valAxis({ name: "quejas cerradas", nameLocation: "middle", nameGap: 28, nameTextStyle: { color: C.axis, fontFamily: FONT } }),
      yAxis: valAxis({ name: "% sin compensación", nameLocation: "middle", nameGap: 38, min: 50, max: 100, nameTextStyle: { color: C.axis, fontFamily: FONT } }),
      series: [{
        type: "scatter", data, symbolSize: 15,
        label: { show: true, position: "right", formatter: (p) => p.data.name, color: C.ink, fontFamily: FONT, fontSize: 11.5 },
        emphasis: { focus: "self" },
      }],
    });
  }

  function q3PainCells(rows) {
    // Issues nest under products, so a product x issue matrix is mostly empty.
    // Show the worst reliable cells directly — denser and clearer than a sparse heatmap.
    const trunc = (s) => (s.length > 34 ? s.slice(0, 33) + "…" : s);
    const top = rows.filter((r) => r.small_sample === 0)
      .sort((a, b) => b.no_relief_pct - a.no_relief_pct).slice(0, 10)
      .map((r) => ({ label: `${PROD_SHORT[r.product] || r.product} · ${trunc(r.issue)}`, v: r.no_relief_pct, n: r.n_closed, prod: r.product, issue: r.issue }))
      .reverse(); // ascending for horizontal bars (worst on top)
    const worst = Math.max(...top.map((d) => d.v));
    mount("plot-q3-heatmap", {
      textStyle: baseText,
      grid: { left: leftFor("plot-q3-heatmap", 300), right: 52, top: 8, bottom: 28 },
      tooltip: tooltip((p) => { const d = top[p.dataIndex]; return `<b>${PROD_SHORT[d.prod] || d.prod}</b><br>${d.issue}<br>${fmt(d.v, 1)}% sin compensación · n=${fmt(d.n)}`; }),
      xAxis: valAxis({ max: 100, axisLabel: { formatter: "{value}%", color: C.axis, fontFamily: FONT } }),
      yAxis: catAxis({ data: top.map((d) => d.label), axisLabel: { color: C.axis, fontFamily: FONT, fontSize: 11.5, width: leftFor("plot-q3-heatmap", 300) - 14, overflow: "truncate" } }),
      series: [{ type: "bar", barMaxWidth: 18,
        data: top.map((d) => ({ value: d.v, itemStyle: { color: d.v === worst ? C.accent : C.muted } })),
        label: { show: true, position: "right", formatter: (p) => fmt(p.value, 1) + "%", color: C.axis, fontFamily: FONT, fontSize: 11 } }],
    });
  }

  function q4Forest(payload) {
    const rows = payload.odds_ratios.filter((r) => r.factor === "product" && r.reliable)
      .map((r) => ({ p: PROD_SHORT[r.level] || r.level, or: r.odds_ratio, lo: r.ci_low, hi: r.ci_high }))
      .sort((a, b) => a.or - b.or);
    const cats = rows.map((r) => r.p);
    mount("plot-q4-forest", {
      textStyle: baseText,
      grid: { left: leftFor("plot-q4-forest", 120), right: 40, top: 16, bottom: 40 },
      tooltip: tooltip((p) => { const r = rows[p.dataIndex] || rows.find((x) => x.p === p.name); return r ? `<b>${r.p}</b><br>OR ${fmt(r.or, 2)} · IC [${fmt(r.lo, 2)}, ${fmt(r.hi, 2)}]` : ""; }),
      xAxis: valAxis({ type: "log", min: 0.04, max: 1.4, name: "odds ratio (log) vs checking", nameLocation: "middle", nameGap: 28, nameTextStyle: { color: C.axis, fontFamily: FONT } }),
      yAxis: catAxis({ data: cats, axisLabel: { color: C.axis, fontFamily: FONT, fontSize: 12, width: leftFor("plot-q4-forest", 120) - 10, overflow: "truncate" } }),
      series: [
        { type: "custom", renderItem: hWhisker, silent: true, data: rows.map((r) => [r.p, r.lo, r.hi]),
          encode: { x: [1, 2], y: 0 } },
        { type: "scatter", data: rows.map((r) => ({ value: [r.or, r.p], itemStyle: { color: r.or < 0.15 ? C.accent : C.muted } })),
          symbolSize: 11,
          markLine: { symbol: "none", silent: true, data: [{ xAxis: 1 }], lineStyle: { color: C.ink, type: "dashed", width: 1 },
            label: { formatter: "checking = 1", color: C.axis, fontFamily: FONT, fontSize: 11 } } },
      ],
    });
  }

  function q4Channel(rows) {
    rows = rows.filter((r) => r.n_closed >= 100).sort((a, b) => a.monetary_pct - b.monetary_pct);
    mount("plot-q4-channel", {
      textStyle: baseText,
      grid: { left: leftFor("plot-q4-channel", 90), right: 48, top: 8, bottom: 24 },
      tooltip: tooltip((p) => `<b>${p.name}</b><br>${fmt(p.value, 1)}% con compensación`),
      xAxis: valAxis({ axisLabel: { formatter: "{value}%", color: C.axis, fontFamily: FONT } }),
      yAxis: catAxis({ data: rows.map((r) => r.submitted_via) }),
      series: [{ type: "bar", barMaxWidth: 20,
        data: rows.map((r) => ({ value: r.monetary_pct, itemStyle: { color: r.submitted_via === "Web" ? C.accent : C.muted } })),
        label: { show: true, position: "right", formatter: (p) => fmt(p.value, 1) + "%", color: C.axis, fontFamily: FONT, fontSize: 11 } }],
    });
  }

  function q5Year(rows) {
    rows.sort((a, b) => a.year - b.year);
    mount("plot-q5-year", {
      textStyle: baseText,
      grid: { left: 44, right: 20, top: 20, bottom: 30 },
      tooltip: tooltip((p) => { const r = rows[p.dataIndex]; return `<b>${r.year}</b><br>${fmt(r.untimely_pct, 2)}% fuera de plazo<br><span style="color:#96928a">IC [${fmt(r.wilson_low, 1)}, ${fmt(r.wilson_high, 1)}]</span>`; }),
      xAxis: catAxis({ data: rows.map((r) => r.year) }),
      yAxis: valAxis({ axisLabel: { formatter: "{value}%", color: C.axis, fontFamily: FONT } }),
      series: [
        { type: "bar", barMaxWidth: 40, data: rows.map((r) => ({ value: r.untimely_pct, itemStyle: { color: r.year === 2021 ? C.accent : C.muted } })) },
        { type: "custom", renderItem: vWhisker, silent: true, data: rows.map((r) => [String(r.year), r.wilson_low, r.wilson_high]) },
      ],
    });
  }

  function q5Product(rows) {
    rows = rows.slice().sort((a, b) => a.untimely_pct - b.untimely_pct);
    const cats = rows.map((r) => PROD_SHORT[r.product] || r.product);
    mount("plot-q5-product", {
      textStyle: baseText,
      grid: { left: leftFor("plot-q5-product", 120), right: 64, top: 8, bottom: 28 },
      tooltip: tooltip((p) => { const r = rows.find((x) => (PROD_SHORT[x.product] || x.product) === (p.name)); return r ? `<b>${p.name}</b><br>${fmt(r.untimely_pct, 2)}% · n=${fmt(r.n_eval)}<br><span style="color:#96928a">IC [${fmt(r.wilson_low, 1)}, ${fmt(r.wilson_high, 1)}]</span>` : ""; }),
      xAxis: valAxis({ axisLabel: { formatter: "{value}%", color: C.axis, fontFamily: FONT } }),
      yAxis: catAxis({ data: cats, axisLabel: { color: C.axis, fontFamily: FONT, fontSize: 12, width: leftFor("plot-q5-product", 120) - 10, overflow: "truncate" } }),
      series: [
        { type: "bar", barMaxWidth: 18,
          data: rows.map((r) => ({ value: r.untimely_pct, itemStyle: { color: r.product === "Debt collection" ? C.accent : C.muted } })) },
        { type: "custom", renderItem: hWhisker, silent: true,
          data: rows.map((r) => [PROD_SHORT[r.product] || r.product, r.wilson_low, r.wilson_high]) },
      ],
    });
  }

  // ================= boot =================
  const J = (f) => fetch("data/" + f).then((r) => r.json());
  Promise.all([
    J("q1_monthly_trend.json"), J("q1_channel_by_year.json"), J("q1_product_by_year.json"),
    J("q2_seasonality.json"), J("q3_product_resolution.json"), J("q3_product_issue_resolution.json"),
    J("q4_odds_ratios.json"), J("q4_monetary_by_channel.json"),
    J("q5_untimely_by_year.json"), J("q5_untimely_by_product.json"),
  ]).then(([q1t, q1c, q1p, q2, q3s, q3h, q4f, q4c, q5y, q5p]) => {
    const draw = () => {
      q1Trend(q1t); q1Channel(q1c); q1Product(q1p); q2Season(q2);
      q3Scatter(q3s); q3PainCells(q3h); q4Forest(q4f); q4Channel(q4c);
      q5Year(q5y); q5Product(q5p);
    };
    draw();
    let t;
    window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(draw, 180); });
  }).catch((e) => console.error("data-story load error", e));
})();
