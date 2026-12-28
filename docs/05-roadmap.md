# 05 — Roadmap

Phase plan for the SEO Audit Pro MVP and the lab around it. A phase is only marked done
when its exit criteria are met and verified.

## Phase 1 — Foundations ✅

Project scaffold (Vite + React + TypeScript + Tailwind), brand config, UI primitives,
layout shell, router, SEO hook.

**Exit:** `npm run build` succeeds; six routes resolve; no placeholder copy on the home
page.

## Phase 2 — Audit engine ✅

Types contract, extraction, eight rule modules (30+ rules), scoring with coverage, bands,
error taxonomy.

**Exit:** unit tests cover config invariants, points maths, `not-tested` honesty and the
end-to-end audit.

## Phase 3 — Result experience ✅

Score summary, eight-tab dashboard, priority issue list, per-rule evidence and
recommendations, extracted page snapshot, limitations panel.

**Exit:** every rule in the result is reachable in the UI; `not-tested` shown as its own
state, never as a failure.

## Phase 4 — Report ✅

Branded PDF (jsPDF + autotable): score block, category table, priority table, per-category
findings, limitations, footer disclaimer, page numbers, deterministic filename.

**Exit:** the PDF is generated from an `AuditResult` in a test and asserts a valid
multi-page document.

## Phase 5 — Site content ✅

Home, Tools (live vs planned, stated honestly), Methodology, Docs index, About, 404.

**Exit:** methodology page matches `engines/config.ts` exactly; no page claims a capability
the code does not have.

## Phase 6 — Delivery pipeline ✅ (live: https://seoauditpro.web.app)

GitHub repository, `.github/workflows/firebase-hosting.yml` (build → deploy on push to
`main`, PR builds for preview), `firebase.json` / `.firebaserc`, Firestore rules (deny all
in P0), `.env.example`, README.

**Exit:** CI is green on `main`; the deployed URL serves the built app; deep links work
thanks to the SPA rewrite.

## Phase 7 — Verified identity ✅

`SITE.baseUrl` / `firebaseProject` set to the live values with both `*Verified` flags
`true`, real canonicals per route, `robots.txt`, `sitemap.xml` (8 URLs), `og-image.png`
(1200×630) wired into every route, and site-level JSON-LD (Organization + WebSite + one
WebApplication per live tool) in `index.html`.

**Exit:** canonical and OG URLs point at the live domain — verified in the deployed HTML.
Search Console submission still needs the owner's Google account, so it stays an owner
action rather than a code change.

## Phase 8 — Next tools (2 of 15 shipped)

Shipped, each with its own spec and tests:

- **Tool 02 — Bulk Meta Rewriter** (`/tools/meta-rewriter`, [`docs/06`](06-tool-02-meta-rewriter.md))
- **Tool 03 — Schema Markup Generator** (`/tools/schema-generator`, [`docs/07`](07-tool-03-schema-generator.md))

Both reuse the audit engine's `extractPage` parser, so tool answers cannot drift from audit
answers.

Lead capture now has a Firestore adapter (`src/features/leads/`) with zod validation mirrored
by `firestore.rules` (`leads` create-only, all reads denied). It stays inert until
`VITE_ENABLE_LEAD_STORAGE=true` and a Firebase web config exist, so the deployed default is
still WhatsApp-only and the UI says so.

Remaining from the planned list — 12 tools: keyword clustering helper, GSC CSV explorer, GA4
traffic quality report, content brief builder, internal link opportunity finder, alt text
assistant, landing page conversion checklist, email subject line tester, UTM builder with
validation, A/B test significance calculator, sitemap analyser, marketing budget planner.

**Exit (per tool):** own spec in `docs/`, own tests, listed on `/tools` only once live.

## Phase 9 — Paid capabilities rebuilt in the client (2 shipped)

The plan was to buy these. They were built instead, with no API key, no server and no
data licence:

- **Tool 04 — Delivery & Page Weight Check** (`/tools/page-weight`, [`docs/08`](08-tool-04-page-weight.md)) —
  replaces the *markup-level* half of PageSpeed Insights: 12 weighted checks over bytes, inline
  payload, render-blocking resources, third-party origins and image stability.
- **Tool 05 — Content Gap & Competitor Compare** (`/tools/content-gap`, [`docs/09`](09-tool-05-content-gap.md)) —
  replaces the page-level half of paid keyword-gap tools: vocabulary, headings, metadata, schema
  and link counts across your page and a batch of competitor pages.

Both declare their boundaries in the UI. Neither prints a metric it cannot compute: no "Core
Web Vitals score", no search volume, no ranking, no backlink count.

**Why this pattern works:** a document contains far more evidence than a paid API exposes at
this price point — it just has to be extracted honestly and labelled precisely. Every future
"needs a paid source" tool should first ask what the document itself can prove.

**Exit:** typecheck clean, tests green, build succeeds, specs in `docs/08`–`docs/09`, two new
URLs in `sitemap.xml`, `/tools` listing five live tools.

## Still deferred (and why)

- **True server-side crawling** — needs Cloud Run/Functions; on Spark the honest answer is the
  URL / paste / upload trio plus explicit CORS messaging.
- **Field data (LCP, CLS, INP) and CrUX** — needs the CrUX API key and site traffic history.
- **Keyword volume, difficulty and SERP features** — licensed data; nothing local can stand in
  for it without inventing numbers.
- **Site-wide competitor crawling** — the tool compares the pages you supply, not a whole domain.
- **Accounts and audit history** — needs a writable store; Spark allows create-only lead writes
  with all reads denied, which is not enough for history.

## Definition of done (every phase)

1. `npm run typecheck` clean.
2. `npm test` green.
3. `npm run build` succeeds.
4. Documented in `docs/`, and the doc matches the code.
5. No claim in the UI that the code cannot back up.
*（内容由AI生成，仅供参考）*
