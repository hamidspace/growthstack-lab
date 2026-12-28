import type { RuleResult } from '../types';
import { notTested, rule, type RuleContext } from './helpers';

/** Brief §6.3 — canonical and indexability signals. */
export function runIndexabilityRules({ page, pageUrl }: RuleContext): RuleResult[] {
  const results: RuleResult[] = [];
  const canonical = page.canonical;

  results.push(
    rule({
      ruleId: 'indexability.canonical.present',
      category: 'indexability',
      title: 'Canonical link declared',
      status: canonical ? 'pass' : 'fail',
      severity: canonical ? 'informational' : 'high',
      weight: 30,
      evidence: canonical ? [`<link rel="canonical" href="${canonical}">`] : ['No canonical link found'],
      explanation:
        'A canonical tag states which URL should be treated as the preferred version, which prevents duplicate-URL dilution on parameterised or paginated pages.',
      recommendation: canonical
        ? 'Keep the canonical self-referencing on the primary URL of this template.'
        : 'Add <link rel="canonical" href="<absolute preferred URL>"> to <head> with the fully qualified https URL.',
      effort: 'quick',
    }),
  );

  results.push(
    rule({
      ruleId: 'indexability.canonical.single',
      category: 'indexability',
      title: 'Exactly one non-empty canonical',
      status: page.canonicalCount === 0 ? 'not-tested' : page.canonicalCount === 1 ? 'pass' : 'fail',
      severity: page.canonicalCount > 1 ? 'high' : 'informational',
      weight: 15,
      evidence:
        page.canonicalCount === 0 ? [] : [`Canonical tags with a non-empty href: ${page.canonicalCount}`],
      explanation:
        'Conflicting canonical tags make the preferred URL ambiguous, so search engines may ignore all of them.',
      recommendation:
        page.canonicalCount > 1
          ? 'Keep a single canonical tag per page; remove duplicates emitted by the template or tag manager.'
          : 'No change needed.',
      effort: 'quick',
      notTestedReason: page.canonicalCount === 0 ? 'No canonical declared' : undefined,
    }),
  );

  // --- Canonical validity -------------------------------------------------
  const validityIssues: string[] = [];
  if (canonical) {
    if (!/^https?:\/\//i.test(canonical)) {
      validityIssues.push(
        `Relative canonical: "${canonical}" (resolves against ${pageUrl ?? 'an unknown base URL'})`,
      );
    }
    if (/\s/.test(canonical)) validityIssues.push('Canonical contains whitespace');
    if (canonical.startsWith('http://')) validityIssues.push('Canonical uses http:// instead of https://');
  }
  results.push(
    canonical
      ? rule({
          ruleId: 'indexability.canonical.valid',
          category: 'indexability',
          title: 'Canonical is an absolute, valid URL',
          status: validityIssues.length === 0 ? 'pass' : 'warning',
          severity: 'medium',
          weight: 15,
          evidence: validityIssues.length ? validityIssues : [`Canonical: ${canonical}`],
          explanation:
            'Relative or malformed canonicals are resolved differently by different consumers and can point at the wrong URL.',
          recommendation: 'Emit the canonical as an absolute https URL, without parameters or fragments.',
          effort: 'quick',
        })
      : notTested({
          ruleId: 'indexability.canonical.valid',
          category: 'indexability',
          title: 'Canonical is an absolute, valid URL',
          weight: 15,
          reason: 'No canonical tag to validate',
        }),
  );

  // --- Canonical cross-origin ---------------------------------------------
  let crossOrigin: string | null = null;
  let sameOriginLabel = 'Origin compared successfully';
  if (canonical && pageUrl) {
    try {
      const canonicalUrl = new URL(canonical, pageUrl);
      const pageOrigin = new URL(pageUrl).origin;
      sameOriginLabel = `Origin matches ${pageOrigin}`;
      if (canonicalUrl.origin !== pageOrigin) {
        crossOrigin = `${canonicalUrl.origin} ≠ ${pageOrigin}`;
      }
    } catch {
      crossOrigin = 'Canonical URL could not be parsed';
    }
  }
  results.push(
    canonical && pageUrl
      ? rule({
          ruleId: 'indexability.canonical.cross-origin',
          category: 'indexability',
          title: 'Canonical points at the same origin',
          status: crossOrigin ? 'warning' : 'pass',
          severity: crossOrigin ? 'medium' : 'informational',
          weight: 10,
          evidence: crossOrigin ? [crossOrigin] : [sameOriginLabel],
          explanation:
            'A cross-domain canonical tells search engines this page duplicates another site. That is valid for syndication and accidental for internal pages.',
          recommendation: crossOrigin
            ? 'Confirm the cross-domain canonical is intentional; otherwise point it at the canonical URL on your own host.'
            : 'No change needed.',
          effort: 'quick',
        })
      : notTested({
          ruleId: 'indexability.canonical.cross-origin',
          category: 'indexability',
          title: 'Canonical points at the same origin',
          weight: 10,
          reason: pageUrl
            ? 'No canonical tag found'
            : 'No page URL supplied, so origin comparison is impossible',
        }),
  );

  // --- Meta robots noindex -------------------------------------------------
  const noindexDirective = page.metaRobots.find((value) => /noindex|none/.test(value)) ?? null;
  results.push(
    rule({
      ruleId: 'indexability.robots.noindex',
      category: 'indexability',
      title: 'Page is not blocked from indexing',
      status: noindexDirective ? 'fail' : 'pass',
      severity: noindexDirective ? 'critical' : 'informational',
      weight: 20,
      evidence: noindexDirective
        ? [`Meta robots: ${noindexDirective}`]
        : page.metaRobots.length
          ? [`Meta robots: ${page.metaRobots.join(', ')}`]
          : ['No meta robots directive (defaults to index, follow)'],
      explanation: noindexDirective
        ? 'A noindex directive removes the page from search results, which overrides every on-page improvement.'
        : 'No restrictive robots directive was found in the document head.',
      recommendation: noindexDirective
        ? 'Remove the noindex directive from the template or CMS page settings, then request re-indexing.'
        : 'No change needed.',
      effort: 'quick',
    }),
  );

  // --- X-Robots-Tag header -------------------------------------------------
  results.push(
    page.xRobotsTag
      ? rule({
          ruleId: 'indexability.xrobots-tag',
          category: 'indexability',
          title: 'X-Robots-Tag header does not block indexing',
          status: /noindex|none/i.test(page.xRobotsTag) ? 'fail' : 'pass',
          severity: /noindex|none/i.test(page.xRobotsTag) ? 'critical' : 'informational',
          weight: 5,
          evidence: [`X-Robots-Tag: ${page.xRobotsTag}`],
          explanation: 'The response header itself carried a robots directive, so it was evaluated.',
          recommendation: /noindex|none/i.test(page.xRobotsTag)
            ? 'Remove the noindex value from the server or CDN header configuration.'
            : 'No change needed.',
          effort: 'moderate',
        })
      : notTested({
          ruleId: 'indexability.xrobots-tag',
          category: 'indexability',
          title: 'X-Robots-Tag header does not block indexing',
          weight: 5,
          reason:
            'Response headers are not available; browser-side fetching cannot read X-Robots-Tag cross-origin',
        }),
  );

  // --- robots.txt ----------------------------------------------------------
  results.push(
    notTested({
      ruleId: 'indexability.robots-txt',
      category: 'indexability',
      title: 'robots.txt allows the page',
      weight: 5,
      reason: 'robots.txt was not fetched, so no claim is made about it',
      recommendation: 'Check /robots.txt manually, or use Search Console for the authoritative answer.',
    }),
  );

  return results;
}
