import { describe, expect, it } from 'vitest';
import { compareContent, profilePage } from './compare';

const yoursHtml = `<!doctype html>
<html><head><title>SEO audit for small sites</title>
<meta name="description" content="A short audit." />
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","headline":"SEO audit"}</script>
</head><body>
<h1>SEO audit</h1>
<p>Our seo audit checklist covers titles, headings and internal linking for small business websites.</p>
<a href="/pricing">Pricing</a>
<img src="/a.jpg" alt="chart" width="10" height="10" />
</body></html>`;

const competitorHtml = `<!doctype html>
<html><head><title>Technical SEO guide</title>
<meta name="description" content="A long technical guide to crawling and indexing." />
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Article"},{"@type":"FAQPage"}]}</script>
</head><body>
<h1>Technical SEO guide</h1>
<h2>How do backlinks work?</h2>
<p>Backlinks matter. Build backlinks from real sites. Track backlinks monthly.</p>
<p>Canonical tags prevent duplicate content. Canonical mistakes are common.</p>
<p>Orphanword appears once only.</p>
<a href="/guide">Guide</a>
<a href="https://other.example.com/study">Study</a>
<img src="/b.jpg" />
<img src="/c.jpg" alt="chart" />
</body></html>`;

describe('profilePage', () => {
  it('profiles metadata, schema, links and terms', () => {
    const profile = profilePage(yoursHtml, 'Yours');

    expect(profile.title).toBe('SEO audit for small sites');
    expect(profile.metaDescription).toBe('A short audit.');
    expect(profile.schemaTypes).toEqual(['Article']);
    expect(profile.headingCount).toBe(1);
    expect(profile.internalLinks).toBe(1);
    expect(profile.wordCount).toBeGreaterThan(5);
    expect(profile.terms.some((entry) => entry.term === 'audit')).toBe(true);
    expect(profile.terms.some((entry) => entry.term === 'the')).toBe(false);
  });

  it('collects question headings and missing alt attributes', () => {
    const profile = profilePage(competitorHtml, 'Competitor');

    expect(profile.questionHeadings).toEqual(['How do backlinks work?']);
    expect(profile.images).toBe(2);
    expect(profile.imagesMissingAlt).toBe(1);
    expect(profile.externalLinks).toBe(1);
    expect(profile.schemaTypes.sort()).toEqual(['Article', 'FAQPage']);
  });
});

describe('compareContent', () => {
  it('lists competitor terms that are absent from your page', () => {
    const report = compareContent(yoursHtml, [{ label: 'Competitor', html: competitorHtml }]);
    const gapTerms = report.gapTerms.map((entry) => entry.term);

    expect(gapTerms).toContain('backlinks');
    expect(gapTerms).toContain('canonical');
    expect(gapTerms).not.toContain('audit');
    expect(gapTerms).not.toContain('the');
    expect(report.gapTerms.every((entry) => entry.yours === 0)).toBe(true);

    const backlinks = report.gapTerms.find((entry) => entry.term === 'backlinks');
    // Three mentions in the body plus one in the H2 ("How do backlinks work?").
    expect(backlinks?.competitorTotal).toBe(4);
    expect(backlinks?.pageCount).toBe(1);
    expect(backlinks?.perPage[0].label).toBe('Competitor');
  });

  it('honours the minimum occurrence threshold while still counting the term as unique', () => {
    const report = compareContent(yoursHtml, [{ label: 'Competitor', html: competitorHtml }]);
    const gapTerms = report.gapTerms.map((entry) => entry.term);

    expect(gapTerms).not.toContain('orphanword');
    expect(report.uniqueCompetitorTerms).toBeGreaterThan(report.gapTerms.length);
  });

  it('reports overlapping vocabulary and a bounded coverage figure', () => {
    const report = compareContent(yoursHtml, [{ label: 'Competitor', html: competitorHtml }]);

    expect(report.sharedTerms.length).toBeGreaterThan(0);
    expect(report.coveragePct).toBeGreaterThanOrEqual(0);
    expect(report.coveragePct).toBeLessThanOrEqual(100);
    expect(report.rows.length).toBeGreaterThanOrEqual(8);
    expect(report.rows.some((row) => row.metric === 'Schema types competitors use')).toBe(true);
  });

  it('keeps comparisons deterministic and limited', () => {
    const first = compareContent(yoursHtml, [{ label: 'Competitor', html: competitorHtml }], { maxGapTerms: 2 });
    const second = compareContent(yoursHtml, [{ label: 'Competitor', html: competitorHtml }], { maxGapTerms: 2 });

    expect(first.gapTerms).toHaveLength(2);
    expect(first.gapTerms).toEqual(second.gapTerms);
    expect(first.limitations.some((line) => line.includes('search-volume'))).toBe(true);
  });

  it('averages competitor metrics across several pages', () => {
    const report = compareContent(yoursHtml, [
      { label: 'A', html: competitorHtml },
      { label: 'B', html: competitorHtml },
    ]);

    const words = report.rows.find((row) => row.metric === 'Body word count');
    expect(report.competitors).toHaveLength(2);
    expect(words?.competitors).not.toBe('0');
    expect(report.gapTerms.find((entry) => entry.term === 'backlinks')?.pageCount).toBe(2);
  });
});
