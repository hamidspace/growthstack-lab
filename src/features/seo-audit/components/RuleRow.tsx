import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { RuleResult } from '../types';
import { SeverityBadge, StatusBadge } from './StatusBadge';

const EFFORT_LABEL: Record<RuleResult['effort'], string> = {
  quick: 'Quick fix',
  moderate: 'Moderate effort',
  significant: 'Significant effort',
};

export function RuleRow({ rule, defaultOpen = false }: { rule: RuleResult; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <li className="border-b border-slate-100 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50"
      >
        <ChevronDown
          aria-hidden
          className={`mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-slate-900">{rule.title}</span>
            <StatusBadge status={rule.status} />
            {rule.status !== 'pass' && rule.status !== 'not-tested' && <SeverityBadge severity={rule.severity} />}
          </span>
          <span className="mt-0.5 block text-xs text-slate-500">
            {rule.ruleId} · weight {rule.weight} · {EFFORT_LABEL[rule.effort]}
          </span>
        </span>
      </button>

      {open && (
        <div className="space-y-3 px-4 pb-4 pl-11 text-sm text-slate-700">
          {rule.evidence.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">What was found</p>
              <ul className="space-y-1">
                {rule.evidence.map((item) => (
                  <li key={item} className="break-words rounded bg-slate-50 px-2 py-1 font-mono text-xs text-slate-700">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Why it matters</p>
            <p>{rule.explanation}</p>
          </div>

          {rule.status !== 'pass' && (
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {rule.status === 'not-tested' ? 'How to test it' : 'Recommendation'}
              </p>
              <p>{rule.recommendation}</p>
            </div>
          )}

          {rule.notTestedReason && (
            <p className="rounded bg-slate-50 px-2 py-1 text-xs text-slate-600">Not tested: {rule.notTestedReason}</p>
          )}
        </div>
      )}
    </li>
  );
}

export function RuleList({ rules }: { rules: RuleResult[] }) {
  if (rules.length === 0) {
    return <p className="px-4 py-6 text-sm text-slate-500">No checks exist in this group.</p>;
  }
  return (
    <ul className="divide-y divide-slate-100">
      {rules.map((rule) => (
        <RuleRow key={rule.ruleId} rule={rule} />
      ))}
    </ul>
  );
}
