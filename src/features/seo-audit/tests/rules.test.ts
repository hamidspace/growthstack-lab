import { describe, expect, it } from 'vitest';
import { extractPage } from '../engines/extract';
import { runAllRules } from '../engines/audit';

const RICH_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>A well-optimised page title for the SEO audit engine test</title>
    <meta name="description" content="This meta description is deliberately long enough to land inside the recommended range so the engine reports a pass rather than a warning for length." />
    <link rel="canonical" href="https://example.com/page" />
    <link rel="icon" href="/favicon.svg" />
    <meta property="og:title" content="OG title" />
    <meta property="og:description" content="OG description" />
    <meta property="og:image" content="https://example.com/og.png" />
    <meta property="og:url" content="https://example.com/page" />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">
      { "@context": "https://schema.org", "@type": "WebPage", "name": "Example" }
    </script>
  </head>
  <body>
    <header><nav><a href="/">Home</a></nav></header>
    <main>
      <h1>Primary heading</h1>
      <h2>Section one</h2>
      <p>${'Useful on-page copy. '.repeat(60)}</p>
      <img src="/one.png" alt="A described image" width="600" height="400" />
      <a href="/internal">Internal link with clear anchor text</a>
    </main>
    <footer><p>Footer copy</p></footer>
  </body>
</html>`;

describe('rule engine', () => {
  it('never reports a check as passed when it could not be run', () => {
    const extracted = extractPage(RICH_HTML, 'https://example.com/page');
    const rules = runAllRules(extracted, 'https://example.com/page', 'url');

    const robotsTxt = rules.find((rule) => rule.ruleId === 'indexability.robots-txt');
    expect(robotsTxt).toBeDefined();
    expect(robotsTxt?.status).toBe('not-tested');
    expect(robotsTxt?.points).toBeNull();
    expect(robotsTxt?.notTestedReason).toBeTruthy();

    const xRobots = rules.find((rule) => rule.ruleId === 'indexability.xrobots-tag');
    expect(xRobots?.status).toBe('not-tested');

    expect(rules.every((rule) => rule.status !== 'not-tested' || rule.points === null)).toBe(true);
  });

  it('emits every documented check on a rich page', () => {
    const extracted = extractPage(RICH_HTML, 'https://example.com/page');
    const rules = runAllRules(extracted, 'https://example.com/page', 'url');
    expect(rules.length).toBeGreaterThanOrEqual(30);
    const ids = new Set(rules.map((rule) => rule.ruleId));
    expect(ids.size).toBe(rules.length);
    expect(ids.has('metadata.title.present')).toBe(true);
    expect(ids.has('images.alt.missing')).toBe(true);
    expect(ids.has('structured.jsonld.valid')).toBe(true);
  });

  it('flags an empty page rather than inventing passes', () => {
    const extracted = extractPage('<html><head></head><body></body></html>', null);
    const rules = runAllRules(extracted, null, 'paste');
    expect(rules.find((rule) => rule.ruleId === 'metadata.title.present')?.status).toBe('fail');
    // Images cannot be assessed on a page with no images.
    expect(rules.find((rule) => rule.ruleId === 'images.alt.missing')?.status).toBe('not-tested');
    // HTTPS cannot be asserted for pasted HTML.
    expect(rules.find((rule) => rule.ruleId === 'technical.https')?.status).toBe('not-tested');
  });

  it('does not claim link testing: no broken-link rule may exist', () => {
    const extracted = extractPage(RICH_HTML, 'https://example.com/page');
    const rules = runAllRules(extracted, 'https://example.com/page', 'url');
    expect(rules.some((rule) => /broken/i.test(rule.ruleId) || /broken link/i.test(rule.title))).toBe(false);
  });
});
