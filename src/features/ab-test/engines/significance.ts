/**
 * Tool 07 — A/B test significance calculator.
 *
 * Two-proportion z-test with a normal approximation. Everything the test cannot
 * support (tiny samples, multiple comparisons) is returned as a warning instead
 * of being silently dropped, and no Bayesian "probability to be best" number is
 * invented.
 */

export interface AbInput {
  visitorsA: number;
  conversionsA: number;
  visitorsB: number;
  conversionsB: number;
  /** Two-tailed confidence level, e.g. 0.95. */
  confidence?: number;
}

export interface AbWarning {
  code: 'small-sample' | 'few-conversions' | 'multiple-comparisons' | 'one-sided-note';
  message: string;
}

export interface AbResult {
  ok: boolean;
  error?: string;
  rateA: number;
  rateB: number;
  /** Relative lift of B over A. */
  lift: number;
  /** Absolute difference in percentage points. */
  difference: number;
  zScore: number;
  pValue: number;
  significant: boolean;
  confidence: number;
  /** Confidence interval for the difference in rates (B − A). */
  interval: { low: number; high: number };
  /** Visitors per variant needed to detect the observed difference at 80% power. */
  samplePerVariant: number | null;
  warnings: AbWarning[];
}

const EPSILON = 1e-12;

/** Abramowitz & Stegun 7.1.26 — accurate to ~1.5e-7, no dependency needed. */
export function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const abs = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * abs);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-abs * abs);
  return sign * y;
}

/** Two-tailed p-value for a z score. */
export function pValueFromZ(z: number): number {
  const p = 1 - erf(Math.abs(z) / Math.SQRT2);
  return Math.min(1, Math.max(0, p));
}

/** Inverse normal CDF (Acklam's approximation) for critical values. */
export function invNormal(p: number): number {
  if (p <= 0 || p >= 1) return Number.NaN;
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const low = 0.02425;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - low) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5;
  const r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

const empty: AbResult = {
  ok: false,
  rateA: 0,
  rateB: 0,
  lift: 0,
  difference: 0,
  zScore: 0,
  pValue: 1,
  significant: false,
  confidence: 0.95,
  interval: { low: 0, high: 0 },
  samplePerVariant: null,
  warnings: [],
};

export function analyseAb(input: AbInput): AbResult {
  const confidence = input.confidence ?? 0.95;
  const values = [input.visitorsA, input.conversionsA, input.visitorsB, input.conversionsB];

  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    return { ...empty, confidence, error: 'Visitors and conversions must be zero or a positive number.' };
  }
  if (input.visitorsA === 0 || input.visitorsB === 0) {
    return { ...empty, confidence, error: 'Both variants need at least one visitor before anything can be compared.' };
  }
  if (input.conversionsA > input.visitorsA || input.conversionsB > input.visitorsB) {
    return { ...empty, confidence, error: 'Conversions cannot be larger than visitors in the same variant.' };
  }
  if (confidence <= 0.5 || confidence >= 0.999) {
    return { ...empty, confidence, error: 'Pick a confidence level between 50% and 99.9%.' };
  }

  const rateA = input.conversionsA / input.visitorsA;
  const rateB = input.conversionsB / input.visitorsB;
  const pooled = (input.conversionsA + input.conversionsB) / (input.visitorsA + input.visitorsB);
  const standardError = Math.sqrt(pooled * (1 - pooled) * (1 / input.visitorsA + 1 / input.visitorsB));

  const zScore = standardError > 0 ? (rateB - rateA) / standardError : 0;
  const pValue = standardError > 0 ? pValueFromZ(zScore) : 1;
  const significant = pValue < 1 - confidence;

  const seUnpooled = Math.sqrt(
    (rateA * (1 - rateA)) / input.visitorsA + (rateB * (1 - rateB)) / input.visitorsB,
  );
  const zCrit = invNormal(1 - (1 - confidence) / 2);
  const difference = rateB - rateA;
  const interval = {
    low: difference - zCrit * seUnpooled,
    high: difference + zCrit * seUnpooled,
  };

  const lift = rateA > EPSILON ? difference / rateA : 0;

  let samplePerVariant: number | null = null;
  if (Math.abs(difference) > EPSILON && pooled > 0 && pooled < 1) {
    const zAlpha = zCrit;
    const zBeta = invNormal(0.8);
    const p1 = rateA;
    const p2 = rateB;
    const numerator = (zAlpha * Math.sqrt(2 * pooled * (1 - pooled)) + zBeta * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2;
    samplePerVariant = Math.ceil(numerator / difference ** 2);
  }

  const warnings: AbWarning[] = [];
  const smallest = Math.min(input.visitorsA, input.visitorsB);
  const fewestConversions = Math.min(input.conversionsA, input.conversionsB);

  if (smallest < 250) {
    warnings.push({
      code: 'small-sample',
      message: `The smaller variant has ${smallest} visitors. Below a few hundred per variant the normal approximation is shaky — treat the p-value as indicative.`,
    });
  }
  if (fewestConversions < 10) {
    warnings.push({
      code: 'few-conversions',
      message: `The smaller variant has only ${fewestConversions} conversions. Under about 10, the test is dominated by noise.`,
    });
  }
  if (significant) {
    warnings.push({
      code: 'multiple-comparisons',
      message:
        'Significance assumes this was the only test you ran. If you checked several variants or metrics, correct for it — one "winner" out of ten comparisons is expected by chance.',
    });
  }

  return {
    ok: true,
    rateA,
    rateB,
    lift,
    difference,
    zScore,
    pValue,
    significant,
    confidence,
    interval,
    samplePerVariant,
    warnings,
  };
}

export const pct = (value: number, digits = 2): string => `${(value * 100).toFixed(digits)}%`;
