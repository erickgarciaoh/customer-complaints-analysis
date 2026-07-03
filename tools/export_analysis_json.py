"""Phase 4 — export the analysis layer to static JSON for the data-story.

Each analysis view becomes docs/data/<name>.json (array of records). The Q4 odds
ratios are produced separately by q4_propensity_model.py. v_q4_model_input is NOT
exported (it is the 61k-row model input, not a chart source).

Usage: python tools/export_analysis_json.py
"""
import datetime
import decimal
import json
import os

import pyodbc

CONN = (
    "Driver={ODBC Driver 18 for SQL Server};"
    "Server=XTREMUS\\DB001;Database=customer_complaints;"
    "Trusted_Connection=yes;TrustServerCertificate=yes"
)
OUT_DIR = "docs/data"

# name -> (view, order-by). Order-by makes output diffs stable across rebuilds.
DATASETS = {
    "q1_monthly_trend":            ("analysis.v_q1_monthly_trend",          "year, month"),
    "q1_annual":                   ("analysis.v_q1_annual",                 "year"),
    "q1_channel_by_year":          ("analysis.v_q1_channel_by_year",        "year, n_complaints DESC"),
    "q1_product_by_year":          ("analysis.v_q1_product_by_year",        "year, n_complaints DESC"),
    "q2_seasonality":              ("analysis.v_q2_seasonality",            "month"),
    "q3_product_resolution":       ("analysis.v_q3_product_resolution",     "no_relief_pct DESC"),
    "q3_product_issue_resolution": ("analysis.v_q3_product_issue_resolution", "no_relief_pct DESC"),
    "q4_monetary_by_channel":      ("analysis.v_q4_monetary_by_channel",    "monetary_pct DESC"),
    "q5_untimely_by_product":      ("analysis.v_q5_untimely_by_product",    "untimely_pct DESC"),
    "q5_untimely_by_channel":      ("analysis.v_q5_untimely_by_channel",    "untimely_pct DESC"),
    "q5_untimely_by_year":         ("analysis.v_q5_untimely_by_year",       "year"),
}


def jsonable(v):
    if isinstance(v, decimal.Decimal):
        return float(v)
    if isinstance(v, (datetime.date, datetime.datetime)):
        return v.isoformat()
    return v


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    manifest = {"generated_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
                "datasets": {}}

    with pyodbc.connect(CONN) as cx:
        cur = cx.cursor()
        for name, (view, order_by) in DATASETS.items():
            cur.execute(f"SELECT * FROM {view} ORDER BY {order_by}")
            cols = [c[0] for c in cur.description]
            records = [{c: jsonable(v) for c, v in zip(cols, row)} for row in cur.fetchall()]
            path = os.path.join(OUT_DIR, f"{name}.json")
            with open(path, "w", encoding="utf-8") as f:
                json.dump(records, f, ensure_ascii=False, indent=1)
            manifest["datasets"][name] = {"view": view, "rows": len(records), "columns": cols}
            print(f"  {name:30s} {len(records):5d} rows -> {path}")

    with open(os.path.join(OUT_DIR, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"wrote {OUT_DIR}/manifest.json ({len(manifest['datasets'])} datasets)")


if __name__ == "__main__":
    main()
