/**
 * Deterministic title / description rewriting.
 *
 * Rules of engagement (see docs/06-tool-02-meta-rewriter.md):
 * - nothing is invented: every proposal is built from the primary keyword, the
 *   page H1, the existing tag, the brand and the call-to-action the user typed;
 * - every change is explained in `notes`, so a proposal can be argued with;
 * - length limits are display guidance, not ranking law, and are stated as such.
 */

import type {
  BatchRewriteResult,
  DuplicateGroup,
  FieldRewrite,
  MetaIssue,
  MetaField,
  PageMetaInput,
  PageRewrite,
  RewriteOptions,
  RewriteSummary,
} from '../types';

export const DEFAULT_OPTIONS: RewriteOptions = {
  brand: '',
  separator: ' | ',
  primaryKeyword: '',
  maxTitle: 60,
  minTitle: 15,
  maxDescription: 160,
  minDescription: 70,
  callToAction: ' Learn more.',
  stripBrandSuffix: true,
};

export function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** Removes a trailing "— Brand" / "| Brand" segment so it is not duplicated. */
export function stripBrandSuffix(title: string, brand: string): string {
  const clean = collapseWhitespace(title);
  const target = collapseWhitespace(brand);
  if (!target) return clean;
  if (!clean.toLowerCase().endsWith(target.toLowerCase())) return clean;
  const head = clean
    .slice(0, clean.length - target.length)
    .replace(/[\s|,;:·/\\\-–—]+$/u, '')
    .trim();
  return head.length > 0 ? head : clean;
}

/** Cuts on a word boundary when one is available in the last 40% of the budget. */
export function truncateAtWord(value: string, max: number): string {
  const text = collapseWhitespace(value);
  if (max <= 0) return '';
  if (text.length <= max) return text;
  const window = text.slice(0, max + 1);
  const lastSpace = window.lastIndexOf(' ');
  const candidate = lastSpace >= Math.floor(max * 0.6) ? window.slice(0, lastSpace) : text.slice(0, max);
  return candidate.replace(/[\s,;:·/\\\-–—]+$/u, '').trim();
}

function truncateAtSentence(value: string, max: number): string {
  const text = collapseWhitespace(value);
  if (text.length <= max) return text;
  const window = text.slice(0, max + 1);
  const stops = [window.lastIndexOf('. '), window.lastIndexOf('! '), window.lastIndexOf('? ')];
  const lastStop = Math.max(...stops);
  if (lastStop >= Math.floor(max * 0.5)) return window.slice(0, lastStop + 1).trim();
  return truncateAtWord(text, max);
}

function statusFor(length: number, min: number, max: number): FieldRewrite['status'] {
  if (length === 0) return 'missing';
  if (length > max) return 'too-long';
  if (length < min) return 'too-short';
  return 'ok';
}

export function buildTitle(page: PageMetaInput, options: RewriteOptions): FieldRewrite {
  const current = page.title ? collapseWhitespace(page.title) : null;
  const brand = collapseWhitespace(options.brand);
  const keyword = collapseWhitespace(options.primaryKeyword);
  const notes: string[] = [];

  let core = '';
  let source = '';
  if (keyword) {
    core = keyword;
    source = 'primary keyword';
  } else if (page.h1) {
    core = collapseWhitespace(page.h1);
    source = 'page H1';
  } else if (current) {
    core = options.stripBrandSuffix ? stripBrandSuffix(current, brand) : current;
    source = 'existing title';
  }

  if (!core) {
    return {
      field: 'title',
      current,
      proposed: '',
      changed: false,
      length: 0,
      status: 'missing',
      notes: ['No title, H1 or primary keyword in the input — write this title by hand before publishing.'],
    };
  }

  notes.push(`Topic taken from the ${source}.`);

  const suffix = brand ? `${options.separator}${brand}` : '';
  const budget = Math.max(20, options.maxTitle - suffix.length);
  if (core.length > budget) {
    const trimmed = truncateAtWord(core, budget);
    notes.push(`Topic trimmed to ${trimmed.length} characters so the brand still fits.`);
    core = trimmed;
  }

  let proposed =
    brand && !core.toLowerCase().endsWith(brand.toLowerCase()) ? `${core}${suffix}` : core;

  if (brand && proposed.toLowerCase().includes(brand.toLowerCase())) {
    notes.push(`Brand "${brand}" is present for differentiation.`);
  }

  if (proposed.length > options.maxTitle) {
    proposed = truncateAtWord(proposed, options.maxTitle);
    notes.push(`Cut to the ${options.maxTitle}-character display budget at a word boundary.`);
  }

  const status = statusFor(proposed.length, options.minTitle, options.maxTitle);
  if (status === 'too-short') {
    notes.push(
      `Only ${proposed.length} characters — add the service, product or location qualifier to reach ${options.minTitle}.`,
    );
  }
  if (current && proposed === current) {
    notes.push('No change needed: the current title already matches the template.');
  }
  if (!current) {
    notes.push('This page had no title tag at all.');
  }

  return {
    field: 'title',
    current,
    proposed,
    changed: proposed !== (current ?? ''),
    length: proposed.length,
    status,
    notes,
  };
}

export function buildDescription(page: PageMetaInput, options: RewriteOptions): FieldRewrite {
  const current = page.description ? collapseWhitespace(page.description) : null;
  const brand = collapseWhitespace(options.brand);
  const keyword = collapseWhitespace(options.primaryKeyword);
  const notes: string[] = [];

  let base = current ?? '';
  if (!base && page.h1) {
    base = collapseWhitespace(page.h1);
    notes.push('No meta description existed — built from the page H1, so review the wording before publishing.');
  }
  if (!base) {
    return {
      field: 'description',
      current,
      proposed: '',
      changed: false,
      length: 0,
      status: 'missing',
      notes: ['No description and no H1 in the input — write this description by hand before publishing.'],
    };
  }

  if (keyword && !base.toLowerCase().includes(keyword.toLowerCase())) {
    base = `${keyword} — ${base}`;
    notes.push(`Primary keyword "${keyword}" added at the start of the snippet.`);
  }

  if (base.length > options.maxDescription) {
    const before = base.length;
    const trimmed = truncateAtSentence(base, options.maxDescription);
    notes.push(`Trimmed from ${before} to ${trimmed.length} characters at a sentence or word boundary.`);
    base = trimmed;
  }

  if (base.length < options.minDescription) {
    const hasBrand = brand.length > 0 && base.toLowerCase().includes(brand.toLowerCase());
    const tail = hasBrand ? '.' : brand ? ` — ${brand}.` : '.';
    const candidate = `${base.replace(/[.\s]+$/u, '')}${tail}${options.callToAction}`.trim();
    if (candidate.length <= options.maxDescription) {
      base = candidate;
      notes.push(
        `Expanded with ${hasBrand || !brand ? 'a call to action' : 'the brand and a call to action'} to clear the ${options.minDescription}-character minimum.`,
      );
    } else {
      notes.push(
        `Still ${base.length} characters — add one concrete benefit so the snippet reaches ${options.minDescription}.`,
      );
    }
  }

  const status = statusFor(base.length, options.minDescription, options.maxDescription);
  if (current && base === current) {
    notes.push('No change needed: the current description is already inside the guidance range.');
  }

  return {
    field: 'description',
    current,
    proposed: base,
    changed: base !== (current ?? ''),
    length: base.length,
    status,
    notes,
  };
}

function fieldIssues(pageId: string, field: MetaField, rewrite: FieldRewrite): MetaIssue[] {
  const label = field === 'title' ? 'Title' : 'Meta description';
  const issues: MetaIssue[] = [];
  if (rewrite.status === 'missing') {
    issues.push({
      pageId,
      field,
      severity: 'high',
      message: `${label} is missing and could not be generated from the input.`,
    });
    return issues;
  }
  if (rewrite.status === 'too-long') {
    issues.push({
      pageId,
      field,
      severity: 'medium',
      message: `${label} is ${rewrite.length} characters and will be truncated in results.`,
    });
  }
  if (rewrite.status === 'too-short') {
    issues.push({
      pageId,
      field,
      severity: 'low',
      message: `${label} is only ${rewrite.length} characters, which under-uses the snippet.`,
    });
  }
  return issues;
}

export function rewritePage(page: PageMetaInput, options: RewriteOptions): PageRewrite {
  const title = buildTitle(page, options);
  const description = buildDescription(page, options);
  const issues: MetaIssue[] = [...fieldIssues(page.id, 'title', title), ...fieldIssues(page.id, 'description', description)];

  const keyword = collapseWhitespace(options.primaryKeyword).toLowerCase();
  if (keyword) {
    const inTitle = (title.proposed || title.current || '').toLowerCase().includes(keyword);
    if (!inTitle) {
      issues.push({
        pageId: page.id,
        field: 'title',
        severity: 'medium',
        message: `Primary keyword "${options.primaryKeyword}" does not appear in the title.`,
      });
    }
  }

  return { id: page.id, label: page.label, url: page.url, title, description, issues };
}

export function findDuplicates(pages: PageMetaInput[]): DuplicateGroup[] {
  const groups: DuplicateGroup[] = [];
  (['title', 'description'] as MetaField[]).forEach((field) => {
    const buckets = new Map<string, string[]>();
    pages.forEach((page) => {
      const raw = field === 'title' ? page.title : page.description;
      const value = raw ? collapseWhitespace(raw) : '';
      if (!value) return;
      const key = value.toLowerCase();
      buckets.set(key, [...(buckets.get(key) ?? []), page.id]);
    });
    buckets.forEach((pageIds, key) => {
      if (pageIds.length > 1) {
        const first = pages.find((page) => page.id === pageIds[0]);
        const sample = (field === 'title' ? first?.title : first?.description) ?? key;
        groups.push({ field, value: sample, pageIds });
      }
    });
  });
  return groups;
}

export function rewriteBatch(pages: PageMetaInput[], options: RewriteOptions): BatchRewriteResult {
  const rewrites = pages.map((page) => rewritePage(page, options));
  const duplicates = findDuplicates(pages);

  duplicates.forEach((group) => {
    group.pageIds.forEach((pageId) => {
      const target = rewrites.find((item) => item.id === pageId);
      if (!target) return;
      target.issues.push({
        pageId,
        field: group.field,
        severity: 'medium',
        message: `${group.field === 'title' ? 'Title' : 'Description'} is duplicated across ${group.pageIds.length} pages: "${group.value}".`,
      });
    });
  });

  return { rewrites, duplicates };
}

export function summarise(result: BatchRewriteResult): RewriteSummary {
  return {
    pages: result.rewrites.length,
    titlesChanged: result.rewrites.filter((item) => item.title.changed).length,
    descriptionsChanged: result.rewrites.filter((item) => item.description.changed).length,
    pagesWithIssues: result.rewrites.filter((item) => item.issues.length > 0).length,
    duplicateGroups: result.duplicates.length,
  };
}
