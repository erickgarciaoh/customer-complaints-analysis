/* Phase 3 — Transformation. Step 04: build procedure.
   Populates the star from raw.complaints (cast + surrogate-key resolution).
   Idempotent full rebuild: run after 03_core_model.sql, then EXEC core.usp_build_model.

   Reconciliation criterion (verified): fact rows == raw rows (62.516), i.e. all
   INNER joins matched; aggregates (monetary 14.697, in_progress 1.494,
   lag max 275 / mean 1.225) reproduce Phase 2. */

CREATE OR ALTER PROCEDURE core.usp_build_model
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    /* Rebuild order: fact first (FKs), then dims; reseed identities so
       surrogate keys are deterministic across rebuilds. */
    DELETE FROM core.fact_complaint;
    DELETE FROM core.dim_date;
    DELETE FROM core.dim_taxonomy;
    DELETE FROM core.dim_channel;
    DELETE FROM core.dim_state;
    DELETE FROM core.dim_response;
    DBCC CHECKIDENT ('core.dim_taxonomy', RESEED, 0) WITH NO_INFOMSGS;
    DBCC CHECKIDENT ('core.dim_channel',  RESEED, 0) WITH NO_INFOMSGS;
    DBCC CHECKIDENT ('core.dim_state',    RESEED, 0) WITH NO_INFOMSGS;
    DBCC CHECKIDENT ('core.dim_response', RESEED, 0) WITH NO_INFOMSGS;

    /* ---- dim_date: contiguous calendar over the raw date span ---- */
    DECLARE @dmin DATE = (SELECT MIN(CAST(date_submitted AS date)) FROM raw.complaints);
    DECLARE @dmax DATE = (SELECT MAX(CAST(date_received  AS date)) FROM raw.complaints);

    ;WITH cal AS (
        SELECT @dmin AS d
        UNION ALL
        SELECT DATEADD(day, 1, d) FROM cal WHERE d < @dmax
    )
    INSERT core.dim_date (date_key, full_date, year, quarter, month, month_abbr,
                          day_of_month, day_of_week_iso, day_abbr, is_partial_boundary_year)
    SELECT
        CONVERT(int, CONVERT(char(8), d, 112)),
        d,
        DATEPART(year, d),
        DATEPART(quarter, d),
        DATEPART(month, d),
        LEFT(DATENAME(month, d), 3),
        DATEPART(day, d),
        (DATEPART(weekday, d) + @@DATEFIRST + 5) % 7 + 1,   -- ISO 1=Mon..7=Sun
        LEFT(DATENAME(weekday, d), 3),
        CASE WHEN DATEPART(year, d) IN (2017, 2023) THEN 1 ELSE 0 END
    FROM cal
    OPTION (MAXRECURSION 0);

    /* ---- dim_taxonomy: full-path grain, NULL-safe business key ---- */
    INSERT core.dim_taxonomy (product, sub_product, issue, sub_issue, nk)
    SELECT DISTINCT
        product, sub_product, issue, sub_issue,
        CONCAT(product, N'||', ISNULL(sub_product, N'~NULL~'), N'||',
               issue,   N'||', ISNULL(sub_issue,  N'~NULL~'))
    FROM raw.complaints;

    /* ---- small categorical dims ---- */
    INSERT core.dim_channel (submitted_via)
    SELECT DISTINCT submitted_via FROM raw.complaints;

    INSERT core.dim_state (state_code)
    SELECT DISTINCT state FROM raw.complaints;

    INSERT core.dim_response (response, is_relief, is_monetary_relief, is_in_progress)
    SELECT DISTINCT
        company_response_to_consumer,
        CASE WHEN company_response_to_consumer IN ('Closed with monetary relief','Closed with non-monetary relief') THEN 1 ELSE 0 END,
        CASE WHEN company_response_to_consumer = 'Closed with monetary relief' THEN 1 ELSE 0 END,
        CASE WHEN company_response_to_consumer = 'In progress' THEN 1 ELSE 0 END
    FROM raw.complaints;

    /* ---- fact: cast + resolve surrogate keys ---- */
    INSERT core.fact_complaint (
        complaint_id, date_submitted_key, date_received_key, taxonomy_key,
        channel_key, state_key, response_key, lag_days,
        is_monetary_relief, is_any_relief, is_timely, is_in_progress)
    SELECT
        CAST(r.complaint_id AS int),
        CONVERT(int, CONVERT(char(8), CAST(r.date_submitted AS date), 112)),
        CONVERT(int, CONVERT(char(8), CAST(r.date_received  AS date), 112)),
        t.taxonomy_key,
        ch.channel_key,
        s.state_key,
        rp.response_key,
        DATEDIFF(day, CAST(r.date_submitted AS date), CAST(r.date_received AS date)),
        CASE WHEN r.company_response_to_consumer = 'Closed with monetary relief' THEN 1 ELSE 0 END,
        CASE WHEN r.company_response_to_consumer IN ('Closed with monetary relief','Closed with non-monetary relief') THEN 1 ELSE 0 END,
        CASE WHEN r.timely_response = 'Yes' THEN 1 WHEN r.timely_response = 'No' THEN 0 ELSE NULL END,
        CASE WHEN r.company_response_to_consumer = 'In progress' THEN 1 ELSE 0 END
    FROM raw.complaints r
    JOIN core.dim_taxonomy t
        ON t.nk = CONCAT(r.product, N'||', ISNULL(r.sub_product, N'~NULL~'), N'||',
                         r.issue,   N'||', ISNULL(r.sub_issue,  N'~NULL~'))
    JOIN core.dim_channel  ch ON ch.submitted_via = r.submitted_via
    JOIN core.dim_state    s  ON s.state_code      = r.state
    JOIN core.dim_response rp ON rp.response        = r.company_response_to_consumer;
END;
GO

-- EXEC core.usp_build_model;
