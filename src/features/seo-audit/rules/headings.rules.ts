import type { RuleResult } from '../types';
import { listEvidence, rule, type RuleContext } from './helpers';

/** Brief §6.2 — heading structure. */
export function runHeadingRules({ page }: RuleContext): RuleResult[] {
  const results: RuleResult[] = [];
  const headings = page.headings;
  const h1s = headings.filter((heading) => heading.level === 1);
  const outline = headings.map((heading) => `${'  '.repeat(heading.level - 1)}H${heading.level}: ${heading.text || '(empty)'}`);

  // --- H1 present ----------------------------------------------------------
  results.push(
    rule({
      ruleId: 'headings.h1.present',
      category: 'headings',
      title: 'Page has a level-1 heading',
      status: h1s.length > 0 ? 'pass' : headings.length === 0 ? 'not-tested' : 'fail',
      severity: h1s.length > 0 ? 'informational' : 'high',
      weight: 30,
      evidence: h1s.length ? h1s.map((heading) => `H1: ${heading.text}`) : ['No <h1> found'],
      explanation:
        'An H1 states the page topic for readers and assistive technology. Whether it is a ranking factor is disputed; missing it remains a structure and accessibility problem.',
      recommendation:
        'Add one H1 that restates the page promise in plain language, placed before supporting sections.',
      effort: 'quick',
      notTestedReason: headings.length === 0 ? 'No headings of any level were found' : undefined,
    }),
  );

  // --- Single H1 (review item, not a hard rule) ---------------------------
  results.push(
    rule({
      ruleId: 'headings.h1.single',
      category: 'headings',
      title: 'Single dominant H1',
      status: h1s.length === 0 ? 'not-tested' : h1s.length === 1 ? 'pass' : 'warning',
      severity: 'medium',
      weight: 15,
      evidence:
        h1s.length === 0
          ? []
          : h1s.length === 1
            ? [`H1: ${h1s[0].text}`]
            : listEvidence(h1s.map((heading, index) => `H1 #${index + 1}: ${heading.text}`)),
      explanation:
        'Multiple H1s are valid HTML and are not a ranking penalty by themselves. They are flagged only as a review item because they can blur the page hierarchy.',
      recommendation:
        h1s.length > 1
          ? 'Decide which H1 carries the main promise and demote the others to H2, unless the sections are genuinely separate articles.'
          : 'No change needed; keep the H1 aligned with the title.',
      effort: 'quick',
      notTestedReason: h1s.length === 0 ? 'No H1 present to evaluate' : undefined,
    }),
  );

  // --- Level jumps ---------------------------------------------------------
  const jumps: string[] = [];
  for (let index = 1; index < headings.length; index += 1) {
    const previous = headings[index - 1];
    const current = headings[index];
    if (current.level - previous.level > 1) {
      jumps.push(`H${previous.level} → H${current.level} before "${current.text || '(empty)'}"`);
    }
  }
  results.push(
    rule({
      ruleId: 'headings.hierarchy.jumps',
      category: 'headings',
      title: 'No skipped heading levels',
      status: headings.length === 0 ? 'not-tested' : jumps.length === 0 ? 'pass' : 'warning',
      severity: 'low',
      weight: 20,
      evidence: jumps.length ? listEvidence(jumps) : ['Heading order: ' + (outline.length ? outline.join(' | ') : 'n/a')],
      explanation:
        'Skipping levels (H2 → H4) breaks the document outline used by screen readers and by outline parsers.',
      recommendation: 'Renumber the affected headings so each level only nests one step deeper than its parent.',
      effort: 'quick',
      notTestedReason: headings.length === 0 ? 'No headings found' : undefined,
    }),
  );

  // --- Empty headings ------------------------------------------------------
  const empties = headings.filter((heading) => heading.text.length === 0);
  results.push(
    rule({
      ruleId: 'headings.empty',
      category: 'headings',
      title: 'No empty headings',
      status: headings.length === 0 ? 'not-tested' : empties.length === 0 ? 'pass' : 'warning',
      severity: 'low',
      weight: 10,
      evidence: empties.length
        ? empties.map((heading) => `H${heading.level} #${heading.position} is empty`)
        : ['All headings contain text'],
      explanation: 'Empty headings add outline noise and give screen-reader users no information.',
      recommendation: 'Either fill the heading with its section label or remove the element and keep the styling.',
      effort: 'quick',
      notTestedReason: headings.length === 0 ? 'No headings found' : undefined,
    }),
  );

  // --- Duplicate headings --------------------------------------------------
  const counts = new Map<string, number>();
  headings.forEach((heading) => {
    const key = heading.text.toLowerCase();
    if (key.length === 0) return;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  const duplicates = Array.from(counts.entries()).filter(([, count]) => count > 1);
  results.push(
    rule({
      ruleId: 'headings.duplicates',
      category: 'headings',
      title: 'No repeated heading text',
      status: headings.length === 0 ? 'not-tested' : duplicates.length === 0 ? 'pass' : 'warning',
      severity: 'low',
      weight: 10,
      evidence: duplicates.length
        ? listEvidence(duplicates.map(([text, count]) => `"${text}" appears ${count}×`))
        : ['No duplicated heading text'],
      explanation:
        'Repeated headings make navigation ambiguous and usually indicate template duplication rather than deliberate structure.',
      recommendation: 'Differentiate repeated headings with the section-specific detail they describe.',
      effort: 'quick',
      notTestedReason: headings.length === 0 ? 'No headings found' : undefined,
    }),
  );

  // --- Outline completeness ------------------------------------------------
  const hasH2 = headings.some((heading) => heading.level === 2);
  const longForm = page.wordCount > 400;
  results.push(
    rule({
      ruleId: 'headings.outline.sections',
      category: 'headings',
      title: longForm ? 'Long content split into H2 sections' : 'Section headings used',
      status: headings.length === 0 ? 'not-tested' : hasH2 ? 'pass' : longForm ? 'warning' : 'pass',
      severity: 'low',
      weight: 15,
      evidence: [`Word count: ${page.wordCount}`, `H2 count: ${headings.filter((h) => h.level === 2).length}`],
      explanation:
        'Long pages without H2 sections are hard to scan and give search engines no extractable section topics.',
      recommendation: hasH2
        ? 'Keep one idea per H2 section so future featured-snippet work stays possible.'
        : 'Break the copy into 3–6 H2 sections, each answering one question the visitor has.',
      effort: 'moderate',
      notTestedReason: headings.length === 0 ? 'No headings found' : undefined,
    }),
  );

  return results;
}
