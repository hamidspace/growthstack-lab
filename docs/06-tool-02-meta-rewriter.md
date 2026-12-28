# 06 — Tool 02: Bulk Meta Rewriter

Route: `/tools/meta-rewriter` · Engine: `src/features/meta-rewriter/engines/rewrite.ts`

Rewrites `<title>` and meta description for a batch of pages so each one fits its display
budget, reuses one keyword once, and does not repeat a duplicate. Everything is
deterministic: the same input and the same options always produce the same output. The tool
composes text from what is already on the page — it does not invent claims, offers, prices
or statistics.

## Inputs

| Path | Detail |
| --- | --- |
| Paste | One HTML document, or several separated by `---PAGE---` / `<!--PAGE-->` |
| Multi-file upload | `.html`, `.htm`, `.xhtml`, read locally with `File.text()` |

Batch splitting falls back to consecutive `<!doctype html>` boundaries when no explicit
separator is present. Every block is parsed with `extractPage` from the SEO Audit engine, so
the rewriter and the auditor can never disagree about what a page's title, description, H1
or word count is. Blocks with no title, description and heading are dropped with a warning
instead of appearing as empty rows.

Guards: batches over 3 MB are rejected with an explanatory message; input without an
`<html>` element is flagged as partial.

## Rewrite rules

| Field | Default budget | Behaviour |
| --- | --- | --- |
| Title | 15–60 characters | Theme comes from the primary keyword, else the H1, else the existing title |
| Description | 70–160 characters | Reuses the existing description, trimmed at a sentence or word boundary |

Options: `brand`, `separator` (default ` | `), `primaryKeyword`, min/max budgets, call to
action (default ` Learn more.`), and `stripBrandSuffix` (default on), which removes an
existing brand tail before re-appending it so the brand never appears twice.

Each rewritten field reports `current`, `proposed`, `changed`, `length`, `status`
(`ok` / `too-long` / `too-short` / `missing`) and a `notes` list explaining every edit. A
missing title or description stays `missing` — the tool does not fabricate one.

## Duplicates

`findDuplicates` groups pages that share a normalised title or description, and every page
in a group carries a duplicate warning. Duplicate detection compares rewritten output, so a
batch that started duplicated and is now unique shows the warning cleared.

## Exports

- CSV (`page,url,field,current,proposed,length,status,notes`) — RFC 4180 quoted.
- JSON — full `BatchRewriteResult` including issues and summary.

## What it will not do

- No CMS write-back, no API calls, no crawling. You copy the output or export the file.
- No keyword research or search-volume claims.
- No generated marketing copy beyond reuse and trimming of existing page text.
- Nothing is uploaded: parsing happens in the browser.

## Tests

`src/features/meta-rewriter/engines/rewrite.test.ts` — 16 assertions covering brand-suffix
stripping (including the trailing-separator case), word-boundary truncation, keyword
precedence in titles, missing/short states, description fallback and keyword prepending,
duplicate grouping, batch warnings and summary counts.
