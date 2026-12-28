import type { RuleResult } from '../types';
import { notTested, rule, type RuleContext } from './helpers';

/** Brief §6.6 — technical foundations that are visible in the markup. */
export function runTechnicalRules({ page, pageUrl, source }: RuleContext): RuleResult[] {
  const results: RuleResult[] = [];

  // --- Language ------------------------------------------------------------
  results.push(
    rule({
      ruleId: 'technical.lang',
      category: 'technical',
      title: 'Document declares a language',
      status: page.lang ? 'pass' : 'fail',
      severity: page.lang ? 'informational' : 'medium',
      weight: 15,
      evidence: page.lang ? [`<html lang="${page.lang}">`] : ['No lang attribute on <html>'],
      explanation:
        'The lang attribute drives pronunciation for screen readers and language targeting in search results.',
      recommendation: page.lang
        ? 'Keep the value aligned with the primary language of the page copy.'
        : 'Set <html lang="en"> (or the correct BCP-47 tag) on every template.',
      effort: 'quick',
    }),
  );

  // --- Viewport ------------------------------------------------------------
  results.push(
    rule({
      ruleId: 'technical.viewport',
      category: 'technical',
      title: 'Mobile viewport is configured',
      status: page.viewport ? 'pass' : 'fail',
      severity: page.viewport ? 'informational' : 'high',
      weight: 20,
      evidence: page.viewport
        ? [`<meta name="viewport" content="${page.viewport}">`]
        : ['No viewport meta tag'],
      explanation:
        'Without a viewport tag mobile browsers render the desktop layout zoomed out, which fails mobile usability expectations.',
      recommendation: page.viewport
        ? 'Avoid maximum-scale=1 or user-scalable=no, which block pinch-zoom.'
        : 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.',
      effort: 'quick',
    }),
  );

  // --- Charset -------------------------------------------------------------
  results.push(
    rule({
      ruleId: 'technical.charset',
      category: 'technical',
      title: 'Character encoding declared',
      status: page.charset ? 'pass' : 'warning',
      severity: page.charset ? 'informational' : 'low',
      weight: 10,
      evidence: page.charset ? [`Charset: ${page.charset}`] : ['No charset declared'],
      explanation: 'An explicit charset avoids mojibake in snippets and in rendered content.',
      recommendation: page.charset
        ? 'Serve UTF-8 and keep the meta declaration first in <head>.'
        : 'Add <meta charset="utf-8"> as the first element in <head>.',
      effort: 'quick',
    }),
  );

  // --- HTTPS ---------------------------------------------------------------
  results.push(
    pageUrl
      ? rule({
          ruleId: 'technical.https',
          category: 'technical',
          title: 'Page was retrieved over HTTPS',
          status: page.servedOverHttps ? 'pass' : 'fail',
          severity: page.servedOverHttps ? 'informational' : 'critical',
          weight: 15,
          evidence: [`Audited URL scheme: ${new URL(pageUrl).protocol}`],
          explanation:
            'HTTPS is a confirmed lightweight ranking signal and a requirement for secure browser features. This check only reflects the URL that was actually retrieved.',
          recommendation: page.servedOverHttps
            ? 'Keep HSTS enabled and redirect http:// requests to https://.'
            : 'Serve the page over HTTPS and 301-redirect all http:// variants to the https:// URL.',
          effort: 'moderate',
        })
      : notTested({
          ruleId: 'technical.https',
          category: 'technical',
          title: 'Page was retrieved over HTTPS',
          weight: 15,
          reason:
            source === 'url'
              ? 'No page URL available'
              : 'The HTML was supplied directly, so the delivery scheme is unknown',
        }),
  );

  // --- Favicon -------------------------------------------------------------
  results.push(
    rule({
      ruleId: 'technical.favicon',
      category: 'technical',
      title: 'Favicon declared',
      status: page.favicon ? 'pass' : 'warning',
      severity: 'low',
      weight: 5,
      evidence: page.favicon ? [`Favicon: ${page.favicon}`] : ['No icon link found'],
      explanation:
        'A declared icon keeps branding consistent in tabs, bookmarks and mobile home-screen shortcuts.',
      recommendation: page.favicon
        ? 'Also ship a 180×180 apple-touch-icon for iOS home screens.'
        : 'Add <link rel="icon" href="/favicon.svg"> plus a PNG fallback.',
      effort: 'quick',
    }),
  );

  // --- Semantic landmarks --------------------------------------------------
  const { main, nav } = page.semanticCounts;
  results.push(
    rule({
      ruleId: 'technical.semantic-landmarks',
      category: 'technical',
      title: 'Semantic landmarks are used',
      status: main > 0 && nav > 0 ? 'pass' : 'warning',
      severity: 'low',
      weight: 15,
      evidence: [
        `<main>: ${main}`,
        `<nav>: ${nav}`,
        `<header>: ${page.semanticCounts.header}`,
        `<footer>: ${page.semanticCounts.footer}`,
        `<article>: ${page.semanticCounts.article}`,
      ],
      explanation:
        'Landmark elements give assistive technology jump targets and make the document outline machine-readable.',
      recommendation:
        main > 0 && nav > 0
          ? 'No change needed; keep exactly one <main> per page.'
          : 'Wrap the primary content in <main> and the navigation in <nav>.',
      effort: 'moderate',
    }),
  );

  // --- Content depth (informational only) ---------------------------------
  results.push(
    rule({
      ruleId: 'technical.content-depth',
      category: 'technical',
      title: 'Page has substantive text content',
      status: page.wordCount >= 300 ? 'pass' : page.wordCount >= 120 ? 'warning' : 'fail',
      severity: page.wordCount >= 120 ? 'low' : 'medium',
      weight: 20,
      evidence: [`Approximate word count: ${page.wordCount}`, `HTML size: ${page.htmlBytes} bytes`],
      explanation:
        'Word count is reported as context, not as a ranking rule: there is no minimum length that guarantees ranking. Very thin pages simply give search engines little to evaluate.',
      recommendation:
        page.wordCount >= 300
          ? 'No change needed; keep the copy specific rather than longer.'
          : 'Add the unique detail a visitor needs — pricing logic, process, proof or FAQ — instead of padding word count.',
      effort: 'significant',
    }),
  );

  return results;
}
