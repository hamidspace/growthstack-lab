/**
 * SEO Audit Pro — domain types.
 *
 * The rule contract here is the one fixed by brief §6: every rule returns a
 * stable id, category, status, severity, evidence, explanation, recommendation
 * and scoring metadata. Nothing in this folder may import React.
 */

export type AuditSource = 'url' | 'paste' | 'upload';

export type RuleStatus = 'pass' | 'warning' | 'fail' | 'not-tested';

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'informational';

export type Effort = 'quick' | 'moderate' | 'significant';

export type CategoryId =
  | 'metadata'
  | 'headings'
  | 'technical'
  | 'indexability'
  | 'images'
  | 'links'
  | 'structuredData'
  | 'social';

export interface RuleResult {
  /** Stable identifier, e.g. `metadata.title.present`. Never rename casually. */
  ruleId: string;
  category: CategoryId;
  title: string;
  status: RuleStatus;
  severity: Severity;
  /** Relative weight inside the category (0–100 scale, normalised per run). */
  weight: number;
  /** Points awarded: weight for pass, weight/2 for warning, 0 for fail, null for not-tested. */
  points: number | null;
  evidence: string[];
  explanation: string;
  recommendation: string;
  effort: Effort;
  /** Why a check could not run, when status === 'not-tested'. */
  notTestedReason?: string;
}

export interface CategoryDefinition {
  id: CategoryId;
  label: string;
  /** Percentage weight of the category in the overall score (sums to 100). */
  weightPct: number;
}

export interface CategoryScore extends CategoryDefinition {
  /** null when no rule in the category could be tested. */
  score: number | null;
  testedWeight: number;
  totalWeight: number;
  counts: StatusCounts;
}

export interface StatusCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
  passed: number;
  notTested: number;
  warnings: number;
  failed: number;
}

export type Band = 'Excellent' | 'Good' | 'Needs Improvement' | 'Poor' | 'Critical' | 'Not scored';

export interface HeadingItem {
  level: number;
  text: string;
  /** 1-based order in document flow. */
  position: number;
}

export interface ImageItem {
  src: string;
  resolvedSrc: string;
  alt: string | null;
  hasAltAttribute: boolean;
  width: string | null;
  height: string | null;
  loading: string | null;
}

export interface LinkItem {
  href: string;
  resolvedHref: string;
  text: string;
  rel: string;
  target: string;
  isExternal: boolean;
  isPlaceholder: boolean;
}

export interface StructuredDataItem {
  raw: string;
  parsed: boolean;
  error?: string;
  types: string[];
}

export interface ExtractedPage {
  title: string | null;
  titleLength: number;
  metaDescription: string | null;
  metaDescriptionLength: number;
  metaRobots: string[];
  canonical: string | null;
  canonicalCount: number;
  lang: string | null;
  charset: string | null;
  viewport: string | null;
  favicon: string | null;
  headings: HeadingItem[];
  images: ImageItem[];
  links: LinkItem[];
  structuredData: StructuredDataItem[];
  openGraph: Record<string, string>;
  twitter: Record<string, string>;
  semanticCounts: { header: number; nav: number; main: number; footer: number; article: number; section: number };
  wordCount: number;
  htmlBytes: number;
  /** True only when the audit actually retrieved the page over https. */
  servedOverHttps: boolean;
  /** Present when the source explicitly provided X-Robots-Tag (rare); otherwise undefined. */
  xRobotsTag?: string;
}

export interface AuditRequest {
  source: AuditSource;
  /** Exact URL of the audited page, when known. Required for relative resolution. */
  pageUrl?: string;
  /** Raw HTML. Ignored for source === 'url' (fetched instead). */
  html?: string;
  /** Uploaded file name, for display only. */
  fileName?: string;
  /** Allows callers to inject a fetch implementation (used by tests). */
  fetcher?: typeof fetch;
}

export interface AuditResult {
  auditId: string;
  source: AuditSource;
  sourceLabel: string;
  auditedAt: string;
  pageUrl: string | null;
  pageHost: string | null;
  fileName?: string;
  methodologyVersion: string;
  score: number | null;
  band: Band;
  coveragePct: number;
  categories: CategoryScore[];
  rules: RuleResult[];
  counts: StatusCounts;
  extracted: ExtractedPage;
  limitations: string[];
  /** Set when the audit completed only partially (e.g. fetched page but some checks skipped). */
  partial: boolean;
  notes: string[];
}
