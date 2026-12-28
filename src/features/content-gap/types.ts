/**
 * Tool 05 — Content Gap & Competitor Compare.
 *
 * Replaces paid keyword-gap tools with what can honestly be derived from pages
 * themselves: visible-text term counts, heading structure, metadata, schema
 * types and link counts. There is no search-volume, difficulty or ranking data
 * here, and the report says so.
 */

export interface TermCount {
  term: string;
  count: number;
}

export interface PageProfile {
  label: string;
  url: string | null;
  title: string | null;
  metaDescription: string | null;
  wordCount: number;
  headingCount: number;
  questionHeadings: string[];
  schemaTypes: string[];
  internalLinks: number;
  externalLinks: number;
  images: number;
  imagesMissingAlt: number;
  terms: TermCount[];
  topTermCount: number;
}

export interface GapTerm {
  term: string;
  /** Occurrences on your page (0 for a genuine gap). */
  yours: number;
  /** Summed occurrences across the competitor pages. */
  competitorTotal: number;
  /** How many competitor pages use the term. */
  pageCount: number;
  perPage: { label: string; count: number }[];
}

export type Verdict = 'behind' | 'even' | 'ahead' | 'info';

export interface StructureRow {
  metric: string;
  yours: string;
  competitors: string;
  verdict: Verdict;
  note: string;
}

export interface ContentGapReport {
  yours: PageProfile;
  competitors: PageProfile[];
  gapTerms: GapTerm[];
  sharedTerms: TermCount[];
  /** Share of the competitor vocabulary (by distinct term) present on your page. */
  coveragePct: number;
  uniqueCompetitorTerms: number;
  rows: StructureRow[];
  limitations: string[];
}

export interface CompareOptions {
  /** Competitor occurrences needed before a term counts as a gap. Default 2. */
  minCompetitorCount?: number;
  /** Maximum gap terms returned. Default 40. */
  maxGapTerms?: number;
  /** Terms kept per page profile. Default 120. */
  maxTerms?: number;
}
