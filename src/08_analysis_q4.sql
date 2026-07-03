/* Phase 4 — Analysis. Q4: What complaint has a price? (drivers of monetary relief)
   Model scope: CLOSED complaints only (In progress has no resolution yet).

   The inferential centerpiece is a logistic propensity model fitted in Python
   (tools/q4_propensity_model.py) reading v_q4_model_input; output odds ratios ->
   docs/data/q4_odds_ratios.json. Finding: vs checking (reference), every other
   product is far less likely to get monetary relief (credit reporting OR~0.08,
   debt collection ~0.09, student loan ~0.06, mortgage ~0.26); channel Referral
   ~1.13x vs Web, postal mail ~0.52x. */

/* Model input: one row per closed complaint, binary target + categorical features.
   issue is intentionally omitted (nested in product -> collinear); see Q3. */
CREATE OR ALTER VIEW analysis.v_q4_model_input AS
SELECT
    f.complaint_id,
    CAST(f.is_monetary_relief AS int) AS is_monetary_relief,   -- target
    t.product,
    t.issue,
    ch.submitted_via,
    s.state_code
FROM core.fact_complaint f
JOIN core.dim_taxonomy t  ON t.taxonomy_key = f.taxonomy_key
JOIN core.dim_channel ch  ON ch.channel_key = f.channel_key
JOIN core.dim_state   s   ON s.state_key    = f.state_key
WHERE f.is_in_progress = 0;
GO

/* Descriptive marginal: monetary relief rate by channel (over closed). */
CREATE OR ALTER VIEW analysis.v_q4_monetary_by_channel AS
SELECT
    ch.submitted_via,
    SUM(1 - CAST(f.is_in_progress AS int))                                                          AS n_closed,
    CAST(100.0 * SUM(CAST(f.is_monetary_relief AS int)) / NULLIF(SUM(1 - CAST(f.is_in_progress AS int)),0) AS decimal(5,2)) AS monetary_pct
FROM core.fact_complaint f
JOIN core.dim_channel ch ON ch.channel_key = f.channel_key
GROUP BY ch.submitted_via;
GO
