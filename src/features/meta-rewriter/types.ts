/**
 * Bulk Meta Rewriter — domain types.
 *
 * The tool reuses the audit engine's extraction layer (`extractPage`) so a page
 * is measured exactly the same way whether it is audited or rewritten.
 */

export interface PageMetaInput {
  /** Stable id inside one batch. */
  id: string;
  /** File name or "Page N" — what the user sees in the results table. */
  label: string;
  /** Canonical URL when the source HTML declared one. */
  url: string | null;
  title: string | null;
  titleLength: number;
  description: string | null;
  descriptionLength: number;
  /** First H1 on the page, used as a fallback topic source. */
  h1: string | null;
  wordCount: number;
  htmlBytes: number;
}

export type MetaField = 'title' | 'description';

export type FieldStatus = 'ok' | 'too-long' | 'too-short' | 'missing';

export interface FieldRewrite {
  field: MetaField;
  current: string | null;
  proposed: string;
  changed: boolean;
  length: number;
  status: FieldStatus;
  notes: string[];
}

export interface MetaIssue {
  pageId: string;
  field: MetaField | 'page';
  severity: 'high' | 'medium' | 'low';
  message: string;
}

export interface PageRewrite {
  id: string;
  label: string;
  url: string | null;
  title: FieldRewrite;
  description: FieldRewrite;
  issues: MetaIssue[];
}

export interface RewriteOptions {
  brand: string;
  /** Separator placed between the topic and the brand. */
  separator: string;
  primaryKeyword: string;
  maxTitle: number;
  minTitle: number;
  maxDescription: number;
  minDescription: number;
  callToAction: string;
  /** Remove an existing brand suffix before rebuilding the title. */
  stripBrandSuffix: boolean;
}

export interface DuplicateGroup {
  field: MetaField;
  value: string;
  pageIds: string[];
}

export interface BatchRewriteResult {
  rewrites: PageRewrite[];
  duplicates: DuplicateGroup[];
}

export interface RewriteSummary {
  pages: number;
  titlesChanged: number;
  descriptionsChanged: number;
  pagesWithIssues: number;
  duplicateGroups: number;
}
