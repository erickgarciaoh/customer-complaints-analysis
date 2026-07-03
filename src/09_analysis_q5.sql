/* Phase 4 — Analysis. Q5: Who gets the untimely responses?
   Untimely = is_timely = 0. Denominator = evaluable (is_timely IS NOT NULL;
   In progress excluded). Wilson 95% score intervals (z=1.96, z2=3.8416) because
   untimely counts are small and the normal approximation misbehaves near 0.
   Wilson: center=(p+z2/2n)/(1+z2/n); margin=z*sqrt((p(1-p)+z2/4n)/n)/(1+z2/n).

   Finding: the headline driver is TIME, not product. Untimely was ~0.1%
   (2017-2019), spiked to 10.98% in 2021 (the volume-surge year, see Q1), then
   4.4% / 6.8%. Product differences are secondary: debt collection (6.4%) and
   credit reporting (6.3%) vs mortgage (0.24%) with non-overlapping Wilson CIs. */

CREATE OR ALTER VIEW analysis.v_q5_untimely_by_product AS
WITH agg AS (
    SELECT t.product,
        SUM(CASE WHEN f.is_timely IS NOT NULL THEN 1 ELSE 0 END) AS n_eval,
        SUM(CASE WHEN f.is_timely = 0        THEN 1 ELSE 0 END)  AS n_untimely
    FROM core.fact_complaint f
    JOIN core.dim_taxonomy t ON t.taxonomy_key = f.taxonomy_key
    GROUP BY t.product
), w AS (
    SELECT product, n_eval, n_untimely,
        1.0*n_untimely/NULLIF(n_eval,0) AS p, CAST(n_eval AS float) AS n
    FROM agg
)
SELECT product, n_eval, n_untimely,
    CAST(100.0*p AS decimal(5,2)) AS untimely_pct,
    CAST(100.0*((p + 3.8416/(2*n)) - 1.96*SQRT((p*(1-p) + 3.8416/(4*n))/n)) / (1 + 3.8416/n) AS decimal(5,2)) AS wilson_low,
    CAST(100.0*((p + 3.8416/(2*n)) + 1.96*SQRT((p*(1-p) + 3.8416/(4*n))/n)) / (1 + 3.8416/n) AS decimal(5,2)) AS wilson_high
FROM w;
GO

CREATE OR ALTER VIEW analysis.v_q5_untimely_by_channel AS
WITH agg AS (
    SELECT ch.submitted_via,
        SUM(CASE WHEN f.is_timely IS NOT NULL THEN 1 ELSE 0 END) AS n_eval,
        SUM(CASE WHEN f.is_timely = 0        THEN 1 ELSE 0 END)  AS n_untimely
    FROM core.fact_complaint f
    JOIN core.dim_channel ch ON ch.channel_key = f.channel_key
    GROUP BY ch.submitted_via
), w AS (
    SELECT submitted_via, n_eval, n_untimely,
        1.0*n_untimely/NULLIF(n_eval,0) AS p, CAST(n_eval AS float) AS n
    FROM agg
)
SELECT submitted_via, n_eval, n_untimely,
    CAST(100.0*p AS decimal(5,2)) AS untimely_pct,
    CAST(100.0*((p + 3.8416/(2*n)) - 1.96*SQRT((p*(1-p) + 3.8416/(4*n))/n)) / (1 + 3.8416/n) AS decimal(5,2)) AS wilson_low,
    CAST(100.0*((p + 3.8416/(2*n)) + 1.96*SQRT((p*(1-p) + 3.8416/(4*n))/n)) / (1 + 3.8416/n) AS decimal(5,2)) AS wilson_high
FROM w;
GO

/* By year: reveals the 2021 operational spike (ties to the Q1 volume surge). */
CREATE OR ALTER VIEW analysis.v_q5_untimely_by_year AS
WITH agg AS (
    SELECT d.year,
        COUNT(*)                                                AS n_total,
        SUM(CASE WHEN f.is_timely IS NOT NULL THEN 1 ELSE 0 END) AS n_eval,
        SUM(CASE WHEN f.is_timely = 0        THEN 1 ELSE 0 END)  AS n_untimely
    FROM core.fact_complaint f
    JOIN core.dim_date d ON d.date_key = f.date_submitted_key
    GROUP BY d.year
), w AS (
    SELECT year, n_total, n_eval, n_untimely,
        1.0*n_untimely/NULLIF(n_eval,0) AS p, CAST(n_eval AS float) AS n
    FROM agg
)
SELECT year, n_total, n_eval, n_untimely,
    CAST(100.0*p AS decimal(5,2)) AS untimely_pct,
    CAST(100.0*((p + 3.8416/(2*n)) - 1.96*SQRT((p*(1-p) + 3.8416/(4*n))/n)) / (1 + 3.8416/n) AS decimal(5,2)) AS wilson_low,
    CAST(100.0*((p + 3.8416/(2*n)) + 1.96*SQRT((p*(1-p) + 3.8416/(4*n))/n)) / (1 + 3.8416/n) AS decimal(5,2)) AS wilson_high
FROM w;
GO
