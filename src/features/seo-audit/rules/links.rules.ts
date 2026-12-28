import type { RuleResult } from '../types';
import { listEvidence, rule, type RuleContext } from './helpers';

/**
 * Brief §6.4 — links.
 * Important honesty constraint: this audit EXTRACTS links. It does not test
 * them, so nothing here may be described as "broken".
 */
export function runLinkRules({ page }: RuleContext): RuleResult[] {
  const results: RuleResult[] = [];
  const links = page.links;
  const internal = links.filter((link) => !link.isExternal);
  const external = links.filter((link) => link.isExternal);

  // --- Empty hrefs ---------------------------------------------------------
  const emptyHref = links.filter((link) => link.href.length === 0);
  results.push(
    rule({
      ruleId: 'links.href.empty',
      category: 'links',
      title: 'No links with an empty href',
      status: links.length === 0 ? 'not-tested' : emptyHref.length === 0 ? 'pass' : 'fail',
      severity: emptyHref.length === 0 ? 'informational' : 'medium',
      weight: 20,
      evidence:
        links.length === 0
          ? ['No <a> elements found']
          : emptyHref.length === 0
            ? [`${links.length} links, all with a href value`]
            : [`${emptyHref.length} <a> elements have an empty href`],
      explanation:
        'An <a> with no href is not a crawlable link and is skipped by keyboard navigation semantics.',
      recommendation: 'Replace the element with a <button> for actions, or add the real destination URL.',
      effort: 'quick',
      notTestedReason: links.length === 0 ? 'No links in the HTML' : undefined,
    }),
  );

  // --- Anchor text ---------------------------------------------------------
  const weakAnchors = links.filter(
    (link) => link.href.length > 0 && (link.text.length === 0 || /^(click here|read more|learn more|here|more|link)$/i.test(link.text)),
  );
  results.push(
    rule({
      ruleId: 'links.anchor-text',
      category: 'links',
      title: 'Links use descriptive anchor text',
      status: links.length === 0 ? 'not-tested' : weakAnchors.length === 0 ? 'pass' : 'warning',
      severity: 'medium',
      weight: 25,
      evidence:
        links.length === 0
          ? ['No <a> elements found']
          : weakAnchors.length === 0
            ? ['All links carry anchor text']
            : listEvidence(
                weakAnchors.map(
                  (link) => `href="${link.href}" anchor text: "${link.text || '(none)'}"`,
                ),
              ),
      explanation:
        'Link text is the only description search engines and screen-reader users get about the destination. "Click here" and image-only links carry no topic signal.',
      recommendation:
        'Rewrite anchors to name the destination ("see the SEO audit methodology"), or add visually hidden text plus an aria-label for icon links.',
      effort: 'quick',
      notTestedReason: links.length === 0 ? 'No links in the HTML' : undefined,
    }),
  );

  // --- Placeholder links ---------------------------------------------------
  const placeholders = links.filter((link) => link.isPlaceholder);
  results.push(
    rule({
      ruleId: 'links.placeholder',
      category: 'links',
      title: 'No placeholder links',
      status: links.length === 0 ? 'not-tested' : placeholders.length === 0 ? 'pass' : 'warning',
      severity: 'low',
      weight: 20,
      evidence:
        links.length === 0
          ? ['No <a> elements found']
          : placeholders.length === 0
            ? ['No "#" or javascript: placeholders found']
            : listEvidence(placeholders.map((link) => `href="${link.href}" (placeholder)`)),
      explanation:
        'Placeholder hrefs create dead ends that look clickable and waste crawl paths on the same URL.',
      recommendation: 'Point them at real destinations, or convert them to <button> elements.',
      effort: 'quick',
      notTestedReason: links.length === 0 ? 'No links in the HTML' : undefined,
    }),
  );

  // --- Internal links present ---------------------------------------------
  results.push(
    rule({
      ruleId: 'links.internal.present',
      category: 'links',
      title: 'Page links to other pages on the site',
      status: links.length === 0 ? 'not-tested' : internal.length > 0 ? 'pass' : 'warning',
      severity: 'medium',
      weight: 20,
      evidence:
        links.length === 0
          ? ['No <a> elements found']
          : [
              `Internal links: ${internal.length}`,
              `External links: ${external.length}`,
              internal.length > 0 ? `Example: ${internal[0].resolvedHref || internal[0].href}` : 'No internal links',
            ],
      explanation:
        'Internal links distribute authority and let crawlers discover the rest of the site. A page with only outbound links is a dead end.',
      recommendation:
        internal.length > 0
          ? 'Keep contextual internal links inside body copy, not only in navigation.'
          : 'Add links to your service, pricing and related-tool pages inside the body copy.',
      effort: 'moderate',
      notTestedReason: links.length === 0 ? 'No links in the HTML' : undefined,
    }),
  );

  // --- rel attributes on new-tab links ------------------------------------
  const newTabLinks = links.filter((link) => link.target === '_blank');
  const unsafeNewTab = newTabLinks.filter(
    (link) => !/noopener/.test(link.rel) && !/noreferrer/.test(link.rel),
  );
  results.push(
    rule({
      ruleId: 'links.external.rel',
      category: 'links',
      title: 'New-tab links are safe and attributed',
      status: newTabLinks.length === 0 ? 'pass' : unsafeNewTab.length === 0 ? 'pass' : 'warning',
      severity: 'low',
      weight: 15,
      evidence:
        newTabLinks.length === 0
          ? ['No target="_blank" links']
          : unsafeNewTab.length === 0
            ? [`${newTabLinks.length} new-tab links declare rel="noopener" or "noreferrer"`]
            : listEvidence(
                unsafeNewTab.map((link) => `target="_blank" without noopener: href="${link.href}"`),
              ),
      explanation:
        'rel="noopener" prevents the opened page from accessing window.opener. rel="nofollow"/"sponsored"/"ugc" are attribution choices, not errors, so this audit only reports the ones in use.',
      recommendation:
        unsafeNewTab.length === 0
          ? 'No change needed. Keep sponsored and affiliate links marked sponsored when they are added.'
          : 'Add rel="noopener noreferrer" to every target="_blank" link.',
      effort: 'quick',
    }),
  );

  return results;
}
