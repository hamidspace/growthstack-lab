/**
 * Site-wide configuration. Values marked `verified: false` must be confirmed
 * against the real Firebase project before being published as final URLs.
 */
export const SITE = {
  name: 'GrowthStack Lab',
  tagline: 'Marketing Intelligence. Simplified.',
  description:
    'GrowthStack Lab builds practical marketing intelligence, analytics and automation tools for SMBs, e-commerce brands and agencies.',
  owner: 'Muhammad Hamid',
  ownerTitle: 'Digital Growth Marketer & MarTech Developer',
  github: 'https://github.com/hamid-digitalmarketer',
  personalSite: 'https://abouthamid.web.app/',
  /** Confirmed against the live Firebase Hosting site seoauditpro. */
  firebaseProject: 'my-1st-web-app-ef52d',
  firebaseProjectVerified: true,
  baseUrl: 'https://seoauditpro.web.app',
  baseUrlVerified: true,
} as const;

export const SEO_AUDIT = {
  name: 'SEO Audit Pro',
  slogan: 'Find SEO Issues. Discover Growth Opportunities.',
  route: '/tools/seo-audit',
  methodologyVersion: '1.0.0',
} as const;

export const META_REWRITER = {
  name: 'Bulk Meta Rewriter',
  slogan: 'Rewrite titles and descriptions in batches, without inventing claims.',
  route: '/tools/meta-rewriter',
} as const;

export const SCHEMA_GENERATOR = {
  name: 'Schema Markup Generator',
  slogan: 'Valid JSON-LD for seven schema.org types.',
  route: '/tools/schema-generator',
} as const;

export const PAGE_WEIGHT = {
  name: 'Delivery & Page Weight Check',
  slogan: 'See what makes a page expensive before you call a performance API.',
  route: '/tools/page-weight',
} as const;

export const CONTENT_GAP = {
  name: 'Content Gap & Competitor Compare',
  slogan: 'Compare visible-text coverage against competitor pages.',
  route: '/tools/content-gap',
} as const;
