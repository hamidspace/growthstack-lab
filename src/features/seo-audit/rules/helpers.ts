import type { AuditSource, CategoryId, ExtractedPage, RuleResult } from '../types';

export interface RuleContext {
  page: ExtractedPage;
  pageUrl: string | null;
  source: AuditSource;
}

type RuleDefinition = Omit<RuleResult, 'points'>;

/**
 * Assigns score points from status:
 *  pass → full weight, warning → half weight, fail → 0, not-tested → excluded.
 * This is the only place points are computed, so "not tested never counts as
 * pass" is structurally guaranteed (brief §7).
 */
export function rule(definition: RuleDefinition): RuleResult {
  const { status, weight } = definition;
  const points = status === 'pass' ? weight : status === 'warning' ? weight / 2 : status === 'fail' ? 0 : null;
  return { ...definition, points };
}

export interface NotTestedParams {
  ruleId: string;
  category: CategoryId;
  title: string;
  weight: number;
  reason: string;
  recommendation?: string;
}

export function notTested({
  ruleId,
  category,
  title,
  weight,
  reason,
  recommendation,
}: NotTestedParams): RuleResult {
  return rule({
    ruleId,
    category,
    title,
    weight,
    status: 'not-tested',
    severity: 'informational',
    evidence: [],
    explanation:
      'This check could not be executed for the current audit source, so it is excluded from the score instead of being counted as a pass.',
    recommendation:
      recommendation ??
      'Verify manually, or re-run the audit with an input that provides the missing data.',
    effort: 'moderate',
    notTestedReason: reason,
  });
}

export function pct(part: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((part / total) * 100);
}

export function listEvidence(items: string[], limit = 5): string[] {
  const shown = items.slice(0, limit);
  if (items.length > limit) shown.push(`…and ${items.length - limit} more`);
  return shown;
}
