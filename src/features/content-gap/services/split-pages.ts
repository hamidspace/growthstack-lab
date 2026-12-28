/**
 * Splits a pasted competitor batch into individual pages.
 *
 * Two separators are accepted because people paste from different places:
 * `---PAGE---` on its own line, or the HTML comment `<!--PAGE-->`.
 */

const SEPARATOR = /^(?:---\s*PAGE\s*---|<!--\s*PAGE\s*-->)$/i;

const HTML_HINT = /<\s*(!doctype|html|head|body|div|p|h1|a\s|meta)\b/i;

export interface SplitResult {
  chunks: string[];
  error?: string;
}

export function splitPages(raw: string): SplitResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { chunks: [], error: 'Paste at least one competitor page, or upload saved .html files.' };
  }

  const chunks = trimmed
    .split(/\r?\n/)
    .reduce<string[]>((accumulator, line) => {
      if (SEPARATOR.test(line.trim())) {
        accumulator.push('');
        return accumulator;
      }
      accumulator[accumulator.length - 1] += `${line}\n`;
      return accumulator;
    }, [''])
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0);

  if (chunks.length === 0) {
    return { chunks: [], error: 'No page content was found between the separators.' };
  }

  const invalid = chunks.findIndex((chunk) => !HTML_HINT.test(chunk));
  if (invalid !== -1) {
    return {
      chunks: [],
      error: `Section ${invalid + 1} does not look like HTML. Paste the page source, not the rendered text.`,
    };
  }

  return { chunks };
}
