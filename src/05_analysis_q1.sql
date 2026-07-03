/* Phase 4 — Analysis. Q1: Is the rise in complaints real or a boundary artifact?
   Schema `analysis`. Volume is dated by date_submitted (CFPB receipt date).

   Story (verified against the star):
   - Comparable May 1-Aug 28 window: flat/declining 2017->2019, real growth from
     2021 (+30% YoY). Honest cumulative growth ~+65%, not the +140% headline.
   - Channel mix: net growth is entirely Web (share 64% -> 87%); non-web volume
     is flat. Supports "complaining got easier".
   - Product mix: growth led by checking / cards / credit reporting; mortgage fell. */

IF SCHEMA_ID('analysis') IS NULL EXEC('CREATE SCHEMA analysis');
GO

/* Q1a: monthly trend line (full span; partial months at both ends included). */
CREATE OR ALTER VIEW analysis.v_q1_monthly_trend AS
SELECT
    d.year,
    d.month,
    DATEFROMPARTS(d.year, d.month, 1) AS month_start,
    COUNT(*)                          AS n_complaints
FROM core.fact_complaint f
JOIN core.dim_date d ON d.date_key = f.date_submitted_key
GROUP BY d.year, d.month;
GO

/* Q1b: honest annual view. Calendar count is misleading at the boundaries
   (2017 from May, 2023 to Aug); the May 1-Aug 28 window is present in all 7
   years and is the apples-to-apples growth measure. */
CREATE OR ALTER VIEW analysis.v_q1_annual AS
SELECT
    d.year,
    COUNT(*)                                                   AS n_calendar,
    MAX(CAST(d.is_partial_boundary_year AS int))               AS is_partial_year,
    SUM(CASE WHEN d.month IN (5,6,7)
              OR (d.month = 8 AND d.day_of_month <= 28)
             THEN 1 ELSE 0 END)                                AS n_may_aug_window
FROM core.fact_complaint f
JOIN core.dim_date d ON d.date_key = f.date_submitted_key
GROUP BY d.year;
GO

/* Q1c: channel mix by year — tests whether growth is a channel-shift artifact. */
CREATE OR ALTER VIEW analysis.v_q1_channel_by_year AS
SELECT
    d.year,
    ch.submitted_via,
    COUNT(*)                                                                    AS n_complaints,
    CAST(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY d.year) AS decimal(5,2)) AS pct_within_year
FROM core.fact_complaint f
JOIN core.dim_date d      ON d.date_key    = f.date_submitted_key
JOIN core.dim_channel ch  ON ch.channel_key = f.channel_key
GROUP BY d.year, ch.submitted_via;
GO

/* Q1d: product mix by year — which products drove the real growth. */
CREATE OR ALTER VIEW analysis.v_q1_product_by_year AS
SELECT
    d.year,
    t.product,
    COUNT(*)                                                                    AS n_complaints,
    CAST(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY d.year) AS decimal(5,2)) AS pct_within_year
FROM core.fact_complaint f
JOIN core.dim_date d     ON d.date_key     = f.date_submitted_key
JOIN core.dim_taxonomy t ON t.taxonomy_key = f.taxonomy_key
GROUP BY d.year, t.product;
GO
