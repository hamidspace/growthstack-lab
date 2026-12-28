# GrowthStack Lab

**Live:** https://seoauditpro.web.app · **Repo:** https://github.com/hamid-digitalmarketer/seo-audit-pro (private)

## Live

- Hosting site `seoauditpro` in Firebase project `my-1st-web-app-ef52d`, deployed with irebase deploy --only hosting:seoauditpro.

**Marketing Intelligence. Simplified.** — a small lab of browser-based marketing tools by
[Muhammad Hamid](https://abouthamid.web.app/), starting with **SEO Audit Pro**.

Live tool: `/tools/seo-audit` · Methodology: [`docs/04-methodology.md`](docs/04-methodology.md)

Also live: `/tools/meta-rewriter` ([`docs/06`](docs/06-tool-02-meta-rewriter.md)) and
`/tools/schema-generator` ([`docs/07`](docs/07-tool-03-schema-generator.md))

## What it does

Audits a single page — by URL, pasted HTML or uploaded `.html` file — against 30+ SEO rules
in eight weighted domains, shows every rule outcome with evidence, and produces a branded
PDF. Everything runs in the browser: pasted HTML and uploaded files are never sent to a
server.

It deliberately does **not** report rankings, traffic, backlinks, keyword data or Core Web
Vitals. Those cannot be measured from page HTML, so they are not estimated.

## Stack

Vite 5 · React 18 · TypeScript 5.6 · Tailwind 3 · React Router 6 · jsPDF + autotable ·
Vitest + jsdom · Firebase Hosting (static, Spark plan)

## Local development

```bash
npm install --ignore-scripts   # required on this machine: see note below
npm run dev                    # http://localhost:5173
npm run typecheck
npm test
npm run build && npm run preview
```

> **Note on `--ignore-scripts`:** the project path on the author's machine contains a
> space, which breaks the esbuild postinstall step. Scripts are skipped and the native
> binaries are used directly; build and tests behave identically.

## Project layout

```
docs/                         specifications (product, spec, architecture, methodology, roadmap)
src/app/                      shell + router
src/config/                   brand, owner, links, WhatsApp presets
src/features/seo-audit/
  engines/                    extract, score, audit, config (weights + bands)
  rules/                      eight rule modules
  services/                   URL fetch, paste/upload normalising
  reports/                    PDF builder
  components/                 dashboard, input panel, score summary, rule row
  tests/                      config, score, rules, audit suites
src/features/meta-rewriter/   batch meta rewrite (types, engines, services, pages)
src/features/schema-generator/ JSON-LD builder + field specs + validation
src/features/leads/           lead schema (zod), Firestore REST submit, capture panel
src/pages/                    Home, Tools, Methodology, Docs, About, 404
```

## Configuration

`src/config/site.ts` — brand, owner links, `firebaseProject`, `baseUrl` and their
`*Verified` flags. The flags start `false`; they must only be flipped once the deployed
domain is confirmed, so the UI never advertises an unverified canonical.

`src/config/contact.ts` — WhatsApp number and message presets.

## Deployment

Static hosting on Firebase. `firebase.json` sets the SPA rewrite, `public: "dist"` and
cache headers; `.firebaserc` names the project and Hosting site.

```bash
npm run build
firebase deploy --only hosting:seoauditpro --project <project-id>
```

CI: `.github/workflows/firebase-hosting.yml` builds and deploys on push to `main` using the
`FIREBASE_SERVICE_ACCOUNT` secret, and produces a preview channel for pull requests.

## Tests

| Suite | Covers |
| --- | --- |
| `config.test.ts` | weights sum to 100, semver methodology version, band edges |
| `score.test.ts` | not-tested excluded from denominator, warning half credit, weighted overall, issue ordering |
| `rules.test.ts` | `not-tested` rules carry no points and a reason; no broken-link rule exists |
| `audit.test.ts` | end-to-end result contract, partial flag for pasted HTML, error on empty input, PDF generation |
| `rewrite.test.ts` | brand-suffix stripping, word-boundary truncation, title/description budgets, duplicate grouping, batch summary |
| `build-schema.test.ts` | JSON-LD shape per type, required-field errors, absolute URL checks, FAQ/breadcrumb minimums, ISO currency |
| `leads.test.ts` | zod lead validation, Firestore typed-value document, submit success / rules rejection / network failure |

## Lead capture

Lead capture is optional and off by default. Set `VITE_ENABLE_LEAD_STORAGE=true` plus
`VITE_FIREBASE_PROJECT_ID` and `VITE_FIREBASE_API_KEY` to make the form appear, and deploy
`firestore.rules` (`leads` accepts a validated create, all reads are denied). Without that
configuration the panel keeps pointing at WhatsApp and says it cannot accept submissions.

## License

Source is published for review and portfolio purposes. Contact the author before reuse.
*（内容由AI生成，仅供参考）*
