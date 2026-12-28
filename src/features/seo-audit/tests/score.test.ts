import { describe, expect, it } from 'vitest';
import type { CategoryId, RuleResult, RuleStatus, Severity } from '../types';
import {
  bandForScore,
  computeCategoryScores,
  computeCounts,
  computeCoverage,
  computeOverallScore,
  sortIssues,
} from '../engines/score';

function rule(
  id: string,
  status: RuleStatus,
  weight: number,
  overrides: Partial<RuleResult> = {},
): RuleResult {
  const points = status === 'pass' ? weight : status === 'warning' ? weight / 2 : status === 'fail' ? 0 : null;
  return {
    ruleId: id,
    category: (overrides.category ?? 'metadata') as CategoryId,
    title: id,
    status,
    severity: (overrides.severity ?? 'medium') as Severity,
    weight,
    points,
    evidence: overrides.evidence ?? [],
    explanation: 'explanation',
    recommendation: 'recommendation',
    effort: overrides.effort ?? 'quick',
    notTestedReason: overrides.notTestedReason,
  };
}

describe('scoring engine', () => {
  it('excludes not-tested weight from the denominator instead of counting it as a pass', () => {
    const rules = [
      rule('a', 'pass', 10),
      rule('b', 'not-tested', 90, { notTestedReason: 'not observable' }),
    ];
    const [metadata] = computeCategoryScores(rules);
    expect(metadata.score).toBe(100);
    expect(metadata.testedWeight).toBe(10);
    expect(metadata.totalWeight).toBe(100);
    expect(computeOverallScore([metadata])).toBe(100);

    const coverage = computeCoverage(rules);
    expect(coverage).toBe(10);
  });

  it('awards half weight for review items and zero for failures', () => {
    const rules = [rule('a', 'pass', 20), rule('b', 'warning', 20), rule('c', 'fail', 20), rule('d', 'not-tested', 40)];
    const [metadata] = computeCategoryScores(rules);
    // earned 20 + 10 + 0 = 30 out of tested weight 60 => 50
    expect(metadata.score).toBe(50);
  });

  it('returns a null score when nothing could be tested', () => {
    const rules = [rule('a', 'not-tested', 50), rule('b', 'not-tested', 50)];
    const categories = computeCategoryScores(rules);
    expect(categories.every((category) => category.score === null)).toBe(true);
    expect(computeOverallScore(categories)).toBeNull();
    expect(bandForScore(null)).toBe('Not scored');
    expect(computeCoverage(rules)).toBe(0);
  });

  it('weights the overall score by published category weight', () => {
    const rules = [
      rule('tech', 'pass', 100, { category: 'technical' }),
      rule('meta', 'fail', 100, { category: 'metadata' }),
    ];
    const categories = computeCategoryScores(rules);
    const overall = computeOverallScore(categories);
    // technical weight 20 at 100, metadata weight 20 at 0 => 50
    expect(overall).toBe(50);
  });

  it('counts statuses without inflating passes', () => {
    const counts = computeCounts([
      rule('a', 'pass', 1),
      rule('b', 'warning', 1),
      rule('c', 'fail', 1, { severity: 'critical' }),
      rule('d', 'not-tested', 1),
    ]);
    expect(counts.passed).toBe(1);
    expect(counts.warnings).toBe(1);
    expect(counts.failed).toBe(1);
    expect(counts.critical).toBe(1);
    expect(counts.notTested).toBe(1);
  });

  it('sorts issues by severity, then failure, then weight', () => {
    const sorted = sortIssues([
      rule('low', 'fail', 30, { severity: 'low' }),
      rule('critical-fail', 'fail', 5, { severity: 'critical' }),
      rule('high-warning', 'warning', 40, { severity: 'high' }),
      rule('pass', 'pass', 50),
    ]);
    expect(sorted.map((item) => item.ruleId)).toEqual(['critical-fail', 'high-warning', 'low']);
  });
});
