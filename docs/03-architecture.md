# 03 — Architecture

## Shape

Client-first single page application. No backend, no server-side rendering, no database in
P0. The audit engine is a pure TypeScript library that runs in the browser, so the same
code is exercised by unit tests in Node/jsdom and by the app in the browser.

```
src/
  app/            App shell (layout, scroll restore, route meta) + router
  components/
    layout/       Header, Footer, WhatsAppFab
    ui/           Card, CardBody, Badge, LinkButton primitives
  config/         site.ts (brand, owner, links), contact.ts (WhatsApp presets)
  features/
    seo-audit/
      engines/    config.ts (weights, bands), extract.ts, score.ts, audit.ts
      rules/      one module per category + helpers.ts
      services/   fetch-page.ts (URL mode), input.ts (paste/upload normalising)
      reports/    pdf.ts (jsPDF build)
      components/ dashboard, input panel, score summary, rule row, badges, lead capture
      hooks/      useAudit.ts
      pages/      SeoAuditPage.tsx
      types/      the single source of truth for the result contract
      tests/      config, score, rules, audit suites
  hooks/          useSeo.ts (title, description, OG, canonical)
  pages/          Home, Tools, Methodology, Docs, About, NotFound
  styles/         globals.css (Tailwind layers)
```

## Why this shape

- **Feature folders** keep a tool and its rules together. Adding tool 02 does not touch
  tool 01.
- **Engine free of React** means scoring can be unit tested without a DOM, and the same
  functions can later run in a Worker or a CLI without change.
- **Config as data** (`CATEGORY_DEFINITIONS`, `BANDS`, `METHODOLOGY_VERSION`) means the
  published methodology and the running code cannot drift; a test asserts the weights sum
  to 100 and the band edges are exactly `[90, 80, 60, 40, 0]`.
- **Single `types/index.ts`** for SEO Audit means the dashboard, the PDF and the tests all
  compile against one contract.

## Engine boundaries

| Layer | May depend on | Must not depend on |
| --- | --- | --- |
| `types` | nothing | any runtime module |
| `engines/config` | `types` | DOM, React |
| `engines/extract` | `types`, `DOMParser` | React, network |
| `rules/*` | `types`, `helpers` | React, network, other rules |
| `engines/score` | `types`, `config` | React, DOM |
| `engines/audit` | all of the above, `services` | React |
| `components` / `pages` | engines, hooks, ui | each other's internals |

## Data flow

```
input (url | paste | upload)
   → services/input.ts or services/fetch-page.ts  → PreparedHtml
   → engines/extract.ts                            → ExtractedPage
   → rules/*.rules.ts (runAllRules)                → RuleResult[]
   → engines/score.ts                              → CategoryScore[] + overall + coverage
   → AuditResult                                   → dashboard / PDF
```

## Error handling

`AuditError` carries a discriminating `kind` so the UI can explain the failure in plain
language: CORS / network, timeout, not-HTML content type, truncated body, empty HTML,
unreadable file. Nothing is swallowed into a zero score.

## Hosting

- Static build (`vite build` → `dist/`) served by Firebase Hosting on the Spark plan.
- SPA rewrite: every path returns `index.html` so deep links like
  `/tools/seo-audit/methodology` work.
- Custom headers for cache control on hashed assets; HTML is not cached long.
- Optional Firestore is reserved for later lead capture; P0 writes nothing to it and the
  client is not initialised.

## Runtime configuration

`src/config/site.ts` holds `firebaseProject`, `baseUrl` and the `*Verified` flags. They
start as placeholders and must be replaced with the real project id and Hosting URL once
deployment is verified — the flags exist so the UI never shows an unverified domain as
canonical.

## Testing

Vitest + jsdom. Suites: config invariants, scoring mathematics, rule status honesty, and
end-to-end audit (including PDF generation). The npm scripts are `test` (single run) and
`test:watch`.

## Known environment constraint

On this Windows machine `npm install` must be run with `--ignore-scripts`, because the
esbuild postinstall step fails when the project path contains a space. Consuming code calls
the native binaries directly, so this does not affect build or test results.
*（内容由AI生成，仅供参考）*
