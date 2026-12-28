/**
 * Tool 06 — UTM builder & link tagger.
 *
 * Rules are deliberately conservative and inspectable: nothing is invented and
 * every change to what the user typed is reported as an issue, so a marketer can
 * see exactly why a value was lowercased or why a parameter was overwritten.
 */

export type UtmField = 'source' | 'medium' | 'campaign' | 'term' | 'content' | 'id';

export interface UtmInput {
  baseUrl: string;
  source: string;
  medium: string;
  campaign: string;
  term?: string;
  content?: string;
  id?: string;
}

export type IssueLevel = 'error' | 'warn' | 'info';

export interface UtmIssue {
  level: IssueLevel;
  field: UtmField | 'url';
  message: string;
}

export interface UtmParam {
  key: string;
  value: string;
}

export interface UtmResult {
  ok: boolean;
  url: string | null;
  params: UtmParam[];
  replaced: UtmParam[];
  issues: UtmIssue[];
}

/** Mediums that GA4 and most ad platforms recognise out of the box. */
export const KNOWN_MEDIUMS = [
  'cpc',
  'ppc',
  'paid',
  'display',
  'social',
  'social-paid',
  'social-organic',
  'email',
  'newsletter',
  'affiliate',
  'referral',
  'organic',
  'video',
  'audio',
  'sms',
  'push',
  'qr',
  'print',
  'partner',
  'event',
] as const;

/** Mediums people type that mean something else. */
const MEDIUM_ALIASES: Record<string, string> = {
  ppc: 'cpc',
  adwords: 'cpc',
  organic_search: 'organic',
  e-mail: 'email',
  mail: 'email',
  facebook: 'social',
  instagram: 'social',
  linkedin: 'social',
  twitter: 'social',
  x: 'social',
  tiktok: 'social',
};

const FIELD_ORDER: UtmField[] = ['source', 'medium', 'campaign', 'term', 'content', 'id'];

const PARAM_KEYS: Record<UtmField, string> = {
  source: 'utm_source',
  medium: 'utm_medium',
  campaign: 'utm_campaign',
  term: 'utm_term',
  content: 'utm_content',
  id: 'utm_id',
};

const LOWERCASE_FIELDS: UtmField[] = ['source', 'medium', 'campaign'];

export const PARAM_KEY_BY_FIELD = PARAM_KEYS;

const collapse = (value: string): string => value.trim().replace(/\s+/g, '-');

const hasNonAscii = (value: string): boolean => /[^\x20-\x7E]/.test(value);

export function buildUtm(input: UtmInput): UtmResult {
  const issues: UtmIssue[] = [];
  const raw: Record<UtmField, string> = {
    source: input.source ?? '',
    medium: input.medium ?? '',
    campaign: input.campaign ?? '',
    term: input.term ?? '',
    content: input.content ?? '',
    id: input.id ?? '',
  };

  const trimmedUrl = (input.baseUrl ?? '').trim();
  if (trimmedUrl.length === 0) {
    issues.push({ level: 'error', field: 'url', message: 'Paste the destination URL you want to tag.' });
    return { ok: false, url: null, params: [], replaced: [], issues };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmedUrl);
  } catch {
    issues.push({
      level: 'error',
      field: 'url',
      message: 'That is not a full URL. It needs a scheme and a host, for example https://example.com/page.',
    });
    return { ok: false, url: null, params: [], replaced: [], issues };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    issues.push({ level: 'error', field: 'url', message: 'Only http and https links can be tagged.' });
    return { ok: false, url: null, params: [], replaced: [], issues };
  }

  if (parsed.protocol === 'http:') {
    issues.push({
      level: 'warn',
      field: 'url',
      message: 'This link is http. Tagging it does not fix the redirect that HTTPS will add — use the https version.',
    });
  }

  if (parsed.hash.length > 1) {
    issues.push({
      level: 'info',
      field: 'url',
      message: 'The #fragment is kept, but analytics usually never sees it: browsers do not send fragments to the server.',
    });
  }

  if (parsed.pathname === '/' || parsed.pathname === '') {
    issues.push({
      level: 'info',
      field: 'url',
      message: 'The link points at the site root. Tagging a deeper landing page normally gives cleaner reports.',
    });
  }

  for (const field of ['source', 'medium', 'campaign'] as UtmField[]) {
    if (raw[field].trim().length === 0) {
      issues.push({ level: 'error', field, message: `utm_${field} is required by GA4 and every other analytics tool.` });
    }
  }

  const values = {} as Record<UtmField, string>;
  for (const field of FIELD_ORDER) {
    const original = raw[field];
    if (original.trim().length === 0) {
      values[field] = '';
      continue;
    }

    let value = collapse(original);

    if (/\s/.test(original.trim())) {
      issues.push({
        level: 'warn',
        field,
        message: `Spaces became hyphens: "${original.trim()}" → "${value}".`,
      });
    }

    if (LOWERCASE_FIELDS.includes(field) && value !== value.toLowerCase()) {
      issues.push({
        level: 'warn',
        field,
        message: `Report filters are case-sensitive, so "${value}" was lowercased.`,
      });
      value = value.toLowerCase();
    }

    if (hasNonAscii(value)) {
      issues.push({
        level: 'warn',
        field,
        message: 'Non-ASCII characters get percent-encoded and often split the same campaign into two rows.',
      });
    }

    if (/[?&=#/]/.test(value)) {
      issues.push({
        level: 'warn',
        field,
        message: `Reserved URL characters in the value will be encoded (%XX) and look noisy in reports.`,
      });
    }

    if (value.length > 60) {
      issues.push({ level: 'warn', field, message: 'Longer than 60 characters — most reports truncate this.' });
    }

    const alias = MEDIUM_ALIASES[value.toLowerCase()];
    if (field === 'medium' && alias && alias !== value) {
      issues.push({
        level: 'warn',
        field,
        message: `"${value}" is not a standard medium. "${alias}" keeps your channels grouped.`,
      });
      value = alias;
    }

    values[field] = value;
  }

  if (values.medium && !KNOWN_MEDIUMS.includes(values.medium as (typeof KNOWN_MEDIUMS)[number])) {
    issues.push({
      level: 'info',
      field: 'medium',
      message: `"${values.medium}" is not on the standard medium list. It still works, but it will not sit in the default channel groupings.`,
    });
  }

  if (values.medium === 'email' && values.content.trim().length === 0) {
    issues.push({
      level: 'info',
      field: 'content',
      message: 'For email, utm_content is how you tell two links in the same send apart. Add it if you track clicks per link.',
    });
  }

  const replaced: UtmParam[] = [];
  const next = new URL(parsed.toString());
  for (const key of Object.values(PARAM_KEYS)) {
    const existing = next.searchParams.get(key);
    if (existing !== null) {
      replaced.push({ key, value: existing });
      next.searchParams.delete(key);
    }
  }
  if (replaced.length > 0) {
    issues.push({
      level: 'warn',
      field: 'url',
      message: `The URL already carried ${replaced.length} utm parameter(s). They were replaced, not appended.`,
    });
  }

  const params: UtmParam[] = [];
  for (const field of FIELD_ORDER) {
    const value = values[field];
    if (!value) continue;
    next.searchParams.set(PARAM_KEYS[field], value);
    params.push({ key: PARAM_KEYS[field], value });
  }

  const hasError = issues.some((issue) => issue.level === 'error');
  return {
    ok: !hasError,
    url: hasError ? null : next.toString(),
    params,
    replaced,
    issues,
  };
}

/** Numeric score used by the UI: share of checks with no error and no warning. */
export function hygieneScore(issues: UtmIssue[]): number {
  if (issues.length === 0) return 100;
  const penalty = issues.reduce((sum, issue) => {
    if (issue.level === 'error') return sum + 25;
    if (issue.level === 'warn') return sum + 10;
    return sum + 2;
  }, 0);
  return Math.max(0, 100 - penalty);
}
