import { describe, expect, it } from 'vitest';
import { buildUtm, hygieneScore, type UtmInput } from './build-utm';

const base: UtmInput = {
  baseUrl: 'https://example.com/pricing',
  source: 'newsletter',
  medium: 'email',
  campaign: 'spring_launch',
  content: 'Header_CTA',
};

const paramMap = (url: string): Record<string, string> => {
  const parsed = new URL(url);
  const out: Record<string, string> = {};
  parsed.searchParams.forEach((value, key) => {
    out[key] = value;
  });
  return out;
};

describe('buildUtm', () => {
  it('builds a tagged url and keeps unrelated query parameters', () => {
    const result = buildUtm({ ...base, baseUrl: 'https://example.com/p?plan=pro&ref=abc' });
    expect(result.ok).toBe(true);
    expect(result.url).not.toBeNull();
    const params = paramMap(result.url as string);
    expect(params.utm_source).toBe('newsletter');
    expect(params.utm_medium).toBe('email');
    expect(params.utm_campaign).toBe('spring_launch');
    expect(params.utm_content).toBe('Header_CTA');
    expect(params.plan).toBe('pro');
    expect(params.ref).toBe('abc');
  });

  it('rejects a url without a scheme', () => {
    const result = buildUtm({ ...base, baseUrl: 'example.com/pricing' });
    expect(result.ok).toBe(false);
    expect(result.url).toBeNull();
    expect(result.issues.some((issue) => issue.level === 'error' && issue.field === 'url')).toBe(true);
  });

  it('requires source, medium and campaign', () => {
    const result = buildUtm({ baseUrl: 'https://example.com/', source: 'x', medium: '', campaign: '  ' });
    expect(result.ok).toBe(false);
    const fields = result.issues.filter((issue) => issue.level === 'error').map((issue) => issue.field);
    expect(fields).toContain('medium');
    expect(fields).toContain('campaign');
  });

  it('lowercases reporting fields and reports that it did', () => {
    const result = buildUtm({ ...base, source: 'Newsletter', medium: 'Email', campaign: 'Spring_Launch' });
    const params = paramMap(result.url as string);
    expect(params.utm_source).toBe('newsletter');
    expect(params.utm_medium).toBe('email');
    expect(params.utm_campaign).toBe('spring_launch');
    expect(params.utm_content).toBe('Header_CTA');
    expect(result.issues.filter((issue) => issue.level === 'warn').length).toBeGreaterThanOrEqual(3);
  });

  it('turns spaces into hyphens', () => {
    const result = buildUtm({ ...base, campaign: 'spring launch 2026' });
    expect(paramMap(result.url as string).utm_campaign).toBe('spring-launch-2026');
  });

  it('maps non-standard mediums onto standard ones', () => {
    const result = buildUtm({ ...base, medium: 'PPC' });
    expect(paramMap(result.url as string).utm_medium).toBe('cpc');
  });

  it('replaces existing utm parameters instead of stacking a second set', () => {
    const result = buildUtm({ ...base, baseUrl: 'https://example.com/p?utm_source=old&utm_medium=banner' });
    const params = paramMap(result.url as string);
    expect(params.utm_source).toBe('newsletter');
    expect(params.utm_medium).toBe('email');
    expect(result.replaced).toHaveLength(2);
    expect((result.url as string).match(/utm_source=/g)).toHaveLength(1);
  });

  it('orders the parameters source, medium, campaign, term, content, id', () => {
    const result = buildUtm({ ...base, term: 'seo tools', id: 'cmp-1' });
    expect(result.params.map((param) => param.key)).toEqual([
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'utm_id',
    ]);
  });

  it('scores a clean link at 100 and a broken one at 0', () => {
    expect(hygieneScore([])).toBe(100);
    expect(hygieneScore([{ level: 'error', field: 'source', message: 'missing' }])).toBe(75);
    expect(hygieneScore([
      { level: 'error', field: 'source', message: 'a' },
      { level: 'error', field: 'medium', message: 'b' },
      { level: 'error', field: 'campaign', message: 'c' },
      { level: 'error', field: 'url', message: 'd' },
    ])).toBe(0);
  });
});
