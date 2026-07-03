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

function visual(name, pos, visualType, queryState, extraQuery = {}, objects = null) {
  const v = { $schema: VC, name,
    position: { x: pos[0], y: pos[1], z: pos[4], width: pos[2], height: pos[3], tabOrder: pos[4] },
    visual: { visualType, query: { queryState, ...extraQuery } } };
  if (objects) v.visual.objects = objects;
  return v;
}

const pages = [];

// PAGE 1 — Panorama
{
  const vs = [];
  const kpiUnits = { value: [{ properties: { labelDisplayUnits: litEnum("0") } }] };
  ["# Complaints", "Monetary Relief Rate", "Untimely Rate", "Avg Lag (days)"].forEach((m, i) =>
    vs.push(visual(vid(), [20 + i * 310, 64, 290, 150, 10 + i], "cardVisual", { Data: roleProj([measure(m)]) }, {}, kpiUnits)));
  vs.push(visual(vid(), [20, 232, 300, 52, 20], "slicer", { Values: roleProj([column("Date", "year")]) }));
  vs.push(visual(vid(), [340, 232, 460, 52, 21], "slicer", { Values: roleProj([column("Taxonomy", "product")]) }));
  vs.push(visual(vid(), [820, 232, 440, 52, 22], "slicer", { Values: roleProj([column("Channel", "submitted_via")]) }));
  vs.push(visual(vid(), [20, 300, 610, 400, 30], "columnChart",
    { Category: roleProj([column("Date", "year")]), Y: roleProj([measure("# Complaints")]) }));
  vs.push(visual(vid(), [650, 300, 610, 400, 31], "barChart",
    { Category: roleProj([column("Taxonomy", "product")]), Y: roleProj([measure("# Complaints")]) }, sortBy(measure("# Complaints"))));
  pages.push({ id: P.panorama, name: "Panorama", visuals: vs });
}

// PAGE 2 — Crecimiento y canal
{
  const vs = [];
  vs.push(visual(vid(), [20, 40, 610, 320, 10], "columnChart",
    { Category: roleProj([column("Date", "year")]), Y: roleProj([measure("# Complaints")]) }));
  vs.push(visual(vid(), [650, 40, 610, 320, 11], "columnChart",
    { Category: roleProj([column("Date", "year")]), Series: roleProj([column("Channel", "submitted_via")]), Y: roleProj([measure("# Complaints")]) }));
  // No explicit sort: month_abbr has sortByColumn=month in the model, so the
  // category sorts in calendar order once the model is saved and reopened.
  vs.push(visual(vid(), [20, 380, 1240, 320, 12], "columnChart",
    { Category: roleProj([column("Date", "month_abbr")]), Y: roleProj([measure("# Complaints")]) }));
  pages.push({ id: P.growth, name: "Crecimiento y canal", visuals: vs });
}

// PAGE 3 — Resolucion
{
  const vs = [];
  vs.push(visual(vid(), [20, 40, 610, 660, 10], "pivotTable",
    { Rows: roleProj([column("Taxonomy", "product"), column("Taxonomy", "issue")]),
      Values: roleProj([measure("No Relief Rate"), measure("# Closed")]) }));
  vs.push(visual(vid(), [650, 40, 610, 320, 11], "barChart",
    { Category: roleProj([column("Taxonomy", "product")]), Y: roleProj([measure("Monetary Relief Rate")]) }, sortBy(measure("Monetary Relief Rate"))));
  vs.push(visual(vid(), [650, 380, 610, 320, 12], "decompositionTreeVisual",
    { Analyze: roleProj([measure("Monetary Relief Rate")]),
      ExplainBy: roleProj([column("Taxonomy", "product"), column("Taxonomy", "issue"), column("Channel", "submitted_via")]) }));
  pages.push({ id: P.resolution, name: "Resolucion", visuals: vs });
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
