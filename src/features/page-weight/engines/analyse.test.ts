import { describe, expect, it } from 'vitest';
import { analyseMarkup } from './analyse';

const cleanPage = `<!doctype html>
<html lang="en"><head>
<title>Clean page</title>
<link rel="stylesheet" href="/styles.css" />
<link rel="preconnect" href="https://cdn.example.com" />
<script src="/app.js" defer></script>
<style>body{color:#111}</style>
</head><body>
<h1>Clean page</h1>
<p>${'Useful words about search engine optimisation. '.repeat(40)}</p>
<img src="/hero.jpg" width="800" height="600" alt="hero" loading="lazy" />
</body></html>`;

const heavyPage = `<!doctype html>
<html lang="en"><head>
<title>Heavy page</title>
${[1, 2, 3, 4].map((index) => `<script src="https://cdn${index}.example.net/lib.js"></script>`).join('\n')}
<style>${'.x{color:red}'.repeat(4000)}</style>
<script>${'var a=1;console.log(a);'.repeat(20000)}</script>
</head><body>
${[1, 2, 3, 4, 5, 6].map((index) => `<img src="https://img${index}.example.net/${index}.jpg" alt="">`).join('\n')}
<p>text</p>
</body></html>`;

describe('analyseMarkup', () => {
  it('passes a lightweight page and scores it highly', () => {
    const report = analyseMarkup(cleanPage, 'https://site.test/page');
    const byId = Object.fromEntries(report.checks.map((check) => [check.id, check]));

    expect(byId['render-blocking-scripts'].status).toBe('pass');
    expect(byId['render-blocking-styles'].status).toBe('pass');
    expect(byId['image-dimensions'].status).toBe('pass');
    expect(byId['third-party-origins'].status).toBe('pass');
    expect(report.thirdPartyOrigins).toEqual(['cdn.example.com']);
    expect(report.renderBlockingScripts).toBe(0);
    expect(report.score).toBeGreaterThanOrEqual(85);
  });

  it('flags a heavy page across weight, blocking and image checks', () => {
    const report = analyseMarkup(heavyPage, 'https://site.test/heavy');
    const byId = Object.fromEntries(report.checks.map((check) => [check.id, check]));

    expect(report.htmlBytes).toBeGreaterThan(300 * 1024);
    expect(byId['html-bytes'].status).toBe('fail');
    expect(byId['inline-script-bytes'].status).toBe('fail');
    expect(byId['render-blocking-scripts'].status).toBe('fail');
    expect(byId['third-party-origins'].status).toBe('fail');
    expect(byId['image-dimensions'].status).toBe('fail');
    expect(byId['lazy-loading'].status).toBe('warn');
    expect(report.thirdPartyOrigins.length).toBeGreaterThan(5);
    expect(report.score).toBeLessThan(50);
  });

  it('excludes the third-party check when no page URL is supplied', () => {
    const report = analyseMarkup(cleanPage, null);
    const thirdParty = report.checks.find((check) => check.id === 'third-party-origins');

    expect(thirdParty?.scored).toBe(false);
    expect(report.thirdPartyOrigins).toHaveLength(0);
    expect(report.limitations.some((line) => line.includes('third-party'))).toBe(true);
    expect(report.scoredWeight).toBeGreaterThan(0);
  });

  it('treats a page without images as passing the image checks', () => {
    const report = analyseMarkup('<html><head><title>No images</title></head><body><p>Hello world text.</p></body></html>');

    const dimensions = report.checks.find((check) => check.id === 'image-dimensions');
    const lazy = report.checks.find((check) => check.id === 'lazy-loading');

    expect(dimensions?.status).toBe('pass');
    expect(lazy?.status).toBe('pass');
    expect(report.counts.images).toBe(0);
  });

  it('scales the score by weight, not by check count', () => {
    const report = analyseMarkup(cleanPage, 'https://site.test/page');
    const scoredWeight = report.checks.filter((check) => check.scored).reduce((sum, check) => sum + check.weight, 0);

    expect(report.scoredWeight).toBe(scoredWeight);
    expect(report.score).toBeGreaterThanOrEqual(0);
    expect(report.score).toBeLessThanOrEqual(100);
  });
});
