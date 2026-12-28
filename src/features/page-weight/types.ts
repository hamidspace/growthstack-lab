/**
 * Tool 04 — Delivery & Page Weight Check.
 *
 * Scope note: this replaces the *markup-level* part of paid PageSpeed / CrUX
 * lookups with code that runs in the browser. It cannot measure field data,
 * LCP/CLS/INP or a network waterfall — those need real user monitoring, which
 * a Spark-plan static site cannot host. Every report therefore states the
 * limits explicitly instead of inventing a "performance score".
 */

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface WeightCheck {
  id: string;
  label: string;
  status: CheckStatus;
  /** Weight used by the markup-health score. */
  weight: number;
  /** False when the check could not be evaluated (excluded from the score). */
  scored: boolean;
  evidence: string;
  recommendation: string;
}

export interface ResourceCounts {
  scriptsExternal: number;
  scriptsInline: number;
  stylesheets: number;
  styleBlocks: number;
  images: number;
  imagesLazy: number;
  imagesWithoutDimensions: number;
  iframes: number;
  preconnects: number;
  dnsPrefetch: number;
  fontPreloads: number;
}

export interface MarkupReport {
  /** Page URL when one was supplied; null for pasted/uploaded HTML. */
  url: string | null;
  htmlBytes: number;
  domNodes: number;
  inlineScriptBytes: number;
  inlineStyleBytes: number;
  visibleTextBytes: number;
  textToMarkupPct: number;
  renderBlockingScripts: number;
  renderBlockingStyles: number;
  origins: string[];
  thirdPartyOrigins: string[];
  counts: ResourceCounts;
  checks: WeightCheck[];
  /** 0–100 markup-health score. Not a Lighthouse score and labelled as such. */
  score: number;
  scoredWeight: number;
  limitations: string[];
}
