import { describe, expect, it } from 'vitest';
import { analyseAb, invNormal, pValueFromZ } from './significance';

describe('pValueFromZ', () => {
  it('matches the standard normal table at the usual cut-offs', () => {
    expect(pValueFromZ(0)).toBeCloseTo(1, 6);
    expect(pValueFromZ(1.96)).toBeCloseTo(0.05, 3);
    expect(pValueFromZ(2.576)).toBeCloseTo(0.01, 3);
    expect(pValueFromZ(-1.96)).toBeCloseTo(0.05, 3);
  });
});

describe('invNormal', () => {
  it('inverts the 95% two-tailed critical value', () => {
    expect(invNormal(0.975)).toBeCloseTo(1.96, 2);
  });
});

describe('analyseAb', () => {
  it('computes rates, lift and a significant result for a clear difference', () => {
    const result = analyseAb({ visitorsA: 4000, conversionsA: 400, visitorsB: 4000, conversionsB: 520 });
    expect(result.ok).toBe(true);
    expect(result.rateA).toBeCloseTo(0.1, 6);
    expect(result.rateB).toBeCloseTo(0.13, 6);
    expect(result.lift).toBeCloseTo(0.3, 6);
    expect(result.difference).toBeCloseTo(0.03, 6);
    expect(result.significant).toBe(true);
    expect(result.pValue).toBeLessThan(0.05);
    expect(result.interval.low).toBeGreaterThan(0);
  });

  it('returns p = 1 and no significance when the variants are identical', () => {
    const result = analyseAb({ visitorsA: 1000, conversionsA: 100, visitorsB: 1000, conversionsB: 100 });
    expect(result.zScore).toBe(0);
    expect(result.pValue).toBe(1);
    expect(result.significant).toBe(false);
    expect(result.lift).toBe(0);
    expect(result.samplePerVariant).toBeNull();
  });

  it('respects a stricter confidence level', () => {
    const input = { visitorsA: 1200, conversionsA: 120, visitorsB: 1200, conversionsB: 160 };
    const at90 = analyseAb({ ...input, confidence: 0.9 });
    const at99 = analyseAb({ ...input, confidence: 0.99 });
    expect(at90.pValue).toBeCloseTo(at99.pValue, 9);
    expect(at90.significant).toBe(true);
    expect(at99.significant).toBe(false);
  });

  it('rejects impossible inputs', () => {
    expect(analyseAb({ visitorsA: 0, conversionsA: 0, visitorsB: 100, conversionsB: 10 }).ok).toBe(false);
    expect(analyseAb({ visitorsA: 100, conversionsA: 101, visitorsB: 100, conversionsB: 10 }).ok).toBe(false);
    expect(analyseAb({ visitorsA: 100, conversionsA: -1, visitorsB: 100, conversionsB: 10 }).ok).toBe(false);
    const low = analyseAb({ visitorsA: 100, conversionsA: 10, visitorsB: 100, conversionsB: 20, confidence: 0.4 });
    expect(low.ok).toBe(false);
    expect(low.error).toBeTruthy();
  });

  it('warns about small samples and few conversions', () => {
    const result = analyseAb({ visitorsA: 80, conversionsA: 4, visitorsB: 90, conversionsB: 9 });
    const codes = result.warnings.map((warning) => warning.code);
    expect(codes).toContain('small-sample');
    expect(codes).toContain('few-conversions');
  });

  it('estimates a sample size that shrinks as the effect grows', () => {
    const small = analyseAb({ visitorsA: 1000, conversionsA: 100, visitorsB: 1000, conversionsB: 110 });
    const large = analyseAb({ visitorsA: 1000, conversionsA: 100, visitorsB: 1000, conversionsB: 200 });
    expect(small.samplePerVariant).not.toBeNull();
    expect(large.samplePerVariant).not.toBeNull();
    expect(large.samplePerVariant as number).toBeLessThan(small.samplePerVariant as number);
  });

  it('flags a negative lift when B performs worse', () => {
    const result = analyseAb({ visitorsA: 3000, conversionsA: 300, visitorsB: 3000, conversionsB: 210 });
    expect(result.lift).toBeLessThan(0);
    expect(result.difference).toBeLessThan(0);
    expect(result.interval.high).toBeLessThan(0);
    expect(result.significant).toBe(true);
  });
});
