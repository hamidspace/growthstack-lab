import { Card, CardBody } from '../components/ui';
import { SITE } from '../config/site';

const DOCS: { title: string; file: string; body: string }[] = [
  {
    title: 'Product overview',
    file: 'docs/01-product-overview.md',
    body: 'What GrowthStack Lab is, who it serves, and the honest positioning of each tool.',
  },
  {
    title: 'SEO Audit Pro specification',
    file: 'docs/02-seo-audit-spec.md',
    body: 'Inputs, extraction fields, the eight rule domains, weights, bands and report contents.',
  },
  {
    title: 'Architecture',
    file: 'docs/03-architecture.md',
    body: 'Client-first structure, feature folders, engine boundaries and the Firebase Spark hosting model.',
  },
  {
    title: 'Methodology',
    file: 'docs/04-methodology.md',
    body: 'The scoring contract: points per status, coverage, bands and the list of things this audit does not measure.',
  },
  {
    title: 'Roadmap',
    file: 'docs/05-roadmap.md',
    body: 'Phase 1–8 delivery plan, what is done, what is next, and the definition of done used for each phase.',
  },
  {
    title: 'Tool 02 — Bulk Meta Rewriter',
    file: 'docs/06-tool-02-meta-rewriter.md',
    body: 'Batch input formats, rewrite rules, character budgets, duplicate detection and what the tool refuses to invent.',
  },
  {
    title: 'Tool 03 — Schema Markup Generator',
    file: 'docs/07-tool-03-schema-generator.md',
    body: 'The seven supported schema.org types, required versus recommended fields, validation rules and deployment steps.',
  },
  {
    title: 'Tool 04 — Delivery & Page Weight Check',
    file: 'docs/08-tool-04-page-weight.md',
    body: 'The twelve weighted markup checks, how the score is normalised, what a markup review can and cannot say about Core Web Vitals, and the CORS fallback.',
  },
  {
    title: 'Tool 05 — Content Gap & Competitor Compare',
    file: 'docs/09-tool-05-content-gap.md',
    body: 'How competitor pages are tokenised and compared, the gap-term ranking rules, the eight structural rows, and why no keyword volume is claimed.',
  },
];

export function DocsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Documentation</h1>
      <p className="mt-2 text-sm text-slate-600">
        The specifications behind the tools live in the repository, so anyone can read the rules before trusting a
        score.
      </p>

      <div className="mt-6 space-y-3">
        {DOCS.map((doc) => (
          <Card key={doc.file}>
            <CardBody>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">{doc.title}</h2>
                <code className="rounded bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-500">{doc.file}</code>
              </div>
              <p className="mt-1 text-sm text-slate-600">{doc.body}</p>
              <a
                href={`${SITE.github}/blob/main/${doc.file}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-xs font-medium text-brand-700 hover:text-brand-900"
              >
                Read on GitHub
              </a>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}


