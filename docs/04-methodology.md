# 04 — Methodology

Version `1.0.0`. This document is the contract behind the score. If the code and this page
ever disagree, the page is wrong — the code is the source of truth, and a test enforces the
weights and band edges.

## 1. What a rule is

Each rule checks one concrete, observable property of a page's HTML:

- `ruleId` — stable identifier, e.g. `metadata.title.length`
- `category` — one of the eight domains
- `status` — `pass` / `warning` / `fail` / `not-tested`
- `severity` — `critical` / `high` / `medium` / `low` / `informational`
- `weight` — the rule's share of its category
- `evidence` — the exact strings found, so the finding can be verified by hand
- `explanation` — why it matters
- `recommendation` — what to change
- `effort` — `quick` / `moderate` / `significant`

## 2. Points

| Status | Points |
| --- | --- |
| pass | 10 |
| warning | 5 |
| fail | 0 |
| not-tested | none — excluded from the denominator |

A warning is half credit because the property exists but is not usable as intended (for
example, an H1 that exists but is duplicated elsewhere).

## 3. Category score

```
score(category) = 100 × Σ points(tested rules) / Σ weight(tested rules)
```

If a category has no tested rules, its score is `null` and it is excluded from the overall
average. It is shown as "Not scored", never as 0.

## 4. Overall score

Weighted mean of category scores over the categories that were scored:

```
overall = Σ (categoryScore × weightPct) / Σ weightPct   [scored categories only]
```

Weights: Metadata 20, Technical 20, Headings 15, Indexability 15, Images 10, Internal
links 10, Structured data 5, Social 5. They sum to 100.

## 5. Coverage

```
coverage = Σ weight(tested rules) / Σ weight(all rules) × 100
```

Coverage is displayed next to the score. A high score on low coverage is not a good
result, and the UI says so explicitly whenever coverage is below full.

## 6. Bands

| Range | Band | Reading |
| --- | --- | --- |
| 90–100 | Excellent | Fundamentals are in place; work is refinement |
| 80–89 | Good | Solid baseline, a few specific fixes remain |
| 60–79 | Needs Improvement | Several fundamentals are missing or weak |
| 40–59 | Poor | Structural problems that cap organic performance |
| 0–39 | Critical | Page is very likely to underperform badly |
| — | Not scored | Nothing could be tested |

## 7. Priority ordering

Issues are surfaced as `fail` first, then `warning`; within a status, higher severity first,
then heavier rule weight. This ordering, not the raw score, drives the "fix these first"
list.

## 8. Standing limitations

Reported with every audit:

1. **Single page, single moment.** The HTML is read once. Rendering, personalisation and
   A/B tests mean a different visitor may see different markup.
2. **No crawl.** Only the supplied page is examined. Site-wide duplication, orphan pages
   and internal link graphs are out of scope.
3. **No external verification.** `robots.txt`, `X-Robots-Tag` and HTTPS serving status are
   `not-tested` unless the input can prove them.
4. **No performance data.** Core Web Vitals and field metrics are not measured.
5. **No ranking, traffic or backlink data.** These are not estimable from HTML, so they are
   not reported, not estimated and not implied.
6. **Pasted or uploaded HTML is partial by definition.** The audit is marked `partial` and
   the notes say why.

## 9. Why exclusions are visible

A scoring model that hides what it cannot see is a marketing device, not a measurement. The
`not-tested` status, the coverage figure and the limitations list exist so a reader can
judge how much of the score is actually evidenced.

## 10. Versioning

`METHODOLOGY_VERSION` follows semver. Any change to rule weights, points, band edges or
category weights is a breaking change and requires a major or minor bump plus an entry in
the roadmap. Every report prints the version it was produced with, so two reports can
always be compared correctly.
*（内容由AI生成，仅供参考）*
