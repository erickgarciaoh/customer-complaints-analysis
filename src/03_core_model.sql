/* Phase 3 — Transformation. Step 03: star-schema DDL (schema `core`).
   Run against database: customer_complaints.

   Light star: fact_complaint (grain = complaint) + conformed dims.
   Design notes (from Phase 2 findings, docs/data-quality-findings.md):
   - dim_taxonomy is a single full-path dimension at grain
     (product, sub_product, issue, sub_issue). The CFPB taxonomy is NOT a
     strict tree: 13 issues and 15 sub-issues are reused across parents, so the
     natural key is the full path (`nk`), not the label.
   - company_public_response is intentionally excluded (no signal, Phase 2 §3.4).
   - is_timely is nullable: NULL = "In progress", excluded from timeliness denom. */

IF SCHEMA_ID('core') IS NULL EXEC('CREATE SCHEMA core');
GO

IF OBJECT_ID('core.fact_complaint') IS NOT NULL DROP TABLE core.fact_complaint;
IF OBJECT_ID('core.dim_date')       IS NOT NULL DROP TABLE core.dim_date;
IF OBJECT_ID('core.dim_taxonomy')   IS NOT NULL DROP TABLE core.dim_taxonomy;
IF OBJECT_ID('core.dim_channel')    IS NOT NULL DROP TABLE core.dim_channel;
IF OBJECT_ID('core.dim_state')      IS NOT NULL DROP TABLE core.dim_state;
IF OBJECT_ID('core.dim_response')   IS NOT NULL DROP TABLE core.dim_response;
GO

CREATE TABLE core.dim_date (
    date_key         INT      NOT NULL PRIMARY KEY,      -- yyyymmdd
    full_date        DATE     NOT NULL,
    year             SMALLINT NOT NULL,
    quarter          TINYINT  NOT NULL,
    month            TINYINT  NOT NULL,
    month_abbr       CHAR(3)  NOT NULL,
    day_of_month     TINYINT  NOT NULL,
    day_of_week_iso  TINYINT  NOT NULL,                  -- 1=Mon..7=Sun
    day_abbr         CHAR(3)  NOT NULL,
    -- Phase 2 caveat baked into the model: 2017 (from May) and 2023 (to Aug) are partial.
    is_partial_boundary_year BIT NOT NULL,
    CONSTRAINT uq_dim_date_full UNIQUE (full_date)
);

CREATE TABLE core.dim_taxonomy (
    taxonomy_key INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    product      NVARCHAR(200) NOT NULL,
    sub_product  NVARCHAR(200) NULL,          -- structural NULL = not applicable
    issue        NVARCHAR(200) NOT NULL,
    sub_issue    NVARCHAR(200) NULL,          -- structural NULL = not applicable
    nk           NVARCHAR(700) NOT NULL,      -- NULL-safe business key over the full path
    CONSTRAINT uq_dim_taxonomy_nk UNIQUE (nk)
);

CREATE TABLE core.dim_channel (
    channel_key   INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    submitted_via NVARCHAR(50) NOT NULL,
    CONSTRAINT uq_dim_channel UNIQUE (submitted_via)
);

CREATE TABLE core.dim_state (
    state_key  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    state_code CHAR(2) NOT NULL,               -- 50 states + DC
    CONSTRAINT uq_dim_state UNIQUE (state_code)
);

CREATE TABLE core.dim_response (
    response_key       INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    response           NVARCHAR(60) NOT NULL,
    is_relief          BIT NOT NULL,           -- monetary or non-monetary
    is_monetary_relief BIT NOT NULL,
    is_in_progress     BIT NOT NULL,
    CONSTRAINT uq_dim_response UNIQUE (response)
);
GO

CREATE TABLE core.fact_complaint (
    complaint_id       INT NOT NULL PRIMARY KEY,         -- degenerate dimension (natural key)
    date_submitted_key INT NOT NULL,
    date_received_key  INT NOT NULL,
    taxonomy_key       INT NOT NULL,
    channel_key        INT NOT NULL,
    state_key          INT NOT NULL,
    response_key       INT NOT NULL,
    lag_days           INT NOT NULL,                     -- received - submitted, validated >= 0
    is_monetary_relief BIT NOT NULL,
    is_any_relief      BIT NOT NULL,
    is_timely          BIT NULL,                         -- NULL = In progress
    is_in_progress     BIT NOT NULL,
    CONSTRAINT fk_fact_date_sub FOREIGN KEY (date_submitted_key) REFERENCES core.dim_date(date_key),
    CONSTRAINT fk_fact_date_rec FOREIGN KEY (date_received_key)  REFERENCES core.dim_date(date_key),
    CONSTRAINT fk_fact_taxonomy FOREIGN KEY (taxonomy_key)       REFERENCES core.dim_taxonomy(taxonomy_key),
    CONSTRAINT fk_fact_channel  FOREIGN KEY (channel_key)        REFERENCES core.dim_channel(channel_key),
    CONSTRAINT fk_fact_state    FOREIGN KEY (state_key)          REFERENCES core.dim_state(state_key),
    CONSTRAINT fk_fact_response FOREIGN KEY (response_key)       REFERENCES core.dim_response(response_key)
);
GO
