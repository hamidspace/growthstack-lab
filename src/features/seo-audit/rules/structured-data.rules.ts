import type { RuleResult } from '../types';
import { listEvidence, rule, type RuleContext } from './helpers';

const RECOGNISED_TYPES = [
  'Organization',
  'LocalBusiness',
  'Product',
  'Article',
  'WebSite',
  'BreadcrumbList',
  'FAQPage',
  'Service',
  'WebPage',
];

/** Brief §6.6 — structured data. Parsing only: no claim about Rich Results eligibility. */
export function runStructuredDataRules({ page }: RuleContext): RuleResult[] {
  const results: RuleResult[] = [];
  const blocks = page.structuredData;
  const parsed = blocks.filter((block) => block.parsed);
  const invalid = blocks.filter((block) => !block.parsed);
  const types = Array.from(new Set(parsed.flatMap((block) => block.types)));
  const recognised = types.filter((type) => RECOGNISED_TYPES.includes(type));

  results.push(
    rule({
      ruleId: 'structured.jsonld.present',
      category: 'structuredData',
      title: 'JSON-LD structured data present',
      status: blocks.length > 0 ? 'pass' : 'warning',
      severity: blocks.length > 0 ? 'informational' : 'medium',
      weight: 50,
      evidence:
        blocks.length > 0
          ? [`${blocks.length} application/ld+json block(s) found`, ...(types.length ? [`Types: ${types.join(', ')}`] : [])]
          : ['No application/ld+json script found'],
      explanation:
        'JSON-LD is the format Google documents for structured data. Its presence makes the page eligible to be considered for enhanced result features; eligibility is decided by Google, not by this audit.',
      recommendation:
        blocks.length > 0
          ? 'Keep the schema aligned with visible page content; never mark up claims the page does not show.'
          : 'Add one JSON-LD block describing the page: WebSite or Organization on the homepage, Service/Product/FAQPage on inner pages.',
      effort: 'moderate',
    }),
  );

  results.push(
    rule({
      ruleId: 'structured.jsonld.valid',
      category: 'structuredData',
      title: 'JSON-LD blocks parse without errors',
      status: blocks.length === 0 ? 'not-tested' : invalid.length === 0 ? 'pass' : 'fail',
      severity: invalid.length === 0 ? 'informational' : 'high',
      weight: 30,
      evidence:
        blocks.length === 0
          ? ['No JSON-LD blocks to validate']
          : invalid.length === 0
            ? [`All ${blocks.length} block(s) parsed as valid JSON`]
            : listEvidence(invalid.map((block) => `Parse error: ${block.error ?? 'unknown'} in "${block.raw.slice(0, 80)}"`)),
      explanation:
        'Invalid JSON is ignored entirely by search engines, so a syntax error silently removes all structured data from the page.',
      recommendation:
        invalid.length === 0
          ? 'No change needed. Re-validate after any template change.'
          : 'Fix the JSON syntax, then validate the rendered page with the Rich Results Test before publishing.',
      effort: 'quick',
      notTestedReason: blocks.length === 0 ? 'No JSON-LD blocks found' : undefined,
    }),
  );

  results.push(
    rule({
      ruleId: 'structured.jsonld.types',
      category: 'structuredData',
      title: 'Recognised schema type declared',
      status: types.length === 0 ? 'not-tested' : recognised.length > 0 ? 'pass' : 'warning',
      severity: recognised.length > 0 ? 'informational' : 'low',
      weight: 20,
      evidence:
        types.length === 0
          ? ['No @type values found']
          : [`Types found: ${types.join(', ')}`, `Recognised: ${recognised.join(', ') || 'none'}`],
      explanation:
        `The audit recognises these types: ${RECOGNISED_TYPES.join(', ')}. Other types are valid schema.org but are outside the scope of this report.`,
      recommendation:
        recognised.length > 0
          ? 'No change needed.'
          : 'Use one of the documented types and include the properties Google requires for the rich result you are targeting.',
      effort: 'moderate',
      notTestedReason: types.length === 0 ? 'No @type value in the JSON-LD blocks' : undefined,
    }),
  );

  return results;
}
