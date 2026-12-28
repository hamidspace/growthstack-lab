/**
 * JSON-LD construction and validation.
 *
 * The output is deliberately boring: a plain object per schema.org type, nested
 * exactly where the specification expects it, with every validation message
 * naming the field it refers to. Nothing is auto-filled from the user's brand
 * string — an unanswered required field is reported, not guessed.
 */

import type { FieldSpec, FormValues, SchemaBuildResult, SchemaIssue, SchemaKind } from '../types';
import { getKindSpec } from './field-specs';

const LIST_TARGET: Partial<Record<FieldSpec['key'], string>> = {
  faq: 'mainEntity',
  crumbs: 'itemListElement',
};

/** `image`, `logo` etc. must be absolute so crawlers can resolve them. */
export function isAbsoluteHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function parsePairs(value: string): { name: string; second: string }[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => {
      const [name, ...rest] = line.split('|');
      return { name: (name ?? '').trim(), second: rest.join('|').trim() };
    });
}

export function parseList(value: string): string[] {
  return value
    .split(/\r?\n|,(?=\s*\S)/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function convertScalar(field: FieldSpec, raw: string, issues: SchemaIssue[]): unknown {
  switch (field.type) {
    case 'number': {
      const parsed = Number(raw.replace(/,/g, ''));
      if (!Number.isFinite(parsed)) {
        issues.push({ key: field.key, message: `${field.label} must be a number (digits only).`, severity: 'error' });
        return undefined;
      }
      return parsed;
    }
    case 'currency': {
      const code = raw.toUpperCase();
      if (!/^[A-Z]{3}$/.test(code)) {
        issues.push({ key: field.key, message: `${field.label} must be a 3-letter ISO code, e.g. USD.`, severity: 'error' });
        return undefined;
      }
      return code;
    }
    case 'date': {
      if (!/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)?)?$/.test(raw) || Number.isNaN(Date.parse(raw))) {
        issues.push({
          key: field.key,
          message: `${field.label} must be ISO formatted, e.g. 2026-11-17.`,
          severity: 'error',
        });
        return undefined;
      }
      return raw;
    }
    case 'url':
    case 'image': {
      if (!isAbsoluteHttpUrl(raw)) {
        issues.push({
          key: field.key,
          message: `${field.label} must be an absolute http(s) URL.`,
          severity: 'error',
        });
        return undefined;
      }
      return raw;
    }
    case 'urlList': {
      const list = parseList(raw);
      const bad = list.filter((item) => !isAbsoluteHttpUrl(item));
      if (bad.length > 0) {
        issues.push({
          key: field.key,
          message: `${field.label}: ${bad.length} entr${bad.length === 1 ? 'y is' : 'ies are'} not absolute URLs.`,
          severity: 'error',
        });
        return undefined;
      }
      return list;
    }
    case 'textList':
      return parseList(raw);
    default:
      return raw;
  }
}

function faqEntities(raw: string, issues: SchemaIssue[]): Record<string, unknown>[] {
  const pairs = parsePairs(raw);
  if (pairs.length < 2) {
    issues.push({
      key: 'faq',
      message: 'FAQPage needs at least two question and answer pairs.',
      severity: 'error',
    });
  }
  const entities: Record<string, unknown>[] = [];
  pairs.forEach((pair, index) => {
    const position = index + 1;
    if (!pair.name) {
      issues.push({ key: 'faq', message: `Pair ${position} is missing a question.`, severity: 'error' });
      return;
    }
    if (!pair.second) {
      issues.push({ key: 'faq', message: `Pair ${position} ("${pair.name}") is missing an answer.`, severity: 'error' });
      return;
    }
    if (!pair.name.endsWith('?')) {
      issues.push({
        key: 'faq',
        message: `Pair ${position} ("${pair.name}") does not end with a question mark.`,
        severity: 'warning',
      });
    }
    entities.push({
      '@type': 'Question',
      name: pair.name,
      acceptedAnswer: { '@type': 'Answer', text: pair.second },
    });
  });
  return entities;
}

function crumbEntities(raw: string, issues: SchemaIssue[]): Record<string, unknown>[] {
  const pairs = parsePairs(raw);
  if (pairs.length < 2) {
    issues.push({
      key: 'crumbs',
      message: 'A breadcrumb trail needs at least two items (a single item is not a trail).',
      severity: 'error',
    });
  }
  const items: Record<string, unknown>[] = [];
  pairs.forEach((pair, index) => {
    const position = index + 1;
    if (!pair.name || !pair.second) {
      issues.push({ key: 'crumbs', message: `Item ${position} must be "Name | URL".`, severity: 'error' });
      return;
    }
    if (!isAbsoluteHttpUrl(pair.second)) {
      issues.push({ key: 'crumbs', message: `Item ${position} URL must be absolute.`, severity: 'error' });
      return;
    }
    items.push({ '@type': 'ListItem', position, name: pair.name, item: pair.second });
  });
  return items;
}

/** Recognises dotted-free field keys that belong inside a nested schema object. */
const GROUP_TYPES: Record<string, string> = {
  address: 'PostalAddress',
  offers: 'Offer',
  aggregateRating: 'AggregateRating',
  author: 'Person',
  publisher: 'Organization',
  brand: 'Brand',
};

/**
 * Form keys are descriptive (`publisherName`), but schema.org properties are not: a Brand,
 * a Person and an Organization all name themselves with `name`, and an Organization logo is
 * `logo`. Mapped by `group/key` so a top-level field of the same name is never renamed.
 */
const GROUP_PROPERTY_NAMES: Record<string, string> = {
  'brand/brand': 'name',
  'author/author': 'name',
  'publisher/publisherName': 'name',
  'publisher/publisherLogo': 'logo',
};

function assign(data: Record<string, unknown>, field: FieldSpec, value: unknown): void {
  const listTarget = LIST_TARGET[field.key];
  if (listTarget) {
    data[listTarget] = value;
    return;
  }
  if (!field.group) {
    data[field.key] = value;
    return;
  }
  const current = (data[field.group] as Record<string, unknown> | undefined) ?? {
    '@type': GROUP_TYPES[field.group],
  };
  const property = GROUP_PROPERTY_NAMES[`${field.group}/${field.key}`] ?? field.key;
  current[property] = value;
  data[field.group] = current;
}

function structuralChecks(kind: SchemaKind, data: Record<string, unknown>, issues: SchemaIssue[]): void {
  if (kind === 'Product') {
    const offers = data.offers as Record<string, unknown> | undefined;
    const rating = data.aggregateRating as Record<string, unknown> | undefined;
    if (!offers && !rating) {
      issues.push({
        key: 'offers',
        message: 'A Product without offers, review or aggregateRating cannot be enriched — add a price or a rating.',
        severity: 'warning',
      });
    }
    if (offers && (offers.price === undefined || offers.priceCurrency === undefined)) {
      issues.push({
        key: 'priceCurrency',
        message: 'An Offer needs both price and priceCurrency to be usable.',
        severity: 'error',
      });
    }
    if (rating && (rating.ratingValue === undefined || rating.reviewCount === undefined)) {
      issues.push({
        key: 'reviewCount',
        message: 'AggregateRating needs both ratingValue and reviewCount.',
        severity: 'error',
      });
    }
    if (!data.brand) {
      issues.push({ key: 'brand', message: 'Brand is recommended so the product can be matched to an entity.', severity: 'warning' });
    }
  }

  if (kind === 'Article' && !data.dateModified) {
    issues.push({
      key: 'dateModified',
      message: 'dateModified is omitted — Google recommends it for article freshness signals.',
      severity: 'warning',
    });
  }

  if (kind === 'LocalBusiness' && !data.openingHours) {
    issues.push({
      key: 'openingHours',
      message: 'Opening hours are omitted; users and Google both use them for local results.',
      severity: 'warning',
    });
  }

  if (kind === 'Organization' && !data.sameAs) {
    issues.push({
      key: 'sameAs',
      message: 'sameAs is omitted — profile URLs are what tie the organisation to one entity.',
      severity: 'warning',
    });
  }
}

export function emptyValues(kind: SchemaKind): FormValues {
  const spec = getKindSpec(kind);
  return spec.fields.reduce<FormValues>((accumulator, field) => {
    accumulator[field.key] = '';
    return accumulator;
  }, {});
}

export function buildSchema(kind: SchemaKind, values: FormValues): SchemaBuildResult {
  const spec = getKindSpec(kind);
  const issues: SchemaIssue[] = [];
  const data: Record<string, unknown> = { '@context': 'https://schema.org', '@type': kind };

  spec.fields.forEach((field) => {
    const raw = (values[field.key] ?? '').trim();
    if (!raw) {
      if (field.required) {
        issues.push({ key: field.key, message: `${field.label} is required for ${kind}.`, severity: 'error' });
      }
      return;
    }

    if (field.type === 'faqList') {
      const entities = faqEntities(raw, issues);
      if (entities.length > 0) assign(data, field, entities);
      return;
    }

    if (field.type === 'crumbList') {
      const items = crumbEntities(raw, issues);
      if (items.length > 0) assign(data, field, items);
      return;
    }

    const converted = convertScalar(field, raw, issues);
    if (converted === undefined) return;
    assign(data, field, converted);
  });

  structuralChecks(kind, data, issues);

  const errors = issues.filter((issue) => issue.severity === 'error').length;
  const warnings = issues.filter((issue) => issue.severity === 'warning').length;
  const json = JSON.stringify(data, null, 2);
  const jsonLdSnippet = `<script type="application/ld+json">\n${json}\n</script>`;

  return { kind, data, json, jsonLdSnippet, issues, errors, warnings };
}
