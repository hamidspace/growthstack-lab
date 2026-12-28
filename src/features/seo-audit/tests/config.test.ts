import { describe, expect, it } from 'vitest';
import { BANDS, CATEGORY_DEFINITIONS, METHODOLOGY_VERSION } from '../engines/config';
import { bandForScore } from '../engines/score';

describe('methodology config', () => {
  it('keeps the eight category weights summing to exactly 100', () => {
    const total = CATEGORY_DEFINITIONS.reduce((sum, category) => sum + category.weightPct, 0);
    expect(total).toBe(100);
    expect(CATEGORY_DEFINITIONS).toHaveLength(8);
  });

  it('publishes a semver methodology version', () => {
    expect(METHODOLOGY_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('maps scores to the documented bands without gaps', () => {
    expect(bandForScore(null)).toBe('Not scored');
    expect(bandForScore(100)).toBe('Excellent');
    expect(bandForScore(90)).toBe('Excellent');
    expect(bandForScore(89)).toBe('Good');
    expect(bandForScore(79)).toBe('Needs Improvement');
    expect(bandForScore(59)).toBe('Poor');
    expect(bandForScore(0)).toBe('Critical');
    expect(BANDS.map((band) => band.min)).toEqual([90, 80, 60, 40, 0]);
  });
});
