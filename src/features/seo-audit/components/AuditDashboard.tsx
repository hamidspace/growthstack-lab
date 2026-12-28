import { useState } from 'react';
import type { AuditResult, CategoryId, RuleResult } from '../types';
import { Badge, Card, CardBody, CardHeader, CardTitle } from '../../../components/ui';
import { RuleList } from './RuleRow';
import { ScoreSummary } from './ScoreSummary';
import { SeverityBadge, StatusBadge } from './StatusBadge';

interface TabDefinition {
  id: string;
  label: string;
  categories: CategoryId[];
}

const TABS: TabDefinition[] = [
  { id: 'overview', label: 'Overview', categories: [] },
  { id: 'issues', label: 'Priority fixes', categories: [] },
  { id: 'metadata', label: 'Metadata & social', categories: ['metadata', 'social'] },
  { id: 'headings', label: 'Headings', categories: ['headings'] },
  { id: 'technical', label: 'Technical & indexability', categories: ['technical', 'indexability'] },
  { id: 'images', label: 'Images', categories: ['images'] },
  { id: 'links', label: 'Links', categories: ['links'] },
  { id: 'structured', label: 'Structured data', categories: ['structuredData'] },
];

const SEVERITY_ORDER: Record<RuleResult['severity'], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  informational: 4,
};

export function priorityIssues(rules: RuleResult[]): RuleResult[] {
  return rules
    .filter((rule) => rule.status === 'fail' || rule.status === 'warning')
    .sort((a, b) => {
      const severity = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
      if (severity !== 0) return severity;
      if (a.status !== b.status) return a.status === 'fail' ? -1 : 1;
      return b.weight - a.weight;
    });
}

function LimitationsPanel({ result }: { result: AuditResult }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>What this audit does not do</CardTitle>
      </CardHeader>
      <CardBody>
        <ul className="space-y-2 text-sm text-slate-600">
          {result.limitations.map((item) => (
            <li key={item} className="flex gap-2">
              <span aria-hidden className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        {result.notes.length > 0 && (
          <div className="mt-4 rounded-lg bg-slate-50 px-3 py-2">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Run notes</p>
            <ul className="space-y-1 text-xs text-slate-600">
              {result.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function PriorityList({ rules }: { rules: RuleResult[] }) {
  if (rules.length === 0) {
    return (
      <Card>
        <CardBody>
          <p className="text-sm text-slate-600">
            No failing or review-worthy checks were found in the domains that could be tested. Check the coverage figure
            above before treating this as a clean bill of health.
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <ol className="space-y-3">
      {rules.map((rule, index) => (
        <li key={rule.ruleId}>
          <Card>
            <CardBody className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                  {index + 1}
                </span>
                <h3 className="text-sm font-semibold text-slate-900">{rule.title}</h3>
                <StatusBadge status={rule.status} />
                <SeverityBadge severity={rule.severity} />
                <Badge tone="muted">{rule.ruleId}</Badge>
              </div>
              <p className="text-sm text-slate-700">{rule.recommendation}</p>
              {rule.evidence.length > 0 && (
                <ul className="space-y-1">
                  {rule.evidence.slice(0, 3).map((item) => (
                    <li key={item} className="break-words rounded bg-slate-50 px-2 py-1 font-mono text-xs text-slate-600">
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </li>
      ))}
    </ol>
  );
}

function ExtractedSnapshot({ result }: { result: AuditResult }) {
  const { extracted } = result;
  const rows: { label: string; value: string }[] = [
    { label: 'Title', value: extracted.title ?? '(none)' },
    { label: 'Title length', value: `${extracted.titleLength} characters` },
    { label: 'Meta description', value: extracted.metaDescription ?? '(none)' },
    { label: 'Description length', value: `${extracted.metaDescriptionLength} characters` },
    { label: 'Canonical tags', value: String(extracted.canonicalCount) },
    { label: 'Robots meta', value: extracted.metaRobots.length > 0 ? extracted.metaRobots.join(', ') : '(none)' },
    { label: 'X-Robots-Tag', value: extracted.xRobotsTag || '(not visible to this audit)' },
    { label: 'Headings', value: `${extracted.headings.length}` },
    { label: 'Images', value: `${extracted.images.length} (${extracted.images.filter((image) => !image.hasAltAttribute).length} without alt)` },
    { label: 'Links', value: `${extracted.links.length}` },
    { label: 'JSON-LD blocks', value: `${extracted.structuredData.length}` },
    { label: 'Word count', value: `${extracted.wordCount}` },
    { label: 'HTML size', value: `${Math.round(extracted.htmlBytes / 1024)} KB` },
    { label: 'Language', value: extracted.lang ?? '(none)' },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>What the audit read from the page</CardTitle>
      </CardHeader>
      <CardBody className="p-0">
        <dl className="divide-y divide-slate-100">
          {rows.map((row) => (
            <div key={row.label} className="grid grid-cols-1 gap-1 px-4 py-2 sm:grid-cols-[180px_1fr]">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{row.label}</dt>
              <dd className="break-words text-sm text-slate-800">{row.value}</dd>
            </div>
          ))}
        </dl>
      </CardBody>
    </Card>
  );
}

export function AuditDashboard({ result }: { result: AuditResult }) {
  const [tab, setTab] = useState('overview');
  const issues = priorityIssues(result.rules);
  const activeTab = TABS.find((item) => item.id === tab) ?? TABS[0];

  return (
    <div className="space-y-5">
      <ScoreSummary result={result} />

      <div className="overflow-x-auto">
        <div role="tablist" aria-label="Audit sections" className="inline-flex gap-1 rounded-lg bg-slate-100 p-1">
          {TABS.map((item) => {
            const active = item.id === tab;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  active ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {item.id === 'issues' && issues.length > 0 && (
                  <span className="ml-1 rounded-full bg-rose-100 px-1.5 text-[10px] font-semibold text-rose-700">
                    {issues.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-5">
          <PriorityList rules={issues.slice(0, 6)} />
          <ExtractedSnapshot result={result} />
          <LimitationsPanel result={result} />
        </div>
      )}

      {tab === 'issues' && <PriorityList rules={issues} />}

      {tab !== 'overview' && tab !== 'issues' && (
        <div className="space-y-5">
          {activeTab.categories.map((categoryId) => {
            const category = result.categories.find((item) => item.id === categoryId);
            const rules = result.rules.filter((rule) => rule.category === categoryId);
            return (
              <Card key={categoryId}>
                <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>{category?.label ?? categoryId}</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">
                      {rules.filter((rule) => rule.status === 'pass').length} pass ·{' '}
                      {rules.filter((rule) => rule.status === 'fail' || rule.status === 'warning').length} to fix ·{' '}
                      {rules.filter((rule) => rule.status === 'not-tested').length} not tested
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-slate-900">{category?.score ?? '—'}</p>
                    <p className="text-xs text-slate-500">{category?.weightPct ?? 0}% of total score</p>
                  </div>
                </CardHeader>
                <CardBody className="p-0">
                  <RuleList rules={rules} />
                </CardBody>
              </Card>
            );
          })}
          {tab === 'metadata' && <ExtractedSnapshot result={result} />}
        </div>
      )}
    </div>
  );
}
