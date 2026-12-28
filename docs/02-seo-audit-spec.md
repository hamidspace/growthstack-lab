# 02 — SEO Audit Pro Specification

Route: `/tools/seo-audit` · Methodology version: `1.0.0`

## 1. Inputs

Three ways to supply a page. All produce the same `AuditRequest`:

| Source | Field | Notes |
| --- | --- | --- |
| `url` | `pageUrl` | Browser `fetch`, 15 s timeout, 3 MB cap, redirected URL recorded |
| `paste` | `html` | Raw HTML pasted by the user |
| `upload` | `html` + `fileName` | Single `.html`/`.htm` file read locally with `FileReader` |

URL mode is subject to browser CORS: a cross-origin page without permissive headers
cannot be read. When that happens the audit reports a CORS/timeout failure and asks the
user to paste or upload the HTML instead. It never guesses at the page contents.

## 2. Extraction (`engines/extract.ts`)

`extractPage(html, pageUrl?, xRobotsTag?)` returns `ExtractedPage`:

- `title`, `titleLength`
- `metaDescription`, `metaDescriptionLength`
- `metaRobots[]`, `canonical`, `canonicalCount`
- `lang`, `charset`, `viewport`, `favicon`
- `headings[]` — level, text, position
- `images[]` — `src`, `resolvedSrc`, `alt`, `hasAltAttribute`, `width`, `height`, `loading`
- `links[]` — `href`, `resolvedHref`, `text`, `rel`, `target`, `isExternal`, `isPlaceholder`
- `structuredData[]` — `raw`, `parsed`, `error`, `types`
- `openGraph{}`, `twitter{}`
- `semanticCounts` — header/nav/main/footer/article/section
- `wordCount`, `htmlBytes`, `servedOverHttps`, `xRobotsTag?`

Extraction is regex/`DOMParser` based and runs entirely in the browser.

## 3. Rule domains and weights

| Category | Weight | Rules cover |
| --- | --- | --- |
| Metadata | 20% | title presence, length, quality; description presence, length |
| Technical SEO | 20% | lang, viewport, charset, HTTPS, favicon, landmarks, content depth |
| Headings | 15% | H1 presence/singularity, hierarchy jumps, empty/duplicate headings, outline sections |
| Indexability signals | 15% | canonical presence/singularity/validity/cross-origin, meta robots noindex, X-Robots-Tag, robots.txt |
| Images | 10% | missing alt, dimensions, lazy loading, missing src |
| Internal links | 10% | empty href, anchor text, placeholder href, internal presence, external `rel` |
| Structured data | 5% | JSON-LD presence, validity, types |
| Social metadata | 5% | OG title/description/image/url-type, Twitter card |

30+ rules ship in `rules/*.rules.ts`. Each rule returns a `RuleResult` with `ruleId`,
`category`, `title`, `status`, `severity`, `weight`, `points`, `evidence[]`,
`explanation`, `recommendation`, `effort` and an optional `notTestedReason`.

## 4. Rule statuses

| Status | Meaning | Points |
| --- | --- | --- |
| `pass` | Requirement satisfied | 10 of 10 |
| `warning` | Partially satisfied or borderline | 5 of 10 |
| `fail` | Requirement violated | 0 of 10 |
| `not-tested` | Cannot be determined from the supplied input | `null`, excluded from the denominator |

`not-tested` exists so the tool never pretends to know something it cannot see. Examples
that are always `not-tested` for pasted/uploaded HTML: `robots.txt` reachability,
`X-Robots-Tag`, served-over-HTTPS status.

Deliberately absent: any broken-link rule. Verifying links requires fetching hundreds of
remote URLs, which the browser-only model cannot do honestly.

## 5. Scoring

1. For each category: `score = 100 × Σpoints / Σweight` over **tested** rules only.
2. Overall score is the weighted mean of category scores, using the weights in §3,
   re-normalised across categories that have at least one tested rule.
3. Coverage is `Σweight of tested rules / Σweight of all rules` across the whole audit.

## 6. Bands

| Range | Band |
| --- | --- |
| 90–100 | Excellent |
| 80–89 | Good |
| 60–79 | Needs Improvement |
| 40–59 | Poor |
| 0–39 | Critical |
| no tested rules | Not scored |

## 7. Result object

`AuditResult` carries `auditId` (`aud-…`), `source`, `sourceLabel`, `auditedAt`,
`pageUrl`, `pageHost`, `methodologyVersion`, `score`, `band`, `coveragePct`,
`categories[]`, `rules[]`, `counts`, `extracted`, `limitations[]`, `partial`, `notes[]`.

`partial` is `true` whenever the source is `paste` or `upload`, and the notes explain why.
`limitations[]` always includes `STANDING_LIMITATIONS`.

## 8. UI contract

Result screen: score summary (score, band, coverage, counts, partial warning) followed by
eight tabs — Overview, Issues, Metadata, Headings, Technical, Images, Links, Structured
data. Overview lists the first six priority issues plus the extracted snapshot and the
limitations panel. Each tab shows its category header (pass / to fix / not tested, score,
weight) and the full rule list with evidence, explanation, recommendation and effort.

Priority ordering: `fail` before `warning`, then severity (critical → informational), then
heavier rule weight first.

## 9. PDF report

`buildAuditPdf(result)` is a pure function returning a `jsPDF` document;
`downloadAuditPdf(result)` triggers the download named
`SEO-Audit-<domain>-YYYY-MM-DD.pdf`.

Sections: header (brand, report date, methodology version, source label, audit id) →
score block (score, band, coverage, counts, partial warning) → category table (weight,
score, pass / fix / not tested) → priority table (up to 15 findings) → per-category
findings (Check / Status / Findings / Why it matters) → limitations → footer (owner,
WhatsApp, GitHub, and the statement that the report contains no ranking, traffic,
backlink or performance data) → page numbers.

## 10. Out of scope (stated in-product)

Rankings, traffic estimates, backlink profiles, keyword data, Core Web Vitals / field
performance, crawl-scale site audits, competitor comparison. Anything in this list is a
paid engagement, not a score this tool can produce.
*（内容由AI生成，仅供参考）*
