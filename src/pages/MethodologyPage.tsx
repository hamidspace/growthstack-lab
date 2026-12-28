import { Link } from 'react-router-dom';
import { Badge, Card, CardBody } from '../components/ui';
import { CATEGORY_DEFINITIONS, BANDS } from '../features/seo-audit/engines/config';
import { METHODOLOGY_VERSION } from '../features/seo-audit/engines/config';
import { STANDING_LIMITATIONS } from '../features/seo-audit/engines/audit';
import { SEO_AUDIT } from '../config/site';

const CATEGORY_NOTES: Record<string, string> = {
  metadata: 'Title tag, meta description and their lengths.',
  headings: 'H1 presence and count, heading order, empty or duplicate headings, outline depth.',
  technical: 'Language, viewport, charset, HTTPS, favicon, landmark structure, content depth.',
  indexability: 'Canonical tag, robots meta, X-Robots-Tag when visible, robots.txt by proxy of the meta tag only.',
  images: 'Alt attribute presence, declared dimensions, lazy loading, usable src values.',
  links: 'Empty hrefs, placeholder links, anchor text quality, internal link presence, rel on external links.',
  structuredData: 'JSON-LD presence, parseability and recognised schema types.',
  social: 'Open Graph and Twitter card tags.',
};

function bandRange(min: number, index: number): string {
  const upper = index === 0 ? 100 : BANDS[index - 1].min - 1;
  return `${min}–${upper}`;
}


export function MethodologyPage() {
  const total = CATEGORY_DEFINITIONS.reduce((sum, category) => sum + category.weightPct, 0);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <Badge tone="info">Methodology v{METHODOLOGY_VERSION}</Badge>
      <h1 className="mt-3 text-2xl font-semibold text-slate-900 sm:text-3xl">{SEO_AUDIT.name} methodology</h1>
      <p className="mt-3 text-sm text-slate-600">
        This page is the full scoring contract. If a finding cannot be traced to a rule below, it should not be in the
        report.
      </p>

      <Card className="mt-6">
        <CardBody>
          <h2 className="text-sm font-semibold text-slate-900">Score composition</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2">Domain</th>
                  <th className="py-2">Weight</th>
                  <th className="py-2">What it measures</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CATEGORY_DEFINITIONS.map((category) => (
                  <tr key={category.id}>
                    <td className="py-2 font-medium text-slate-800">{category.label}</td>
                    <td className="py-2 text-slate-600">{category.weightPct}%</td>
                    <td className="py-2 text-slate-600">{CATEGORY_NOTES[category.id] ?? ''}</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2 font-semibold text-slate-900">Total</td>
                  <td className="py-2 font-semibold text-slate-900">{total}%</td>
                  <td className="py-2 text-slate-500">Weights always sum to 100</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardBody>
          <h2 className="text-sm font-semibold text-slate-900">How each check converts to points</h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-600">
            <li>Pass = full weight.</li>
            <li>Review (partially met, or a judgement call) = half weight.</li>
            <li>Fail = zero.</li>
            <li>Not tested = excluded from both the earned points and the denominator, so it can never inflate the score.</li>
          </ul>
          <p className="mt-3 text-sm text-slate-600">
            The overall score is the weighted average of the domains that were testable. Coverage shows how much of the
            total weight could actually run.
          </p>
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardBody>
          <h2 className="text-sm font-semibold text-slate-900">Bands</h2>
          <ul className="mt-2 grid gap-1 text-sm text-slate-600 sm:grid-cols-2">
            {BANDS.map((band, index) => (
              <li key={band.label}>
                <span className="font-medium text-slate-800">{bandRange(band.min, index)}</span> {band.label}
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardBody>
          <h2 className="text-sm font-semibold text-slate-900">Stated limitations</h2>
          <ul className="mt-2 space-y-2 text-sm text-slate-600">
            {STANDING_LIMITATIONS.map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <p className="mt-6 text-sm text-slate-600">
        Ready to run it on a page?{' '}
        <Link to={SEO_AUDIT.route} className="font-medium text-brand-700 hover:text-brand-900">
          Open {SEO_AUDIT.name}
        </Link>
        .
      </p>
    </div>
  );
}


