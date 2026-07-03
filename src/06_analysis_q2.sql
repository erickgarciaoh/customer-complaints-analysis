/* Phase 4 — Analysis. Q2: Is there a real complaint season?
   Myth-bust. The naive month-of-year over all 7 years shows a July spike, but
   that is a boundary artifact: July has 7 years of data while Sep-Dec have only
   6 (no 2023) and Jan-Apr only 6 (no 2017). On complete years (2018-2022) the
   seasonal index flattens to a mild +-10% band (Feb 88 low, Apr 108 high) and
   July sits at ~100 (dead average). There is no July complaint season. */
CREATE OR ALTER VIEW analysis.v_q2_seasonality AS
WITH m AS (
    SELECT
        d.month,
        COUNT(*)                                                        AS n_all_years,
        SUM(CASE WHEN d.year BETWEEN 2018 AND 2022 THEN 1 ELSE 0 END)   AS n_complete_years
    FROM core.fact_complaint f
    JOIN core.dim_date d ON d.date_key = f.date_submitted_key
    GROUP BY d.month
)
SELECT
    m.month,
    m.n_all_years,
    m.n_complete_years,
    CAST(m.n_complete_years / 5.0 AS decimal(7,1))                                      AS avg_per_complete_year,
    -- 100 = the average month on complete years; deviations are the seasonal signal.
    CAST(100.0 * (m.n_complete_years / 5.0)
         / (SUM(m.n_complete_years) OVER () / 60.0) AS decimal(5,1))                    AS seasonal_index
FROM m;
GO
