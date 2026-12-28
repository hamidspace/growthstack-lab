import { ArrowRight, Gauge, Search, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Card, CardBody, LinkButton } from '../components/ui';
import { SEO_AUDIT, META_REWRITER, SCHEMA_GENERATOR, PAGE_WEIGHT, CONTENT_GAP } from '../config/site';
import { presetUrl } from '../config/contact';

const FEATURES = [
  {
    icon: Search,
    title: 'Three honest input paths',
    body: 'A live URL, pasted HTML, or an uploaded page. When a site blocks browser-side fetching you are told, and the paste path produces identical findings.',
  },
  {
    icon: Gauge,
    title: 'Transparent scoring',
    body: 'Every weighted rule shows its evidence, its weight and its effect on the score. Untestable checks are excluded, never counted as passes.',
  },
  {
    icon: ShieldCheck,
    title: 'No over-claiming',
    body: 'No crawl claims, no ranking estimates, no fake page-speed numbers, no invented backlinks. The report says exactly what it inspected.',
  },
];

export function HomePage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-16">
      <section>
        <Badge tone="info">Practical growth intelligence</Badge>
        <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight text-slate-900 sm:text-4xl">
          Free marketing tools that show their work
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-600">
          GrowthStack Lab builds client-side tools for SEO audits, content checks and marketing analytics. Each tool
          states its method, its limits, and the evidence behind every score.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <LinkButton href={SEO_AUDIT.route}>
            Run a free SEO audit
            <ArrowRight aria-hidden className="h-4 w-4" />
          </LinkButton>
          <LinkButton href="/tools" variant="outline">
            Browse all tools
          </LinkButton>
          <LinkButton href={presetUrl('hero')} variant="whatsapp" target="_blank" rel="noopener noreferrer">
            Ask on WhatsApp
          </LinkButton>
        </div>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <Card key={feature.title}>
              <CardBody>
                <Icon aria-hidden className="h-5 w-5 text-brand-700" />
                <h2 className="mt-3 text-sm font-semibold text-slate-900">{feature.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{feature.body}</p>
              </CardBody>
            </Card>
          );
        })}
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-semibold text-slate-900">Available now</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Card>
            <CardBody>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">SEO Audit Pro</h3>
                <Badge tone="success">Live</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                30+ on-page checks across metadata, headings, indexability, images, links, structured data and social
                tags — with a branded PDF report.
              </p>
              <Link
                to={SEO_AUDIT.route}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Open tool
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">{META_REWRITER.name}</h3>
                <Badge tone="success">Live</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                Batch titles and descriptions inside your character budgets, with duplicates flagged and CSV export.
              </p>
              <Link
                to={META_REWRITER.route}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Open tool
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">{SCHEMA_GENERATOR.name}</h3>
                <Badge tone="success">Live</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                Seven schema.org types with required-field validation before you paste the JSON-LD anywhere.
              </p>
              <Link
                to={SCHEMA_GENERATOR.route}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Open tool
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">{PAGE_WEIGHT.name}</h3>
                <Badge tone="success">Live</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                HTML weight, render-blocking resources, third-party origins and image stability — without a paid
                performance API.
              </p>
              <Link
                to={PAGE_WEIGHT.route}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Open tool
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">{CONTENT_GAP.name}</h3>
                <Badge tone="success">Live</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                Compare visible-text coverage and structure against competitor pages — gaps ranked, no search volume
                invented.
              </p>
              <Link
                to={CONTENT_GAP.route}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Open tool
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">More tools in the roadmap</h3>
                <Badge tone="muted">Planned</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                12 further tools are specified in the platform blueprint. They ship one at a time, only when each one
                can be honest about its data sources.
              </p>
            </CardBody>
          </Card>
        </div>
      </section>
    </div>
  );
}




