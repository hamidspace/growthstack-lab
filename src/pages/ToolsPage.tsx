import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Card, CardBody } from '../components/ui';
import { SEO_AUDIT, META_REWRITER, SCHEMA_GENERATOR, PAGE_WEIGHT, CONTENT_GAP } from '../config/site';

const PLANNED = [
  'Keyword clustering helper (serp data optional, clearly sourced)',
  'GSC CSV explorer (uploads your own export, never connects to your account)',
  'GA4 traffic quality report from an uploaded export',
  'Content brief builder',
  'Internal link opportunity finder (uses your own sitemap export)',
  'Alt text assistant',
  'Landing page conversion checklist',
  'Email subject line tester',
  'UTM builder with validation',
  'A/B test significance calculator',
  'Sitemap analyser from an uploaded XML file',
  'Marketing budget planner',
];

export function ToolsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Tools</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        Seventeen tools are specified. Five are live. The rest are listed openly so you can see what is shipped versus
        what is still planned — nothing here pretends to be finished.
      </p>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Live</h2>
        <div className="mt-3 space-y-3">
          <Card>
            <CardBody className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{SEO_AUDIT.name}</h3>
                  <Badge tone="success">P0 · Live</Badge>
                </div>
                <p className="mt-1 max-w-2xl text-sm text-slate-600">
                  On-page audit across 8 weighted domains with evidence for every check, transparent scoring, WhatsApp
                  follow-up and a branded PDF.
                </p>
              </div>
              <Link
                to={SEO_AUDIT.route}
                className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Open
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{META_REWRITER.name}</h3>
                  <Badge tone="success">P1 · Live</Badge>
                </div>
                <p className="mt-1 max-w-2xl text-sm text-slate-600">
                  Paste or upload a batch of pages and get proposed titles and descriptions inside your character
                  budgets, with duplicates flagged and CSV/JSON export. Nothing is written back to your CMS.
                </p>
              </div>
              <Link
                to={META_REWRITER.route}
                className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Open
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{SCHEMA_GENERATOR.name}</h3>
                  <Badge tone="success">P1 · Live</Badge>
                </div>
                <p className="mt-1 max-w-2xl text-sm text-slate-600">
                  Build valid JSON-LD for Product, LocalBusiness, FAQPage, Article, Organization, BreadcrumbList and
                  WebSite, with required-field validation before you paste it anywhere.
                </p>
              </div>
              <Link
                to={SCHEMA_GENERATOR.route}
                className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Open
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{PAGE_WEIGHT.name}</h3>
                  <Badge tone="success">P2 · Live</Badge>
                </div>
                <p className="mt-1 max-w-2xl text-sm text-slate-600">
                  A markup-level performance review: HTML bytes, inline script and CSS, render-blocking resources,
                  third-party origins and image stability. No PageSpeed or CrUX call, and it never calls itself a Core
                  Web Vitals score.
                </p>
              </div>
              <Link
                to={PAGE_WEIGHT.route}
                className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Open
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{CONTENT_GAP.name}</h3>
                  <Badge tone="success">P2 · Live</Badge>
                </div>
                <p className="mt-1 max-w-2xl text-sm text-slate-600">
                  Load your page and up to a batch of competitor pages, then compare visible-text vocabulary, heading
                  structure, metadata, schema types and link counts — with the gaps ranked, not invented search volume.
                </p>
              </div>
              <Link
                to={CONTENT_GAP.route}
                className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Open
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </CardBody>
          </Card>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Planned (not built yet)</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {PLANNED.map((item) => (
            <li
              key={item}
              className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-slate-200 bg-white px-3 py-2 text-sm text-slate-600"
            >
              <span>{item}</span>
              <Badge tone="muted">Soon</Badge>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}


