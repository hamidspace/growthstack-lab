import type {
  Band,
  CategoryScore,
  RuleResult,
  Severity,
  StatusCounts,
} from '../types';
import { BANDS, CATEGORY_DEFINITIONS } from './config';

const CATEGORY_ORDER = CATEGORY_DEFINITIONS.map((definition) => definition.id);

export function emptyCounts(): StatusCounts {
  return { critical: 0, high: 0, medium: 0, low: 0, passed: 0, notTested: 0, warnings: 0, failed: 0 };
}

/**
 * Coverage = share of the measured weight that could actually be tested.
 * A "not-tested" rule is removed from the denominator, never converted into a
 * pass — this is the mechanism behind brief §7 (honest scoring).
 */
export function computeCategoryScores(rules: RuleResult[]): CategoryScore[] {
  return CATEGORY_DEFINITIONS.map((definition) => {
    const categoryRules = rules.filter((rule) => rule.category === definition.id);
    const totalWeight = categoryRules.reduce((sum, rule) => sum + rule.weight, 0);
    const testedRules = categoryRules.filter((rule) => rule.points !== null);
    const testedWeight = testedRules.reduce((sum, rule) => sum + rule.weight, 0);
    const earned = testedRules.reduce((sum, rule) => sum + (rule.points ?? 0), 0);
    const counts = emptyCounts();

    categoryRules.forEach((rule) => {
      if (rule.status === 'pass') counts.passed += 1;
      if (rule.status === 'warning') {
        counts.warnings += 1;
        counts[rule.severity === 'critical' || rule.severity === 'informational' ? 'low' : rule.severity] += 1;
      }
      if (rule.status === 'fail') {
        counts.failed += 1;
        counts[rule.severity === 'informational' ? 'low' : rule.severity] += 1;
      }
      if (rule.status === 'not-tested') counts.notTested += 1;
    });

    return {
      ...definition,
      score: testedWeight === 0 ? null : Math.round((earned / testedWeight) * 100),
      testedWeight,
      totalWeight,
      counts,
    };
  }).sort((a, b) => {
    const indexA = CATEGORY_ORDER.indexOf(a.id);
    const indexB = CATEGORY_ORDER.indexOf(b.id);
    return indexA - indexB;
  });
}

export function computeOverallScore(categories: CategoryScore[]): number | null {
  const scored = categories.filter((category) => category.score !== null);
  if (scored.length === 0) return null;
  const weightSum = scored.reduce((sum, category) => sum + category.weightPct, 0);
  if (weightSum === 0) return null;
  const weighted = scored.reduce((sum, category) => sum + category.weightPct * (category.score ?? 0), 0);
  return Math.round(weighted / weightSum);
}

export function bandForScore(score: number | null): Band {
  if (score === null) return 'Not scored';
  const match = BANDS.find((band) => score >= band.min);
  return match ? match.label : 'Critical';
}

export function computeCoverage(rules: RuleResult[]): number {
  const total = rules.reduce((sum, rule) => sum + rule.weight, 0);
  const tested = rules
    .filter((rule) => rule.points !== null)
    .reduce((sum, rule) => sum + rule.weight, 0);
  if (total === 0) return 0;
  return Math.round((tested / total) * 100);
}

export function computeCounts(rules: RuleResult[]): StatusCounts {
  const counts = emptyCounts();
  rules.forEach((rule) => {
    if (rule.status === 'pass') counts.passed += 1;
    if (rule.status === 'warning') {
      counts.warnings += 1;
      if (rule.severity === 'medium') counts.medium += 1;
      else if (rule.severity === 'low' || rule.severity === 'informational') counts.low += 1;
      else counts[rule.severity] += 1;
    }
    if (rule.status === 'fail') {
      counts.failed += 1;
      if (rule.severity === 'informational') counts.low += 1;
      else counts[rule.severity] += 1;
    }
    if (rule.status === 'not-tested') counts.notTested += 1;
  });
  return counts;
}

const SEVERITY_RANK: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  informational: 4,
};

/** Open issues, hardest-hitting first: severity, then weight, then failure before warning. */
export function sortIssues(rules: RuleResult[]): RuleResult[] {
  return rules
    .filter((rule) => rule.status === 'fail' || rule.status === 'warning')
    .slice()
    .sort((a, b) => {
      const severityDelta = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
      if (severityDelta !== 0) return severityDelta;
      const statusDelta = (a.status === 'fail' ? 0 : 1) - (b.status === 'fail' ? 0 : 1);
      if (statusDelta !== 0) return statusDelta;
      return b.weight - a.weight;
    });
}
