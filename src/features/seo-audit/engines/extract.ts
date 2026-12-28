import type {
  ExtractedPage,
  HeadingItem,
  ImageItem,
  LinkItem,
  StructuredDataItem,
} from '../types';

const PLACEHOLDER_PATTERNS = [/^#+$/, /^javascript:void\(0\);?$/i, /^javascript:;?$/i, /^about:blank$/i];

function safeUrl(href: string, base?: string | null): string {
  try {
    return new URL(href, base ?? undefined).toString();
  } catch {
    return href;
  }
}

function parseLdJson(raw: string): StructuredDataItem {
  const text = raw.trim();
  if (!text) {
    return { raw, parsed: false, error: 'Empty JSON-LD block', types: [] };
  }
  try {
    const parsed: unknown = JSON.parse(text);
    return { raw, parsed: true, types: collectSchemaTypes(parsed), };
  } catch (error) {
    return {
      raw,
      parsed: false,
      error: error instanceof Error ? error.message : 'Invalid JSON',
      types: [],
    };
  }
}

function collectSchemaTypes(value: unknown, depth = 0): string[] {
  if (depth > 5 || value === null || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item) => collectSchemaTypes(item, depth + 1));
  }
  const record = value as Record<string, unknown>;
  const types: string[] = [];
  const rawType = record['@type'];
  if (typeof rawType === 'string') types.push(rawType);
  if (Array.isArray(rawType)) {
    types.push(...rawType.filter((item): item is string => typeof item === 'string'));
  }
  const graph = record['@graph'];
  if (graph) types.push(...collectSchemaTypes(graph, depth + 1));
  return Array.from(new Set(types));
}

/**
 * Parses an HTML string into a detached document. DOMParser never executes
 * scripts and never loads sub-resources, which satisfies brief §13 ("parse only,
 * never execute uploaded HTML").
 */
export function extractPage(html: string, pageUrl?: string | null, xRobotsTag?: string): ExtractedPage {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const base = pageUrl ? safeUrl(pageUrl) : null;

  const titleText = doc.querySelector('title')?.textContent?.trim() ?? null;
  const title = titleText && titleText.length > 0 ? titleText : null;

  const metaContent = (selector: string): string | null => {
    const element = doc.querySelector(selector);
    const content = element?.getAttribute('content')?.trim();
    return content && content.length > 0 ? content : null;
  };

  const metaRobots = Array.from(doc.querySelectorAll('meta[name="robots" i], meta[name="googlebot" i]'))
    .map((element) => element.getAttribute('content')?.trim().toLowerCase() ?? '')
    .filter(Boolean);

  const canonicalTags = Array.from(doc.querySelectorAll('link[rel="canonical" i]'));
  const canonicalRaw = canonicalTags[0]?.getAttribute('href')?.trim() ?? null;
  const canonicalCount = canonicalTags.filter((tag) => (tag.getAttribute('href') ?? '').trim().length > 0)
    .length;

  const headings: HeadingItem[] = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6')).map(
    (element, index) => ({
      level: Number(element.tagName.substring(1)),
      text: (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
      position: index + 1,
    }),
  );

  const images: ImageItem[] = Array.from(doc.querySelectorAll('img')).map((element) => {
    const src = element.getAttribute('src') ?? '';
    const altAttribute = element.getAttribute('alt');
    return {
      src,
      resolvedSrc: src ? safeUrl(src, base) : '',
      alt: altAttribute,
      hasAltAttribute: altAttribute !== null,
      width: element.getAttribute('width'),
      height: element.getAttribute('height'),
      loading: element.getAttribute('loading'),
    };
  });

  const links: LinkItem[] = Array.from(doc.querySelectorAll('a')).map((element) => {
    const href = (element.getAttribute('href') ?? '').trim();
    const resolved = href ? safeUrl(href, base) : '';
    const isPlaceholder = PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(href));
    const external = /^https?:\/\//i.test(resolved)
      ? base
        ? !resolved.startsWith(new URL(base).origin)
        : true
      : false;
    return {
      href,
      resolvedHref: resolved,
      text: (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
      rel: (element.getAttribute('rel') ?? '').toLowerCase(),
      target: (element.getAttribute('target') ?? '').toLowerCase(),
      isExternal: external,
      isPlaceholder,
    };
  });

  const structuredData: StructuredDataItem[] = Array.from(
    doc.querySelectorAll('script[type="application/ld+json" i]'),
  ).map((element) => parseLdJson(element.textContent ?? ''));

  const openGraph: Record<string, string> = {};
  doc.querySelectorAll('meta[property^="og:" i]').forEach((element) => {
    const property = element.getAttribute('property')?.trim().toLowerCase();
    const content = element.getAttribute('content')?.trim();
    if (property && content) openGraph[property] = content;
  });

  const twitter: Record<string, string> = {};
  doc.querySelectorAll('meta[name^="twitter:" i]').forEach((element) => {
    const name = element.getAttribute('name')?.trim().toLowerCase();
    const content = element.getAttribute('content')?.trim();
    if (name && content) twitter[name] = content;
  });

  const faviconElement = doc.querySelector(
    'link[rel="icon" i], link[rel="shortcut icon" i], link[rel="apple-touch-icon" i]',
  );
  const faviconHref = faviconElement?.getAttribute('href')?.trim();

  const bodyText = doc.body?.textContent ?? '';
  const wordCount = bodyText.split(/\s+/).filter((token) => token.length > 0).length;

  return {
    title,
    titleLength: title?.length ?? 0,
    metaDescription: metaContent('meta[name="description" i]'),
    metaDescriptionLength: metaContent('meta[name="description" i]')?.length ?? 0,
    metaRobots,
    canonical: canonicalRaw,
    canonicalCount,
    lang: doc.documentElement.getAttribute('lang')?.trim() || null,
    charset:
      doc.querySelector('meta[charset]')?.getAttribute('charset')?.trim() ??
      (doc
        .querySelector('meta[http-equiv="Content-Type" i]')
        ?.getAttribute('content')
        ?.match(/charset=([^\s;]+)/i)?.[1] ??
        null),
    viewport: metaContent('meta[name="viewport" i]'),
    favicon: faviconHref ? safeUrl(faviconHref, base) : null,
    headings,
    images,
    links,
    structuredData,
    openGraph,
    twitter,
    semanticCounts: {
      header: doc.querySelectorAll('header').length,
      nav: doc.querySelectorAll('nav').length,
      main: doc.querySelectorAll('main').length,
      footer: doc.querySelectorAll('footer').length,
      article: doc.querySelectorAll('article').length,
      section: doc.querySelectorAll('section').length,
    },
    wordCount,
    htmlBytes: typeof TextEncoder === 'undefined' ? html.length : new TextEncoder().encode(html).length,
    servedOverHttps: pageUrl ? /^https:\/\//i.test(pageUrl) : false,
    xRobotsTag,
  };
}
