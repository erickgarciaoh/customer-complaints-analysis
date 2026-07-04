# Customer Complaints Analysis

A data-story built on 62,516 CFPB complaints about Bank of America (2017–2023).
The spine of the piece is correcting the naive read of the data: the "+140%
growth" and the "July complaint season" are both boundary artifacts. The point
isn't the charts — it's showing the judgment that catches artifacts before they
become a wrong conclusion.

**[View the live data-story](https://erickgarciaoh.github.io/customer-complaints-analysis/)**

## What's here
- SQL-centric pipeline (raw → processed → analysis) in [src/](src/), built with
  agentic loops: run real SQL against the DB, read the result/error, fix, repeat.
- Interactive data-story in [docs/](docs/) (HTML + ECharts), self-contained and
  hosted on GitHub Pages.
- A Python logistic regression model (odds ratios) for the "what complaint gets
  paid" question in [src/](src/).
- A Power BI report (star-schema model + DAX + PBIR, brand theme) in
  [powerbi/](powerbi/), with captures in `powerbi/captures/`.

## Method
Five business questions were fixed and approved before any dashboarding
(see [docs/data-quality-findings.md](docs/data-quality-findings.md)):

1. Is complaint growth real, or a partial-year boundary artifact?
2. Is there an actual complaint season, or is the July peak an artifact?
3. Where does the bank actually lose (unfavorable resolution / monetary relief)?
4. Which complaint types get paid? (logistic propensity model, odds ratios)
5. Who gets untimely responses?

Each phase of the project (ingestion → data quality → star schema → analysis →
delivery design → build) is its own commit, with SQL and results checked at
every step rather than assumed.

## Stack
- SQL Server (star-schema fact/dim model) as the single source of truth.
- Python (pandas, statsmodels) for the Q4 propensity model, output as static JSON.
- HTML/CSS/JS + ECharts (no build step) for the data-story.
- Power BI + DAX for the additive interactive report.
- Design system: personal brand tokens (color, type, spacing) — no invented palette.

## Reproduce it
1. Load `data/raw/Consumer_Complaints.xlsx` (public CFPB export) via the importer
   stored procedure in `src/`.
2. Run the `src/` scripts in numeric order (raw → processed → analysis).
3. Open `docs/index.html` (or the Pages site) for the data-story.

## Data source
[Consumer Financial Protection Bureau](https://www.consumerfinance.gov/data-research/consumer-complaints/) —
public complaint data, Bank of America subset, 2017–2023.
