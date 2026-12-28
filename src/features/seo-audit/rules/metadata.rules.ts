import type { RuleResult } from '../types';
import { listEvidence, rule, type RuleContext } from './helpers';

const GENERIC_TITLES = /^(home|homepage|untitled|new page|index|welcome|page \d+|document)$/i;

/** Brief §6.1 — title and meta description. */
export function runMetadataRules({ page }: RuleContext): RuleResult[] {
  const results: RuleResult[] = [];
  const title = page.title;
  const description = page.metaDescription;

  // --- Title presence -------------------------------------------------------
  results.push(
    rule({
      ruleId: 'metadata.title.present',
      category: 'metadata',
      title: 'Title tag present',
      status: title ? 'pass' : 'fail',
      severity: title ? 'informational' : 'critical',
      weight: 25,
      evidence: title ? [`<title>${title}</title>`] : ['No <title> element found in <head>'],
      explanation: title
        ? 'The document defines a title, which is the primary clickable snippet in search results.'
        : 'Without a title tag a search engine writes its own snippet, so the page loses control of the message shown in results.',
      recommendation: title
        ? 'Keep the title aligned with the page intent whenever the page content changes.'
        : 'Add a unique <title> inside <head>, 50–60 characters long, leading with the page topic and ending with the brand.',
      effort: 'quick',
    }),
  );

  // --- Title length (guidance, not a ranking law) ---------------------------
  const titleLength = page.titleLength;
  const titleLengthStatus = !title ? 'not-tested' : titleLength < 15 ? 'warning' : titleLength > 60 ? 'warning' : 'pass';
  results.push(
    title
      ? rule({
          ruleId: 'metadata.title.length',
          category: 'metadata',
          title: 'Title length within display guidance',
          status: titleLengthStatus === 'pass' ? 'pass' : 'warning',
          severity: 'low',
          weight: 20,
          evidence: [`Title length: ${titleLength} characters`, `Title: ${title}`],
          explanation:
            'Titles around 50–60 characters usually avoid truncation in search results. This is display guidance, not a ranking threshold — Google may still rewrite titles.',
          recommendation:
            titleLength < 15
              ? 'Extend the title with the service, location or product qualifier so it reads as a complete phrase.'
              : titleLength > 60
                ? 'Shorten the title so the primary phrase survives truncation on mobile results.'
                : 'Leave the title as is and keep the primary phrase in the first 40 characters.',
          effort: 'quick',
        })
      : rule({
          ruleId: 'metadata.title.length',
          category: 'metadata',
          title: 'Title length within display guidance',
          status: 'not-tested',
          severity: 'informational',
          weight: 20,
          evidence: [],
          explanation: 'No title was found, so length cannot be evaluated.',
          recommendation: 'Add a title first, then re-run the audit to review its length.',
          effort: 'quick',
          notTestedReason: 'Title tag missing',
        }),
  );

  // --- Title quality --------------------------------------------------------
  const qualityIssues: string[] = [];
  if (title) {
    if (GENERIC_TITLES.test(title)) qualityIssues.push(`Generic title: "${title}"`);
    if (!/[|\-–—:]/.test(title) && title.split(' ').length < 3) qualityIssues.push('Title has no brand or qualifier segment');
    if (/\b(keyword|seo|best seo|put your|insert)\b/i.test(title)) qualityIssues.push('Placeholder-style wording detected');
  }
  results.push(
    title
      ? rule({
          ruleId: 'metadata.title.quality',
          category: 'metadata',
          title: 'Title is specific and branded',
          status: qualityIssues.length === 0 ? 'pass' : 'warning',
          severity: 'medium',
          weight: 15,
          evidence: qualityIssues.length ? listEvidence(qualityIssues) : [`Title: ${title}`],
          explanation:
            'A specific, branded title helps the page compete for the intent it targets. This is an editorial review signal, not an automated ranking factor check.',
          recommendation:
            'Write the title as "<Primary topic/service> | <Qualifier> | <Brand>" and make it unique across the site.',
          effort: 'quick',
        })
      : rule({
          ruleId: 'metadata.title.quality',
          category: 'metadata',
          title: 'Title is specific and branded',
          status: 'not-tested',
          severity: 'informational',
          weight: 15,
          evidence: [],
          explanation: 'No title to evaluate.',
          recommendation: 'Add a title first.',
          effort: 'quick',
          notTestedReason: 'Title tag missing',
        }),
  );

  // --- Meta description present --------------------------------------------
  results.push(
    rule({
      ruleId: 'metadata.description.present',
      category: 'metadata',
      title: 'Meta description present',
      status: description ? 'pass' : 'fail',
      severity: description ? 'informational' : 'high',
      weight: 25,
      evidence: description ? [`${description.length} characters`] : ['No <meta name="description"> in <head>'],
      explanation: description
        ? 'The page supplies its own snippet copy, which raises click-through consistency in results.'
        : 'Without a meta description, search engines synthesise a snippet from page text, which may not match the intended pitch.',
      recommendation: description
        ? 'Refresh the description whenever the offer or primary keyword changes.'
        : 'Add <meta name="description"> with 140–160 characters: what the page offers, for whom, and a reason to click.',
      effort: 'quick',
    }),
  );

  // --- Meta description length --------------------------------------------
  const descriptionLength = page.metaDescriptionLength;
  results.push(
    description
      ? rule({
          ruleId: 'metadata.description.length',
          category: 'metadata',
          title: 'Meta description length within display guidance',
          status: descriptionLength >= 70 && descriptionLength <= 160 ? 'pass' : 'warning',
          severity: 'low',
          weight: 15,
          evidence: [`Description length: ${descriptionLength} characters`, description],
          explanation:
            'Descriptions between roughly 70 and 160 characters usually survive desktop truncation. Length does not affect ranking directly.',
          recommendation:
            descriptionLength < 70
              ? 'Expand the description with the concrete benefit and a call to action.'
              : descriptionLength > 160
                ? 'Trim the description so the call to action is not cut off on mobile.'
                : 'Keep the description and review it against the current offer.',
          effort: 'quick',
        })
      : rule({
          ruleId: 'metadata.description.length',
          category: 'metadata',
          title: 'Meta description length within display guidance',
          status: 'not-tested',
          severity: 'informational',
          weight: 15,
          evidence: [],
          explanation: 'No description to measure.',
          recommendation: 'Add a meta description first.',
          effort: 'quick',
          notTestedReason: 'Meta description missing',
        }),
  );

  return results;
}
