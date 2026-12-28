import type { RuleResult } from '../types';
import { rule, type RuleContext } from './helpers';

/** Brief §6.1 (Open Graph / Twitter card) — scored as its own 5% category. */
export function runSocialRules({ page }: RuleContext): RuleResult[] {
  const results: RuleResult[] = [];
  const og = page.openGraph;
  const twitter = page.twitter;

  results.push(
    rule({
      ruleId: 'social.og.title',
      category: 'social',
      title: 'Open Graph title present',
      status: og['og:title'] ? 'pass' : 'fail',
      severity: og['og:title'] ? 'informational' : 'medium',
      weight: 25,
      evidence: og['og:title'] ? [`og:title: ${og['og:title']}`] : ['No og:title meta tag'],
      explanation:
        'og:title controls the headline shown when the page is shared on WhatsApp, Facebook and LinkedIn. Without it the platform guesses.',
      recommendation: og['og:title']
        ? 'Keep it shorter than the page title and written for a social feed.'
        : 'Add <meta property="og:title" content="…"> with the promise of the page.',
      effort: 'quick',
    }),
  );

  results.push(
    rule({
      ruleId: 'social.og.description',
      category: 'social',
      title: 'Open Graph description present',
      status: og['og:description'] ? 'pass' : 'warning',
      severity: og['og:description'] ? 'informational' : 'low',
      weight: 20,
      evidence: og['og:description'] ? [`og:description: ${og['og:description']}`] : ['No og:description meta tag'],
      explanation: 'The social description is the body copy of a shared link preview.',
      recommendation: og['og:description']
        ? 'No change needed.'
        : 'Add <meta property="og:description" content="…"> with 100–150 characters.',
      effort: 'quick',
    }),
  );

  results.push(
    rule({
      ruleId: 'social.og.image',
      category: 'social',
      title: 'Open Graph image present',
      status: og['og:image'] ? 'pass' : 'warning',
      severity: og['og:image'] ? 'informational' : 'medium',
      weight: 25,
      evidence: og['og:image'] ? [`og:image: ${og['og:image']}`] : ['No og:image meta tag'],
      explanation:
        'Shared links render as text-only without an image, which measurably reduces clicks on social and messaging channels. This audit checks the tag only; it does not fetch or verify the image file.',
      recommendation: og['og:image']
        ? 'Confirm the file is at least 1200×630 and publicly reachable.'
        : 'Add <meta property="og:image" content="https://…/og-image.png"> at 1200×630.',
      effort: 'quick',
    }),
  );

  results.push(
    rule({
      ruleId: 'social.twitter.card',
      category: 'social',
      title: 'Twitter card type declared',
      status: twitter['twitter:card'] ? 'pass' : 'warning',
      severity: twitter['twitter:card'] ? 'informational' : 'low',
      weight: 20,
      evidence: twitter['twitter:card']
        ? [`twitter:card: ${twitter['twitter:card']}`]
        : ['No twitter:card meta tag'],
      explanation:
        'The card type decides whether a link expands into a large image preview on X. Many platforms fall back to Open Graph, which is why this is a warning, not a failure.',
      recommendation: twitter['twitter:card']
        ? 'No change needed.'
        : 'Add <meta name="twitter:card" content="summary_large_image"> along with twitter:title and twitter:image.',
      effort: 'quick',
    }),
  );

  results.push(
    rule({
      ruleId: 'social.og.url-type',
      category: 'social',
      title: 'Open Graph URL and type present',
      status: og['og:url'] && og['og:type'] ? 'pass' : 'warning',
      severity: 'low',
      weight: 10,
      evidence: [
        `og:url: ${og['og:url'] ?? 'missing'}`,
        `og:type: ${og['og:type'] ?? 'missing'}`,
        `og:site_name: ${og['og:site_name'] ?? 'missing'}`,
      ],
      explanation: 'og:url and og:type remove ambiguity when the same content is reachable at several URLs.',
      recommendation: 'Add og:url with the canonical URL and og:type (website, article, product…).',
      effort: 'quick',
    }),
  );

  return results;
}
