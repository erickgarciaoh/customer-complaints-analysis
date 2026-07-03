"""Phase 4 — Q4: logistic propensity model for monetary relief.

Reads analysis.v_q4_model_input (one row per CLOSED complaint) and fits an
interpretable logistic regression:

    is_monetary_relief ~ C(product) + C(submitted_via) + C(state_code)

Modeling decision (declared): `issue` is NOT a co-regressor. Issue is nested
under product (Phase 2 finding: the taxonomy is hierarchical), so product+issue
together would be near-collinear and destroy the odds-ratio interpretation.
Issue-level detail is covered descriptively in Q3. Reference levels are the modal
category of each factor, so every odds ratio reads as "vs the most common case".

Output: docs/data/q4_odds_ratios.json (odds ratios + 95% CIs + p-values + meta).

Usage: python tools/q4_propensity_model.py
"""
import json
import os

import numpy as np
import pandas as pd
import pyodbc
import statsmodels.formula.api as smf

CONN = (
    "Driver={ODBC Driver 18 for SQL Server};"
    "Server=XTREMUS\\DB001;Database=customer_complaints;"
    "Trusted_Connection=yes;TrustServerCertificate=yes"
)
OUT = "docs/data/q4_odds_ratios.json"


def main():
    with pyodbc.connect(CONN) as cx:
        df = pd.read_sql("SELECT * FROM analysis.v_q4_model_input", cx)

    # Reference = modal level of each factor => odds ratios read "vs most common".
    ref_product = df["product"].mode()[0]
    ref_channel = df["submitted_via"].mode()[0]
    ref_state = df["state_code"].mode()[0]

    formula = (
        "is_monetary_relief ~ "
        f"C(product, Treatment(reference={ref_product!r})) + "
        f"C(submitted_via, Treatment(reference={ref_channel!r})) + "
        f"C(state_code, Treatment(reference={ref_state!r}))"
    )
    model = smf.logit(formula, data=df).fit(disp=False)

    params = model.params
    conf = model.conf_int()
    pvals = model.pvalues

    def clean(term):
        # "C(product, Treatment(reference='...'))[T.Mortgage]" -> ("product","Mortgage")
        factor = term.split("(", 1)[1].split(",", 1)[0]
        level = term.split("[T.", 1)[1].rstrip("]")
        return factor, level

    # per-level counts, to flag tiny/degenerate levels (e.g. Email n=2 => separation)
    level_n = {
        "product": df["product"].value_counts().to_dict(),
        "submitted_via": df["submitted_via"].value_counts().to_dict(),
        "state_code": df["state_code"].value_counts().to_dict(),
    }

    def fin(x):
        # exp() overflows to inf on separated levels; JSON has no Infinity.
        v = float(np.exp(x))
        return round(v, 3) if np.isfinite(v) else None

    rows = []
    for term in params.index:
        if term == "Intercept" or "[T." not in term:
            continue
        factor, level = clean(term)
        n = int(level_n[factor].get(level, 0))
        ci_low, ci_high = fin(conf.loc[term, 0]), fin(conf.loc[term, 1])
        rows.append({
            "factor": factor,
            "level": level,
            "n": n,
            "odds_ratio": fin(params[term]),
            "ci_low": ci_low,
            "ci_high": ci_high,
            "p_value": float(pvals[term]),
            # unreliable if separated (non-finite CI) or too few observations
            "reliable": bool(ci_low is not None and ci_high is not None and n >= 30),
        })
    rows.sort(key=lambda r: (r["odds_ratio"] is not None, r["odds_ratio"]), reverse=True)

    payload = {
        "meta": {
            "question": "Q4 - What complaint has a price? (drivers of monetary relief)",
            "n_closed": int(len(df)),
            "base_rate_monetary": round(float(df["is_monetary_relief"].mean()), 4),
            "pseudo_r2_mcfadden": round(float(model.prsquared), 4),
            "references": {"product": ref_product, "submitted_via": ref_channel, "state_code": ref_state},
            "note": "issue excluded (nested in product -> collinear); see Q3 for issue-level detail",
        },
        "odds_ratios": rows,
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    print(f"n={len(df)} base_rate={payload['meta']['base_rate_monetary']:.3f} "
          f"pseudo_R2={payload['meta']['pseudo_r2_mcfadden']:.3f}")
    print("Top product/channel drivers (OR vs reference):")
    for r in rows:
        if r["factor"] in ("product", "submitted_via") and r["reliable"]:
            print(f"  {r['factor']:14s} {r['level'][:38]:38s} OR={r['odds_ratio']:.2f} "
                  f"[{r['ci_low']:.2f},{r['ci_high']:.2f}] p={r['p_value']:.1e}")
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
