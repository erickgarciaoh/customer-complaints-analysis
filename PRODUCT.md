# Product

## Register

brand

## Users
Recruiters, hiring managers, and fellow analysts who reach this page from a
portfolio link or CV. They skim on a laptop, often for under two minutes, deciding
whether the author can do rigorous analysis and communicate it. The page must be
readable and demonstrable **autonomously** — no author present to narrate.

## Product Purpose
A single-page data-story on 62,516 CFPB complaints about Bank of America
(2017–2023). It exists to prove analytical judgment, not just charting: the spine
of the piece is **correcting the naive read** of the data (the "+140% growth" and
the "July complaint season" are boundary artifacts). Success = a visitor leaves
convinced the author separates signal from artifact, quantifies uncertainty, and
tells the truth about limits.

## Brand Personality
Sober, rigorous, quietly confident. "Architectural Restraint meets Editorial
Authority" (personal-brand-design v2.0). Rigor is the aesthetic — nothing
decorative, every element structural or informational. The voice states findings
plainly and declares its own limits; it never hypes.

## Anti-references
- **Generic BI dashboard** (Power BI default cool-gray, filter bars, KPI grid for
  its own sake). This is a *story*, not a tool.
- **AI-slop landing page**: cream/parchment body bg, a tracked-uppercase eyebrow
  above every section, the hero-metric template (big gradient number + supporting
  stats), identical icon+heading card grids, gradient text, side-stripe callouts.
- **Editorial-magazine pastiche**: drop caps, italic-serif broadsheet affectation.
  The brand is editorial-*restraint*, not a magazine cover — the serif is for
  headlines, not decoration.
- Overclaiming: no causal language the data can't support (selection bias is real).

## Design Principles
1. **Correct the record.** Each act leads with the naive belief, then overturns it
   with the evidence. The myth-bust is the through-line, not a footnote.
2. **Show the work.** Real charts from a real SQL star schema; method disclosed
   (logistic model, Wilson intervals); uncertainty drawn, not hidden.
3. **One point per view.** Every chart makes exactly one claim (brand emphasis
   pattern: mute everything, amber the one thing). Anti-bloatware.
4. **Honest by construction.** Declare limits inline; hypotheses labeled as
   hypotheses, never as facts.
5. **Identity-preserving.** Derive all type/color/space from the committed brand
   tokens; craft (contrast, rhythm, motion) is added on top, identity is not
   reinvented.

## Accessibility & Inclusion
WCAG 2.1 AA: body text ≥4.5:1, large/label ≥3:1 (verify muted grays, don't assume).
Color never the sole encoding — legends, direct labels, and the amber-vs-neutral
emphasis pattern carry identity (the brand categorical palette fails CVD as a 7-way
rotation, so it is avoided). `prefers-reduced-motion` honored on every animation.
Semantic HTML landmarks; charts backed by an accessible table/summary.
