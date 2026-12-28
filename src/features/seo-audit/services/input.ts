/**
 * Input validation for the three audit sources (brief §5).
 * All functions are pure so they can be unit-tested without a DOM.
 */

export interface ValidationResult {
  ok: boolean;
  value: string;
  error?: string;
  warnings: string[];
}

const HTML_HINT = /<\s*(!doctype|html|head|body|div|p|h1|a\s|meta)\b/i;

export function normalizeUrl(raw: string): ValidationResult {
  const value = raw.trim();
  const warnings: string[] = [];

  if (!value) {
    return { ok: false, value, error: 'Enter the URL of the page you want to audit.', warnings };
  }

  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return {
      ok: false,
      value,
      error: 'That does not look like a valid URL. Example: https://example.com/page',
      warnings,
    };
  }

  if (!parsed.hostname.includes('.')) {
    return { ok: false, value, error: 'The URL needs a domain, for example example.com.', warnings };
  }
  if (!/^https?:$/.test(parsed.protocol)) {
    return { ok: false, value, error: 'Only http and https URLs can be audited.', warnings };
  }
  if (parsed.protocol === 'http:') {
    warnings.push('The URL uses http:// — the audit will report the page as not served over HTTPS.');
  }
  if (value !== withScheme) {
    warnings.push(`Interpreted as ${withScheme}`);
  }

  return { ok: true, value: parsed.toString(), warnings };
}

export function validateHtmlInput(raw: string): ValidationResult {
  const value = raw;
  const warnings: string[] = [];
  const trimmed = value.trim();

  if (!trimmed) {
    return { ok: false, value, error: 'Paste the page HTML or upload the saved .html file first.', warnings };
  }
  if (trimmed.length < 40) {
    return { ok: false, value, error: 'The input is too short to be a page. Paste the full HTML document.', warnings };
  }
  if (!HTML_HINT.test(trimmed)) {
    return {
      ok: false,
      value,
      error: 'No HTML tags were detected. Paste the page source (Ctrl+U → copy all), not the rendered text.',
      warnings,
    };
  }

  if (!/<head[\s>]/i.test(trimmed)) {
    warnings.push('No <head> element found; metadata rules will report missing tags.');
  }
  if (trimmed.length > 3_000_000) {
    warnings.push('The input is larger than 3 MB. Only the first 3 MB are analysed in this browser session.');
  }

  return { ok: true, value, warnings };
}

export function isSafeHtmlFileName(fileName: string): boolean {
  return /\.(html?|xhtml)$/i.test(fileName);
}
