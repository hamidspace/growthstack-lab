import { SITE } from '../config/site';

/**
 * Client-side head metadata per route. `App` reads this map on every navigation, so a route
 * missing here silently inherits the 404 copy — `routeMeta.test.ts` guards against that by
 * asserting every concrete route in the router has an entry.
 */
export const ROUTE_META: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Free marketing & SEO tools that show their work',
    description:
      'GrowthStack Lab builds client-side marketing intelligence tools with transparent scoring, stated limits and no invented data. Start with the free SEO audit.',
  },
  '/tools': {
    title: 'Tools',
    description: 'Five tools live, twelve still on the roadmap. See exactly what is shipped and what is still planned.',
  },
  '/tools/seo-audit': {
    title: 'SEO Audit Pro — free on-page SEO audit',
    description:
      'Audit any page across eight weighted SEO domains, with the evidence behind every check and a branded PDF report. Audits run in your browser.',
  },
  '/tools/seo-audit/methodology': {
    title: 'SEO Audit Pro methodology',
    description: 'The full scoring contract: eight weighted domains, points per status, coverage and stated limitations.',
  },
  '/tools/meta-rewriter': {
    title: 'Bulk Meta Rewriter — titles & descriptions that fit',
    description:
      'Rewrite title tags and meta descriptions for a batch of pages against character budgets, with duplicate detection and CSV or JSON export. Runs in your browser.',
  },
  '/tools/schema-generator': {
    title: 'Schema Markup Generator — validated JSON-LD',
    description:
      'Build JSON-LD for Product, LocalBusiness, FAQPage, Article, Organization, BreadcrumbList or WebSite, with required-property validation and no invented values.',
  },
  '/tools/page-weight': {
    title: 'Delivery & Page Weight Check — markup-level performance review',
    description:
      'Measure HTML bytes, inline script and CSS, render-blocking resources, third-party origins and image stability in your browser. No paid PageSpeed or CrUX call, and no invented Core Web Vitals.',
  },
  '/tools/content-gap': {
    title: 'Content Gap & Competitor Compare',
    description:
      'Compare your page against competitor pages on visible-text vocabulary, headings, metadata, schema and links. Computed in your browser, with no keyword database claimed.',
  },
  '/docs': {
    title: 'Documentation',
    description: 'Specifications, architecture, methodology and roadmap for every GrowthStack Lab tool.',
  },
  '/about': {
    title: 'About',
    description: `GrowthStack Lab is built by ${SITE.owner}, a digital growth marketer focused on honest, transparent marketing tools.`,
  },
};

export const NOT_FOUND_META = {
  title: 'Page not found',
  description: 'The requested page does not exist on GrowthStack Lab.',
};
