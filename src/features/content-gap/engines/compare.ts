import type {
  CompareOptions,
  ContentGapReport,
  GapTerm,
  PageProfile,
  StructureRow,
  TermCount,
  Verdict,
} from '../types';

/** Function words and site chrome that carry no topical signal. */
const STOPWORDS = new Set<string>([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'any', 'can', 'had', 'her', 'was', 'one', 'our', 'out',
  'day', 'get', 'has', 'him', 'his', 'how', 'its', 'may', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy',
  'did', 'she', 'use', 'that', 'with', 'have', 'this', 'will', 'your', 'from', 'they', 'know', 'want', 'been',
  'good', 'much', 'some', 'time', 'very', 'when', 'come', 'here', 'just', 'like', 'long', 'make', 'many', 'more',
  'only', 'over', 'such', 'take', 'than', 'them', 'well', 'were', 'what', 'into', 'also', 'about', 'after', 'again',
  'being', 'could', 'every', 'first', 'found', 'great', 'might', 'other', 'shall', 'should', 'still', 'their',
  'there', 'these', 'thing', 'think', 'those', 'three', 'under', 'where', 'which', 'while', 'would', 'because',
  'before', 'between', 'both', 'does', 'doing', 'during', 'each', 'few', 'further', 'however', 'itself', 'keep',
  'made', 'most', 'myself', 'never', 'often', 'once', 'own', 'same', 'since', 'through', 'too', 'until', 'upon',
  'using', 'want', 'without', 'yet', 'youre', 'yourself', 'click', 'read', 'more', 'learn', 'menu', 'home',
  'contact', 'privacy', 'policy', 'cookie', 'cookies', 'terms', 'rights', 'reserved', 'copyright', 'sign', 'login',
  'skip', 'content', 'page', 'site', 'website', 'email', 'send', 'submit', 'form', 'required', 'please', 'select',
]);

const MAX_TEXT_CHARS = 400_000;

function parseSchemaTypes(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw.trim());
    return collectTypes(parsed);
  } catch {
    return [];
  }
}

function collectTypes(value: unknown, depth = 0): string[] {
  if (depth > 5 || value === null || typeof value !== 'object') return [];
  if (Array.isArray(value)) return value.flatMap((item) => collectTypes(item, depth + 1));
  const record = value as Record<string, unknown>;
  const types: string[] = [];
  const declared = record['@type'];
  if (typeof declared === 'string') types.push(declared);
  if (Array.isArray(declared)) types.push(...declared.filter((item): item is string => typeof item === 'string'));
  if (record['@graph']) types.push(...collectTypes(record['@graph'], depth + 1));
  return Array.from(new Set(types));
}

function tokenize(text: string, maxTerms: number): TermCount[] {
  const counts = new Map<string, number>();
  const matches = text.toLowerCase().match(/[a-z][a-z0-9'-]*/g) ?? [];
  matches.forEach((token) => {
    if (token.length < 3 || STOPWORDS.has(token)) return;
    counts.set(token, (counts.get(token) ?? 0) + 1);
  });
  return Array.from(counts.entries())
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count || a.term.localeCompare(b.term))
    .slice(0, maxTerms);
}

function hostOfPage(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function profilePage(html: string, label: string, url?: string | null, maxTerms = 120): PageProfile {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const pageHost = hostOfPage(url ?? null);

  const clean = (value: string | null | undefined): string | null => {
    const text = (value ?? '').replace(/\s+/g, ' ').trim();
    return text.length > 0 ? text : null;
  };

  const title = clean(doc.querySelector('title')?.textContent);
  const metaDescription = clean(doc.querySelector('meta[name="description" i]')?.getAttribute('content'));

  const headings = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((heading) =>
    clean(heading.textContent) ?? '',
  ).filter(Boolean);

  const schemaTypes = Array.from(new Set(
    Array.from(doc.querySelectorAll('script[type="application/ld+json" i]')).flatMap((script) =>
      parseSchemaTypes(script.textContent ?? ''),
    ),
  ));

  const links = Array.from(doc.querySelectorAll('a[href]'));
  let externalLinks = 0;
  let internalLinks = 0;
  links.forEach((link) => {
    const href = (link.getAttribute('href') ?? '').trim();
    if (!href || /^(#|mailto:|tel:|javascript:)/i.test(href)) return;
    if (/^https?:\/\//i.test(href)) {
      const host = hostOfPage(href);
      if (pageHost && host === pageHost) internalLinks += 1;
      else externalLinks += 1;
      return;
    }
    internalLinks += 1;
  });

  const images = Array.from(doc.querySelectorAll('img'));
  const imagesMissingAlt = images.filter((image) => {
    const alt = image.getAttribute('alt');
    return alt === null || alt.trim().length === 0;
  }).length;

  Array.from(doc.querySelectorAll('script, style, noscript, template, svg')).forEach((node) => node.remove());
  const text = (doc.body?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT_CHARS);

  return {
    label,
    url: url ?? null,
    title,
    metaDescription,
    wordCount: text ? text.split(' ').filter(Boolean).length : 0,
    headingCount: headings.length,
    questionHeadings: headings.filter((heading) => heading.trim().endsWith('?')).slice(0, 10),
    schemaTypes,
    internalLinks,
    externalLinks,
    images: images.length,
    imagesMissingAlt,
    terms: tokenize(text, maxTerms),
    topTermCount: 0,
  };
}

function metricVerdict(yours: number, competitorAverage: number, higherIsBetter = true): Verdict {
  if (competitorAverage === 0 && yours === 0) return 'even';
  const ratio = competitorAverage === 0 ? Infinity : yours / competitorAverage;
  if (ratio >= 1.15) return higherIsBetter ? 'ahead' : 'behind';
  if (ratio <= 0.85) return higherIsBetter ? 'behind' : 'ahead';
  return 'even';
}

function numericRow(
  metric: string,
  yours: number,
  competitorAverage: number,
  note: string,
  higherIsBetter = true,
): StructureRow {
  return {
    metric,
    yours: String(yours),
    competitors: competitorAverage > 0 ? (Math.round(competitorAverage * 10) / 10).toString() : '0',
    verdict: metricVerdict(yours, competitorAverage, higherIsBetter),
    note,
  };
}

export function compareContent(
  yoursHtml: string,
  competitorHtmls: { label: string; html: string; url?: string | null }[],
  options: CompareOptions = {},
): ContentGapReport {
  const minCompetitorCount = options.minCompetitorCount ?? 2;
  const maxGapTerms = options.maxGapTerms ?? 40;
  const maxTerms = options.maxTerms ?? 120;

  const yours = profilePage(yoursHtml, 'Your page', null, maxTerms);
  const competitors = competitorHtmls.map((page, index) =>
    profilePage(page.html, page.label || `Competitor ${index + 1}`, page.url ?? null, maxTerms),
  );

  const yourMap = new Map(yours.terms.map((entry) => [entry.term, entry.count]));
  const competitorMap = new Map<string, { total: number; pageCount: number; perPage: { label: string; count: number }[] }>();

  competitors.forEach((page) => {
    page.terms.forEach((entry) => {
      const current = competitorMap.get(entry.term) ?? { total: 0, pageCount: 0, perPage: [] };
      current.total += entry.count;
      current.pageCount += 1;
      current.perPage.push({ label: page.label, count: entry.count });
      competitorMap.set(entry.term, current);
    });
  });

  const gapTerms: GapTerm[] = [];
  const sharedTerms: TermCount[] = [];
  let absent = 0;

  competitorMap.forEach((value, term) => {
    const yourCount = yourMap.get(term) ?? 0;
    if (yourCount === 0) {
      absent += 1;
      if (value.total >= minCompetitorCount) {
        gapTerms.push({
          term,
          yours: 0,
          competitorTotal: value.total,
          pageCount: value.pageCount,
          perPage: value.perPage.sort((a, b) => b.count - a.count),
        });
      }
      return;
    }
    sharedTerms.push({ term, count: yourCount });
  });

  gapTerms.sort((a, b) => b.pageCount - a.pageCount || b.competitorTotal - a.competitorTotal || a.term.localeCompare(b.term));
  sharedTerms.sort((a, b) => b.count - a.count || a.term.localeCompare(b.term));

  const unionTerms = competitorMap.size;
  const coveragePct = unionTerms > 0 ? Math.round(((unionTerms - absent) / unionTerms) * 100) : 0;

  const average = (values: number[]): number =>
    values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

  const rows: StructureRow[] = [
    numericRow('Body word count', yours.wordCount, average(competitors.map((page) => page.wordCount)), 'Visible text words, navigation included.'),
    numericRow('Heading count', yours.headingCount, average(competitors.map((page) => page.headingCount)), 'H1–H6 elements.'),
    numericRow(
      'Question-style headings',
      yours.questionHeadings.length,
      average(competitors.map((page) => page.questionHeadings.length)),
      'Headings ending in "?" — a proxy for FAQ-style coverage.',
    ),
    numericRow('Schema types', yours.schemaTypes.length, average(competitors.map((page) => page.schemaTypes.length)), 'Distinct @type values found in JSON-LD.'),
    numericRow('Internal links', yours.internalLinks, average(competitors.map((page) => page.internalLinks)), 'Links to the same host.'),
    numericRow('External links', yours.externalLinks, average(competitors.map((page) => page.externalLinks)), 'Links leaving the host — often citations.'),
    numericRow('Images', yours.images, average(competitors.map((page) => page.images)), 'Total <img> elements.'),
    numericRow(
      'Images missing alt',
      yours.imagesMissingAlt,
      average(competitors.map((page) => page.imagesMissingAlt)),
      'Lower is better.',
      false,
    ),
  ];

  const schemaGap = Array.from(
    new Set(competitors.flatMap((page) => page.schemaTypes).filter((type) => !yours.schemaTypes.includes(type))),
  );
  if (schemaGap.length > 0) {
    rows.push({
      metric: 'Schema types competitors use',
      yours: yours.schemaTypes.length === 0 ? 'none' : yours.schemaTypes.join(', '),
      competitors: schemaGap.join(', '),
      verdict: 'behind',
      note: 'Types present on competitor pages but absent from yours.',
    });
  }

  const limitations = [
    'Terms come from visible text only. There is no search-volume, difficulty, CPC or ranking data — those need paid keyword APIs.',
    'Nothing is crawled. Every page in this comparison is HTML you supplied.',
    'Term counts include navigation and boilerplate; treat repeated site chrome as noise when reading the gap list.',
    'A competitor covering a topic does not mean you should rank for it. Validate demand before writing.',
  ];

  return {
    yours: { ...yours, topTermCount: yours.terms.length },
    competitors,
    gapTerms: gapTerms.slice(0, maxGapTerms),
    sharedTerms: sharedTerms.slice(0, 20),
    coveragePct,
    uniqueCompetitorTerms: absent,
    rows,
    limitations,
  };
}
