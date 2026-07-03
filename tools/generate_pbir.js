/* Phase 7 — generate the PBIR report pages for customer_complaints.
   Idempotent: fixed page IDs, wipes each page's visuals/ before writing.
   Run: node tools/generate_pbir.js   then validate + reload + screenshot. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DEF = "powerbi/customer_complaints.Report/definition";
const PAGES = path.join(DEF, "pages");
const VC = "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.9.0/schema.json";
const PAGE_SCHEMA = "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.1.0/schema.json";

// fixed page IDs (keeps re-runs stable and the pages.json order intact)
const P = {
  panorama: "4cce3e3b7660b0c923d1",
  growth: "0ced69d0ff84165f6c59",
  resolution: "6486c185577ab0100c96",
  timeliness: "1b48d4268030c5962c22",
};
const vid = () => crypto.randomBytes(10).toString("hex");

const measure = (name) => ({ field: { Measure: { Expression: { SourceRef: { Entity: "Complaints" } }, Property: name } }, queryRef: `Complaints.${name}`, nativeQueryRef: name });
const column = (table, name) => ({ field: { Column: { Expression: { SourceRef: { Entity: table } }, Property: name } }, queryRef: `${table}.${name}`, nativeQueryRef: name });
const roleProj = (items) => ({ projections: items.map((p) => ({ field: p.field, queryRef: p.queryRef, nativeQueryRef: p.nativeQueryRef })) });
const sortBy = (ref, direction = "Descending") => ({ sortDefinition: { sort: [{ field: ref.field, direction }], isDefaultSort: true } });
const litEnum = (v) => ({ expr: { Literal: { Value: `'${v}'` } } });
const litBool = (b) => ({ expr: { Literal: { Value: b ? "true" : "false" } } });
const litStr = (s) => ({ expr: { Literal: { Value: `'${s}'` } } });
// slicer as a compact dropdown (the vertical list is unreadable at row height)
const dropdown = { data: [{ properties: { mode: litEnum("Dropdown") } }] };
// per-series fill keyed by a category value (scope-identity selector)
const seriesColor = (entity, prop, value, hex) => ({
  properties: { fill: { solid: { color: { expr: { Literal: { Value: `'${hex}'` } } } } } },
  selector: { data: [{ scopeId: { Comparison: { ComparisonKind: 0,
    Left: { Column: { Expression: { SourceRef: { Entity: entity } }, Property: prop } },
    Right: { Literal: { Value: `'${value}'` } } } } }] },
});
const titleText = (t) => ({ title: [{ properties: { show: litBool(true), text: litStr(t) } }] });

function visual(name, pos, visualType, queryState, extraQuery = {}, objects = null, vco = null) {
  const v = { $schema: VC, name,
    position: { x: pos[0], y: pos[1], z: pos[4], width: pos[2], height: pos[3], tabOrder: pos[4] },
    visual: { visualType, query: { queryState, ...extraQuery } } };
  if (objects) v.visual.objects = objects;
  if (vco) v.visual.visualContainerObjects = vco; // title/background/border live here
  return v;
}

// static title/subtitle textbox (no query); paragraphs must be the native array
function textbox(name, pos, paragraphs) {
  return { $schema: VC, name,
    position: { x: pos[0], y: pos[1], z: pos[4], width: pos[2], height: pos[3], tabOrder: pos[4] },
    visual: { visualType: "textbox",
      objects: { general: [{ properties: { paragraphs } }] },
      visualContainerObjects: {
        background: [{ properties: { show: litBool(false) } }],
        border: [{ properties: { show: litBool(false) } }],
      } } };
}
const run = (value, sizePx, color, bold = false) => ({ value,
  textStyle: Object.assign({ fontFamily: "Barlow", fontSize: `${sizePx}px`, color }, bold ? { fontWeight: "bold" } : {}) });

const pages = [];

// PAGE 1 — Panorama
{
  const vs = [];
  // page title + one-line description of what the report covers
  vs.push(textbox(vid(), [20, 12, 1240, 64, 5], [
    { textRuns: [run("Customer Complaints Analysis", 22, "#e7e5e0", true)], horizontalTextAlignment: "left" },
    { textRuns: [run("Bank of America · consumer complaints filed with the CFPB, 2017–2023", 12, "#96928a")], horizontalTextAlignment: "left" },
  ]));
  // uniform 20px vertical rhythm: title→cards→slicers→charts, matching the 20px h-gaps
  const kpiUnits = { value: [{ properties: { labelDisplayUnits: litEnum("0") } }] };
  ["# Complaints", "Monetary Relief Rate", "Untimely Rate", "Avg Lag (days)"].forEach((m, i) =>
    vs.push(visual(vid(), [20 + i * 310, 96, 290, 150, 10 + i], "cardVisual", { Data: roleProj([measure(m)]) }, {}, kpiUnits)));
  vs.push(visual(vid(), [20, 266, 300, 76, 20], "slicer", { Values: roleProj([column("Date", "year")]) }, {}, dropdown));
  vs.push(visual(vid(), [340, 266, 460, 76, 21], "slicer", { Values: roleProj([column("Taxonomy", "product")]) }, {}, dropdown));
  vs.push(visual(vid(), [820, 266, 440, 76, 22], "slicer", { Values: roleProj([column("Channel", "submitted_via")]) }, {}, dropdown));
  vs.push(visual(vid(), [20, 362, 610, 334, 30], "columnChart",
    { Category: roleProj([column("Date", "year")]), Y: roleProj([measure("# Complaints")]) }));
  vs.push(visual(vid(), [650, 362, 610, 334, 31], "barChart",
    { Category: roleProj([column("Taxonomy", "product")]), Y: roleProj([measure("# Complaints")]) }, sortBy(measure("# Complaints"))));
  pages.push({ id: P.panorama, name: "Overview", visuals: vs });
}

// PAGE 2 — Crecimiento y canal
{
  const vs = [];
  vs.push(visual(vid(), [20, 40, 610, 320, 10], "columnChart",
    { Category: roleProj([column("Date", "year")]), Y: roleProj([measure("# Complaints")]) }));
  // brand emphasis (mirrors the HTML): Web is the focal channel (amber), the rest
  // muted slate — instead of the 7-way rainbow the theme palette would rotate
  vs.push(visual(vid(), [650, 40, 610, 320, 11], "columnChart",
    { Category: roleProj([column("Date", "year")]), Series: roleProj([column("Channel", "channel_group")]), Y: roleProj([measure("# Complaints")]) },
    {}, { dataPoint: [seriesColor("Channel", "channel_group", "Web", "#C27C35"), seriesColor("Channel", "channel_group", "Other", "#6B7A8D")] },
    titleText("Complaints by year — Web vs other channels")));
  // month_abbr now has sortByColumn=month in the model, so it sorts Jan→Dec
  vs.push(visual(vid(), [20, 380, 1240, 320, 12], "columnChart",
    { Category: roleProj([column("Date", "month_abbr")]), Y: roleProj([measure("# Complaints")]) }));
  pages.push({ id: P.growth, name: "Growth & channel", visuals: vs });
}

// PAGE 3 — Resolucion
{
  const vs = [];
  // full width + word-wrapped row headers so the long product/issue names don't
  // push the value columns (No Relief Rate, # Closed) off the right edge
  vs.push(visual(vid(), [20, 40, 1240, 300, 10], "pivotTable",
    { Rows: roleProj([column("Taxonomy", "product"), column("Taxonomy", "issue")]),
      Values: roleProj([measure("No Relief Rate"), measure("# Closed")]) },
    {}, { rowHeaders: [{ properties: { wordWrap: litBool(true) } }] }));
  vs.push(visual(vid(), [20, 360, 610, 340, 11], "barChart",
    { Category: roleProj([column("Taxonomy", "product")]), Y: roleProj([measure("Monetary Relief Rate")]) }, sortBy(measure("Monetary Relief Rate"))));
  // replaces the decomposition tree (interactive, reads empty on load) with the
  // static Q3 scatter: volume (# Closed) vs unfavorable resolution (No Relief Rate)
  vs.push(visual(vid(), [650, 360, 610, 340, 12], "scatterChart",
    { Category: roleProj([column("Taxonomy", "product")]),
      X: roleProj([measure("# Closed")]),
      Y: roleProj([measure("No Relief Rate")]) },
    {}, { categoryLabels: [{ properties: { show: litBool(true) } }] },
    titleText("Volume vs no-relief rate, by product")));
  pages.push({ id: P.resolution, name: "Resolution", visuals: vs });
}

// PAGE 4 — Timeliness
{
  const vs = [];
  vs.push(visual(vid(), [20, 40, 610, 660, 10], "columnChart",
    { Category: roleProj([column("Date", "year")]), Y: roleProj([measure("Untimely Rate")]) }));
  vs.push(visual(vid(), [650, 40, 610, 660, 11], "barChart",
    { Category: roleProj([column("Taxonomy", "product")]), Y: roleProj([measure("Untimely Rate")]) }, sortBy(measure("Untimely Rate"))));
  pages.push({ id: P.timeliness, name: "Timeliness", visuals: vs });
}

// ---- write (idempotent: wipe each page's visuals/ first) ----
for (const pg of pages) {
  const dir = path.join(PAGES, pg.id);
  const vdir = path.join(dir, "visuals");
  fs.rmSync(vdir, { recursive: true, force: true });
  fs.mkdirSync(vdir, { recursive: true });
  fs.writeFileSync(path.join(dir, "page.json"), JSON.stringify({
    $schema: PAGE_SCHEMA, name: pg.id, displayName: pg.name,
    displayOption: "FitToPage", height: 720, width: 1280,
  }, null, 2));
  for (const v of pg.visuals) {
    fs.mkdirSync(path.join(vdir, v.name), { recursive: true });
    fs.writeFileSync(path.join(vdir, v.name, "visual.json"), JSON.stringify(v, null, 2));
  }
}
fs.writeFileSync(path.join(PAGES, "pages.json"), JSON.stringify({
  $schema: "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/pagesMetadata/1.1.0/schema.json",
  pageOrder: pages.map((p) => p.id), activePageName: pages[0].id,
}, null, 2));

console.log("wrote", pages.length, "pages:", pages.map((p) => `${p.name}(${p.visuals.length}v)`).join(", "));
