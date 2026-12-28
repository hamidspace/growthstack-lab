import { fetchPageHtml } from '../services/fetch-page';
import { runHeadingRules } from '../rules/headings.rules';
import { runImageRules } from '../rules/images.rules';
import { runIndexabilityRules } from '../rules/indexability.rules';
import { runLinkRules } from '../rules/links.rules';
import { runMetadataRules } from '../rules/metadata.rules';
import { runSocialRules } from '../rules/social.rules';
import { runStructuredDataRules } from '../rules/structured-data.rules';
import { runTechnicalRules } from '../rules/technical.rules';
import type { AuditRequest, AuditResult, ExtractedPage, RuleResult } from '../types';
import { METHODOLOGY_VERSION } from './config';
import { extractPage } from './extract';
import {
  bandForScore,
  computeCategoryScores,
  computeCounts,
  computeCoverage,
  computeOverallScore,
} from './score';

export type AuditErrorKind = 'fetch' | 'input' | 'unexpected';

export class AuditError extends Error {
  readonly kind: AuditErrorKind;
  readonly detail?: string;

  constructor(kind: AuditErrorKind, message: string, detail?: string) {
    super(message);
    this.name = 'AuditError';
    this.kind = kind;
    this.detail = detail;
  }
}

/** Run every rule domain against an extracted page. Pure: no network, no DOM writes. */
export function runAllRules(extracted: ExtractedPage, pageUrl: string | null, source: AuditRequest['source']): RuleResult[] {
  const context = { page: extracted, pageUrl, source };
  return [
    ...runMetadataRules(context),
    ...runHeadingRules(context),
    ...runIndexabilityRules(context),
    ...runImageRules(context),
    ...runLinkRules(context),
    ...runTechnicalRules(context),
    ...runStructuredDataRules(context),
    ...runSocialRules(context),
  ];
}

/**
 * Standing limitations. These are printed in the dashboard and in the PDF, and
 * they are the reason the product cannot be accused of over-claiming (brief §13).
 */
export const STANDING_LIMITATIONS: string[] = [
  'Single page only: this audit reads one HTML document. It is not a site crawl and does not discover other URLs.',
  'No ranking, traffic, backlink or index-coverage data is retrieved or implied by the score.',
  'Link destinations are extracted from the markup, not requested — this audit never reports a link as broken.',
  'robots.txt, XML sitemaps, hreflang, redirect chains and server configuration are not fetched or evaluated.',
  'Rich Results eligibility, Core Web Vitals and page-speed scores are not measured; structured data is only parsed.',
  'Scores describe on-page markup quality against the published methodology. A high score is not a ranking guarantee.',
];

function sourceLimitations(source: AuditRequest['source']): string[] {
  if (source === 'paste') {
    return [
      'Source = pasted HTML. HTTPS delivery, X-Robots-Tag headers and robots.txt are reported as not tested.',
      'Relative URLs are resolved against the URL you supplied, if any; without it, internal/external link classification is limited.',
    ];
  }
  if (source === 'upload') {
    return [
      'Source = uploaded HTML file. The audit works on the file contents, so response headers and the served protocol are unknown.',
      'Uploaded HTML is parsed, never executed: no scripts are run and no sub-resources are loaded.',
    ];
  }
  return [
    'Source = live URL fetched by this browser tab. Only the HTML response is read; requests the page makes on load are not executed.',
  ];
}

function createAuditId(): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `aud-${Date.now().toString(36)}-${random}`;
}

export interface PreparedHtml {
  html: string;
  pageUrl: string | null;
  notes: string[];
}

/** Resolve an AuditRequest into HTML plus the URL it should be measured against. */
export async function prepareHtml(request: AuditRequest): Promise<PreparedHtml> {
  if (request.source === 'url') {
    if (!request.pageUrl) {
      throw new AuditError('input', 'No URL supplied for a URL audit.');
    }
    const outcome = await fetchPageHtml(request.pageUrl, request.fetcher);
    if (!outcome.ok) {
      throw new AuditError('fetch', outcome.failure.message, outcome.failure.detail);
    }
    return { html: outcome.html, pageUrl: outcome.finalUrl, notes: outcome.notes };
  }

  if (!request.html || request.html.trim().length === 0) {
    throw new AuditError('input', 'No HTML supplied for this audit.');
  }

  return {
    html: request.html,
    pageUrl: request.pageUrl ?? null,
    notes:
      request.source === 'upload'
        ? [`Audited the uploaded file${request.fileName ? ` "${request.fileName}"` : ''} without executing it.`]
        : ['Audited the HTML exactly as pasted; nothing was fetched from the network.'],
  };
}

export async function runAudit(request: AuditRequest): Promise<AuditResult> {
  const { html, pageUrl, notes } = await prepareHtml(request);
  const extracted = extractPage(html, pageUrl);
  const rules = runAllRules(extracted, pageUrl, request.source);

  const categories = computeCategoryScores(rules);
  const score = computeOverallScore(categories);
  const coveragePct = computeCoverage(rules);
  const counts = computeCounts(rules);

  let host: string | null = null;
  if (pageUrl) {
    try {
      host = new URL(pageUrl).hostname;
    } catch {
      host = null;
    }
  }

  const sourceLabel =
    request.source === 'url'
      ? pageUrl ?? 'URL'
      : request.source === 'upload'
        ? request.fileName ?? 'Uploaded HTML file'
        : 'Pasted HTML';

  const notTested = rules.filter((rule) => rule.status === 'not-tested');
  const partial = notTested.length > 0;

  return {
    auditId: createAuditId(),
    source: request.source,
    sourceLabel,
    auditedAt: new Date().toISOString(),
    pageUrl,
    pageHost: host,
    fileName: request.fileName,
    methodologyVersion: METHODOLOGY_VERSION,
    score,
    band: bandForScore(score),
    coveragePct,
    categories,
    rules,
    counts,
    extracted,
    limitations: [...STANDING_LIMITATIONS, ...sourceLimitations(request.source)],
    partial,
    notes,
  };
}
