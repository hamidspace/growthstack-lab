---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: a60f8e46820ea466ef0868a20e79d739_f148f533e28411f189bc525400248c00
    ReservedCode1: PXkqhtt516hKptsrQUarvqdBWdV/TPOEjQiy83Fd0B0xM7xyoMUPh0pjrTwiymeVXlOFYekdvMFrFSymVfAYNJNN1LruV/FWwNFM3TD0Wh2tXj8tQlYz9gUYxr3XJTL1yvRuephSFogZ3Zb/eMp3d0/6khMht9DL/2qQYGLPoJMDeBnwCnDEwTgmbUc=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: a60f8e46820ea466ef0868a20e79d739_f148f533e28411f189bc525400248c00
    ReservedCode2: PXkqhtt516hKptsrQUarvqdBWdV/TPOEjQiy83Fd0B0xM7xyoMUPh0pjrTwiymeVXlOFYekdvMFrFSymVfAYNJNN1LruV/FWwNFM3TD0Wh2tXj8tQlYz9gUYxr3XJTL1yvRuephSFogZ3Zb/eMp3d0/6khMht9DL/2qQYGLPoJMDeBnwCnDEwTgmbUc=
---

# Tool 05 — Content Gap & Competitor Compare

**Route:** `/tools/content-gap`
**Status:** live
**Cost:** 0 — no keyword database, no SERP API, no ranking data.

## Why this tool exists

Paid "content gap" tools compare keyword sets pulled from a licensed index (Ahrefs, Semrush, Similarweb). None of that
data is available on a free plan, and inventing it would be dishonest. What *is* available is the competitor page
itself. This tool compares documents on evidence a page can prove: vocabulary, heading structure, metadata, schema
types and link counts.

## Inputs

| Slot | Accepted |
| --- | --- |
| Your page | URL, pasted HTML, or uploaded `.html` |
| Competitors | URL (added one at a time), pasted HTML separated by `---PAGE---` or `<!--PAGE-->`, or multiple uploaded `.html` files |

Competitors accumulate in a list you can remove from before running. Each competitor is a separate page; no site-wide
crawl is performed.

## Profiling a page (`profilePage`)

For each page, after stripping `script`, `style`, `noscript`, `template` and `svg`:

- `wordCount` from the visible text (first 400 000 characters to bound memory);
- `terms` — lowercase words of ≥ 3 letters, stop-words removed, ranked by frequency, capped at 120;
- `headingCount`, `questionHeadings` (headings starting with what/who/why/how/when/where/which/can/do/does/is/are);
- `title`, `metaDescription`;
- `schemaTypes` from every `application/ld+json` block, including nested `@graph`;
- `internalLinks` / `externalLinks` split by comparing hostnames with the page URL (external when no URL is known);
- `images`, `imagesMissingAlt`.

## Comparing (`compareContent`)

1. **Gap terms** — terms present on at least `minCompetitorCount` (default 2, or all competitors when fewer exist)
   competitor pages and absent from yours, ranked by pages using it then by total occurrences, capped at
   `maxGapTerms` (40).
2. **Shared terms** — terms used by both, shown as chips with your count.
3. **Coverage** — `coveragePct = shared ÷ union of both vocabularies`.
4. **Unique competitor terms** — terms you never use at any frequency; a deliberately looser signal than gap terms.
5. **Structural rows** — word count, heading count, question headings, schema types, internal links, external links,
   images, images missing alt, plus one row per competitor-only schema type. Each row compares your value against the
   competitor average with a ±15 % dead band: `ahead`, `even`, `behind`, or `info` for non-directional metrics such as
   "images missing alt" (lower is better) and schema type counts.

Everything is deterministic: the same inputs return the same ordering, so two runs can be diffed.

## Honesty boundaries

`limitations` on every report states that the comparison:

- uses no search volume, keyword difficulty, CPC or SERP feature data;
- uses no ranking, traffic or backlink data;
- only compares the pages supplied — not the competitor's full site;
- treats vocabulary frequency as a proxy for topical coverage, not for relevance;
- cannot see content rendered client-side after load;
- cannot judge whether a missing term *should* be added — that remains an editorial decision.

The UI never prints the words "keyword volume" next to a number, because no such number exists here.

## Exports

- CSV of gap terms (`term, yours, competitor_total, competitor_pages`).
- Clipboard copy of the ranked gap list with coverage percentage.

## Tests

`src/features/content-gap/engines/compare.test.ts` covers profiling (metadata, schema, link classification, stop-word
removal, question headings), gap-term detection and threshold filtering, coverage bounds, the eight-plus structural
rows including a schema difference, determinism across runs, and multi-competitor averaging.
`src/features/content-gap/services/split-pages.ts` handles the `---PAGE---` / `<!--PAGE-->` batch format and rejects
sections that are not HTML.
*（内容由AI生成，仅供参考）*
