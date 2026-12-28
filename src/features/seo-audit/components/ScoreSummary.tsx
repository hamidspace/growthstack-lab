import { AlertTriangle, Info } from 'lucide-react';
import type { AuditResult, Band, CategoryId, CategoryScore } from '../types';
import { Badge, Card, CardBody, Progress } from '../../../components/ui';

const BAND_TONE: Record<Band, 'success' | 'info' | 'warning' | 'danger' | 'muted'> = {
  Excellent: 'success',
  Good: 'info',
  'Needs Improvement': 'warning',
  Poor: 'danger',
  Critical: 'danger',
  'Not scored': 'muted',
};

export function bandTone(band: Band) {
  return BAND_TONE[band];
}

function combineScores(categories: CategoryScore[], ids: CategoryId[]): number | null {
  const members = categories.filter((category) => ids.includes(category.id) && category.score !== null);
  if (members.length === 0) return null;
  const totalWeight = members.reduce((sum, category) => sum + category.weightPct, 0);
  if (totalWeight === 0) return null;
  const weighted = members.reduce((sum, category) => sum + (category.score ?? 0) * category.weightPct, 0);
  return Math.round(weighted / totalWeight);
}

function scoreColor(score: number | null): string {
  if (score === null) return 'text-slate-400';
  if (score >= 90) return 'text-emerald-700';
  if (score >= 80) return 'text-brand-700';
  if (score >= 60) return 'text-amber-700';
  return 'text-rose-700';
}

function ScoreDial({ score, band }: { score: number | null; band: Band }) {
  const value = score ?? 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dash = (value / 100) * circumference;
  const stroke = score === null ? '#cbd5e1' : value >= 90 ? '#059669' : value >= 80 ? '#2a5298' : value >= 60 ? '#d97706' : '#e11d48';

  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90" role="img" aria-label={`Overall score ${score ?? 'not scored'}`}>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-semibold ${scoreColor(score)}`}>{score ?? '—'}</span>
        <span className="text-[11px] uppercase tracking-wide text-slate-500">{band}</span>
      </div>
    </div>
  );
}

function ScoreTile({ label, value, hint }: { label: string; value: number | null; hint: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className={`text-xl font-semibold ${scoreColor(value)}`}>{value ?? '—'}</p>
      </div>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

export function ScoreSummary({ result }: { result: Pick<AuditResult, 'score' | 'band' | 'coveragePct' | 'categories' | 'counts' | 'sourceLabel' | 'auditedAt' | 'methodologyVersion' | 'partial'> }) {
  const technical = combineScores(result.categories, ['technical', 'indexability']);
  const onPage = combineScores(result.categories, ['metadata', 'images', 'links', 'social', 'structuredData']);
  const structure = combineScores(result.categories, ['headings']);

  return (
    <Card>
      <CardBody className="space-y-5">
        <div className="flex flex-wrap items-center gap-6">
          <ScoreDial score={result.score} band={result.band} />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold text-slate-900">{result.sourceLabel}</h2>
              <Badge tone={bandTone(result.band)}>{result.band}</Badge>
              {result.partial && <Badge tone="muted">Partial result</Badge>}
            </div>
            <p className="text-sm text-slate-600">
              Audited {new Date(result.auditedAt).toLocaleString()} · methodology v{result.methodologyVersion}
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-slate-600">
              <span className="text-rose-700">{result.counts.critical} critical</span>
              <span className="text-amber-700">{result.counts.high} high</span>
              <span className="text-slate-600">{result.counts.warnings} review</span>
              <span className="text-emerald-700">{result.counts.passed} passed</span>
              <span className="text-slate-500">{result.counts.notTested} not tested</span>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                <span>Check coverage</span>
                <span>{result.coveragePct}% of the score weight was testable</span>
              </div>
              <Progress value={result.coveragePct} />
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ScoreTile label="Overall" value={result.score} hint="Weighted across 8 rule domains" />
          <ScoreTile label="Technical" value={technical} hint="Technical + indexability" />
          <ScoreTile label="On-page" value={onPage} hint="Metadata, images, links, social, schema" />
          <ScoreTile label="Content structure" value={structure} hint="Heading outline quality" />
        </div>

        {result.coveragePct < 80 && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            Checks that cannot run against this input are excluded from the score instead of being counted as passes.
            Treat the score as provisional until coverage is high.
          </p>
        )}

        <p className="flex items-start gap-2 text-xs text-slate-500">
          <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          This is an on-page markup audit. It does not measure rankings, traffic, backlinks or Core Web Vitals.
        </p>
      </CardBody>
    </Card>
  );
}
