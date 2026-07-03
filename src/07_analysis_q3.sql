/* Phase 4 — Analysis. Q3: Where does the bank actually lose?
   Resolution rates over CLOSED complaints only (In progress excluded from the
   denominator). Unfavorable outcome = closed without any relief.

   Finding: volume != pain. Checking/cards lead by volume but have the LOWEST
   no-relief rate (~60%) and high monetary relief (30-33%). The worst
   unfavorable-resolution pockets are debt collection (88%), credit reporting
   (81%) and money transfer (80%). BIT columns cast to int for SUM. */

CREATE OR ALTER VIEW analysis.v_q3_product_resolution AS
SELECT
    t.product,
    COUNT(*)                                       AS n_total,
    SUM(1 - CAST(f.is_in_progress AS int))         AS n_closed,
    CAST(100.0 * SUM(CAST(f.is_monetary_relief AS int)) / NULLIF(SUM(1 - CAST(f.is_in_progress AS int)),0) AS decimal(5,2)) AS monetary_pct,
    CAST(100.0 * SUM(CAST(f.is_any_relief AS int))      / NULLIF(SUM(1 - CAST(f.is_in_progress AS int)),0) AS decimal(5,2)) AS any_relief_pct,
    CAST(100.0 * (SUM(1 - CAST(f.is_in_progress AS int)) - SUM(CAST(f.is_any_relief AS int)))
                                                        / NULLIF(SUM(1 - CAST(f.is_in_progress AS int)),0) AS decimal(5,2)) AS no_relief_pct
FROM core.fact_complaint f
JOIN core.dim_taxonomy t ON t.taxonomy_key = f.taxonomy_key
GROUP BY t.product;
GO

/* Product x Issue matrix. small_sample flags cells with < 100 closed complaints
   (rates unreliable — e.g. Student loan n=39). */
CREATE OR ALTER VIEW analysis.v_q3_product_issue_resolution AS
SELECT
    t.product,
    t.issue,
    COUNT(*)                                       AS n_total,
    SUM(1 - CAST(f.is_in_progress AS int))         AS n_closed,
    CAST(100.0 * SUM(CAST(f.is_monetary_relief AS int)) / NULLIF(SUM(1 - CAST(f.is_in_progress AS int)),0) AS decimal(5,2)) AS monetary_pct,
    CAST(100.0 * SUM(CAST(f.is_any_relief AS int))      / NULLIF(SUM(1 - CAST(f.is_in_progress AS int)),0) AS decimal(5,2)) AS any_relief_pct,
    CAST(100.0 * (SUM(1 - CAST(f.is_in_progress AS int)) - SUM(CAST(f.is_any_relief AS int)))
                                                        / NULLIF(SUM(1 - CAST(f.is_in_progress AS int)),0) AS decimal(5,2)) AS no_relief_pct,
    CASE WHEN SUM(1 - CAST(f.is_in_progress AS int)) < 100 THEN 1 ELSE 0 END AS small_sample
FROM core.fact_complaint f
JOIN core.dim_taxonomy t ON t.taxonomy_key = f.taxonomy_key
GROUP BY t.product, t.issue;
GO
