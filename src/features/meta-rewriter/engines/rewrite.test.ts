import { describe, expect, it } from 'vitest';
import type { PageMetaInput } from '../types';
import {
  DEFAULT_OPTIONS,
  buildDescription,
  buildTitle,
  findDuplicates,
  rewriteBatch,
  stripBrandSuffix,
  summarise,
  truncateAtWord,
} from './rewrite';

const page = (over: Partial<PageMetaInput> = {}): PageMetaInput => ({
  id: 'p1',
  label: 'Page 1',
  url: null,
  title: null,
  titleLength: 0,
  description: null,
  descriptionLength: 0,
  h1: null,
  wordCount: 0,
  htmlBytes: 0,
  ...over,
});

const options = (over: Partial<typeof DEFAULT_OPTIONS> = {}) => ({ ...DEFAULT_OPTIONS, ...over });

const LONG_DESCRIPTION =
  'We fix blocked drains, leaking taps and low water pressure across Lahore. Same-day visits, fixed pricing before work starts, and a ninety-day guarantee on every repair we carry out in your home or office.';

describe('stripBrandSuffix', () => {
  it('removes a trailing brand segment so it is not duplicated', () => {
    expect(stripBrandSuffix('Emergency plumber Lahore | Acme Plumbing', 'Acme Plumbing')).toBe(
      'Emergency plumber Lahore',
    );
  });

  it('leaves the title alone when the brand is not present', () => {
    expect(stripBrandSuffix('Emergency plumber Lahore', 'Acme Plumbing')).toBe('Emergency plumber Lahore');
  });
});

describe('truncateAtWord', () => {
  it('cuts on a word boundary instead of mid-word', () => {
    expect(truncateAtWord('The quick brown fox jumps', 12)).toBe('The quick');
  });

  it('returns the text unchanged when it already fits', () => {
    expect(truncateAtWord('Short title', 60)).toBe('Short title');
  });
});

describe('buildTitle', () => {
  it('builds from the primary keyword and keeps the brand inside the budget', () => {
    const result = buildTitle(page({ h1: 'Blocked drains cleared same day in Lahore' }), options({ brand: 'Acme Plumbing' }));

    expect(result.field).toBe('title');
    expect(result.proposed.length).toBeLessThanOrEqual(60);
    expect(result.proposed.endsWith('Acme Plumbing')).toBe(true);
    expect(result.notes.some((note) => note.includes('page H1'))).toBe(true);
  });

  it('prefers the primary keyword over the H1 when one is supplied', () => {
    const result = buildTitle(
      page({ h1: 'Something else entirely' }),
      options({ primaryKeyword: 'emergency plumber lahore' }),
    );

    expect(result.proposed.toLowerCase().startsWith('emergency plumber lahore')).toBe(true);
  });

  it('reports a missing title instead of inventing one', () => {
    const result = buildTitle(page(), options());

    expect(result.status).toBe('missing');
    expect(result.proposed).toBe('');
    expect(result.changed).toBe(false);
  });

  it('marks a short title as too short', () => {
    const result = buildTitle(page({ h1: 'Plumber' }), options());

    expect(result.status).toBe('too-short');
    expect(result.notes.some((note) => note.includes('characters'))).toBe(true);
  });
});

describe('buildDescription', () => {
  it('trims an over-long description to the display budget', () => {
    const result = buildDescription(page({ description: LONG_DESCRIPTION }), options());

    expect(result.proposed.length).toBeLessThanOrEqual(160);
    expect(result.status).not.toBe('too-long');
    expect(result.changed).toBe(true);
  });

  it('falls back to the H1 and says so when no description exists', () => {
    const result = buildDescription(page({ h1: 'Drain cleaning in Lahore' }), options());

    expect(result.current).toBeNull();
    expect(result.proposed.length).toBeGreaterThan(0);
    expect(result.notes.some((note) => note.includes('No meta description existed'))).toBe(true);
  });

  it('reports a missing description instead of inventing one', () => {
    const result = buildDescription(page(), options());

    expect(result.status).toBe('missing');
    expect(result.proposed).toBe('');
  });

  it('prepends the primary keyword when it is absent', () => {
    const result = buildDescription(
      page({ description: 'Same-day drain repairs across the city with fixed pricing.' }),
      options({ primaryKeyword: 'emergency plumber lahore' }),
    );

    expect(result.proposed.toLowerCase().startsWith('emergency plumber lahore')).toBe(true);
  });
});

describe('findDuplicates', () => {
  it('groups pages that share a title', () => {
    const groups = findDuplicates([
      page({ id: 'a', title: 'Home | Acme' }),
      page({ id: 'b', title: 'home | acme' }),
      page({ id: 'c', title: 'Contact | Acme' }),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].field).toBe('title');
    expect(groups[0].pageIds.sort()).toEqual(['a', 'b']);
  });

  it('ignores pages with no title or description', () => {
    expect(findDuplicates([page({ id: 'a' }), page({ id: 'b' })])).toEqual([]);
  });
});

describe('rewriteBatch + summarise', () => {
  it('attaches a duplicate warning to every page in the group', () => {
    const result = rewriteBatch(
      [page({ id: 'a', title: 'Home | Acme' }), page({ id: 'b', title: 'Home | Acme' })],
      options(),
    );

    expect(result.duplicates).toHaveLength(1);
    result.rewrites.forEach((rewrite) => {
      expect(rewrite.issues.some((issue) => issue.message.includes('duplicated'))).toBe(true);
    });
  });

  it('counts what changed', () => {
    const summary = summarise(
      rewriteBatch(
        [
          page({ id: 'a', title: 'Emergency plumber Lahore | Acme', description: LONG_DESCRIPTION }),
          page({ id: 'b', h1: 'Blocked drains cleared in Lahore' }),
        ],
        options({ brand: 'Acme Plumbing' }),
      ),
    );

    expect(summary.pages).toBe(2);
    expect(summary.descriptionsChanged).toBe(2);
    expect(summary.pagesWithIssues).toBeGreaterThan(0);
  });
});
