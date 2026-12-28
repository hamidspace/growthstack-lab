/**
 * Field specifications per schema type.
 *
 * The required flags follow the properties Google lists as required for the
 * corresponding rich result as of the tool's published version; everything else
 * is marked recommended and reported as a warning rather than an error.
 */

import type { SchemaKind, SchemaKindSpec } from '../types';

export const KIND_SPECS: SchemaKindSpec[] = [
  {
    kind: 'Product',
    label: 'Product',
    summary: 'Product page markup with price, availability and optional ratings.',
    eligibility: 'Enables merchant listing and product snippet eligibility when price or ratings are present.',
    fields: [
      { key: 'name', label: 'Product name', type: 'text', required: true, help: 'The product name as shown on the page.' },
      { key: 'image', label: 'Image URL', type: 'image', required: true, help: 'Absolute URL of the main product image.' },
      { key: 'description', label: 'Description', type: 'text', required: false, help: 'Short product description in plain text.' },
      { key: 'sku', label: 'SKU', type: 'text', required: false, help: 'Your internal identifier for the variant.' },
      { key: 'brand', label: 'Brand', type: 'text', required: false, help: 'Brand name; emitted as a Brand object.', group: 'brand' },
      { key: 'price', label: 'Price', type: 'number', required: false, help: 'Numbers only, no currency symbol.', group: 'offers', placeholder: '49.00' },
      { key: 'priceCurrency', label: 'Currency', type: 'currency', required: false, help: 'ISO 4217 code, e.g. USD, PKR, GBP.', group: 'offers', placeholder: 'USD' },
      { key: 'availability', label: 'Availability', type: 'text', required: false, help: 'schema.org URL, e.g. https://schema.org/InStock.', group: 'offers' },
      { key: 'url', label: 'Offer URL', type: 'url', required: false, help: 'Absolute URL of the page selling this variant.', group: 'offers' },
      { key: 'ratingValue', label: 'Rating value', type: 'number', required: false, help: 'Average rating, e.g. 4.6 of 5.', group: 'aggregateRating' },
      { key: 'reviewCount', label: 'Review count', type: 'number', required: false, help: 'Number of reviews behind that rating.', group: 'aggregateRating' },
    ],
  },
  {
    kind: 'LocalBusiness',
    label: 'Local business',
    summary: 'Storefront or service-area business with address and phone number.',
    eligibility: 'Eligible for the local business panel; address and phone must match the page.',
    fields: [
      { key: 'name', label: 'Business name', type: 'text', required: true, help: 'Exactly as it appears on the page.' },
      { key: 'url', label: 'Website URL', type: 'url', required: true, help: 'Absolute homepage URL.' },
      { key: 'telephone', label: 'Phone', type: 'text', required: true, help: 'Include the country code, e.g. +92 316 741 7135.' },
      { key: 'image', label: 'Image URL', type: 'image', required: false, help: 'Logo or storefront photo, absolute URL.' },
      { key: 'priceRange', label: 'Price range', type: 'text', required: false, help: 'Relative range, e.g. $$ or 1000–5000 PKR.' },
      { key: 'openingHours', label: 'Opening hours', type: 'textList', required: false, help: 'One range per line, e.g. Mo-Fr 09:00-18:00.' },
      { key: 'streetAddress', label: 'Street address', type: 'text', required: true, help: 'Street and number.', group: 'address' },
      { key: 'addressLocality', label: 'City', type: 'text', required: true, help: 'City or town.', group: 'address' },
      { key: 'addressRegion', label: 'Region / state', type: 'text', required: false, help: 'State, province or region.', group: 'address' },
      { key: 'postalCode', label: 'Postal code', type: 'text', required: false, help: 'ZIP or postal code.', group: 'address' },
      { key: 'addressCountry', label: 'Country', type: 'text', required: true, help: 'ISO 3166-1 alpha-2 code, e.g. PK.', group: 'address' },
    ],
  },
  {
    kind: 'FAQPage',
    label: 'FAQ page',
    summary: 'Question and answer pairs that can surface as expandable results.',
    eligibility: 'Eligible for FAQ rich results on authoritative sites; Google no longer shows them for most commercial sites.',
    fields: [
      {
        key: 'faq',
        label: 'Question / answer pairs',
        type: 'faqList',
        required: true,
        help: 'One pair per line as "Question? | Answer". At least two pairs are required.',
        placeholder: 'How much does an SEO audit cost? | The audit is free and runs in your browser.\nDo you store the URL I audit? | No, the audit runs client-side.',
      },
    ],
  },
  {
    kind: 'Article',
    label: 'Article / blog post',
    summary: 'Editorial markup with author, publisher and publication dates.',
    eligibility: 'Eligible for article rich results; dates and author must be visible on the page.',
    fields: [
      { key: 'headline', label: 'Headline', type: 'text', required: true, help: 'Should match the visible H1.' },
      { key: 'image', label: 'Image URL', type: 'image', required: true, help: 'Absolute URL of the lead image.' },
      { key: 'datePublished', label: 'Published date', type: 'date', required: true, help: 'YYYY-MM-DD or a full ISO timestamp.' },
      { key: 'dateModified', label: 'Last modified', type: 'date', required: false, help: 'YYYY-MM-DD or a full ISO timestamp.' },
      { key: 'description', label: 'Description', type: 'text', required: false, help: 'One or two sentences summarising the article.' },
      { key: 'author', label: 'Author name', type: 'text', required: true, help: 'A real person, not the brand name.', group: 'author' },
      { key: 'publisherName', label: 'Publisher name', type: 'text', required: true, help: 'Organisation publishing the article.', group: 'publisher' },
      { key: 'publisherLogo', label: 'Publisher logo URL', type: 'image', required: false, help: 'Absolute URL; ideally at least 112×112 px.', group: 'publisher' },
    ],
  },
  {
    kind: 'Organization',
    label: 'Organization',
    summary: 'Company or brand identity, used for knowledge-panel consolidation.',
    eligibility: 'Helps connect your social profiles to one entity; it does not create a panel by itself.',
    fields: [
      { key: 'name', label: 'Organization name', type: 'text', required: true, help: 'Legal or trading name.' },
      { key: 'url', label: 'Website URL', type: 'url', required: true, help: 'Absolute homepage URL.' },
      { key: 'logo', label: 'Logo URL', type: 'image', required: true, help: 'Square logo, absolute URL.' },
      { key: 'description', label: 'Description', type: 'text', required: false, help: 'One sentence about what the organisation does.' },
      { key: 'sameAs', label: 'Profile URLs', type: 'urlList', required: false, help: 'One absolute URL per line (LinkedIn, X, GitHub…).' },
    ],
  },
  {
    kind: 'BreadcrumbList',
    label: 'Breadcrumb list',
    summary: 'Breadcrumb trail replacing the raw URL in search results.',
    eligibility: 'Replaces the URL line in results; the trail must also appear on the page.',
    fields: [
      {
        key: 'crumbs',
        label: 'Breadcrumb items',
        type: 'crumbList',
        required: true,
        help: 'One item per line as "Name | URL", from the first level to the current page.',
        placeholder: 'Home | https://example.com/\nTools | https://example.com/tools\nSEO audit | https://example.com/tools/seo-audit',
      },
    ],
  },
  {
    kind: 'WebSite',
    label: 'Website',
    summary: 'Site-level identity, including the sitelinks search box hint.',
    eligibility: 'Helps Google associate the site name with your domain; sitelinks are not guaranteed.',
    fields: [
      { key: 'name', label: 'Site name', type: 'text', required: true, help: 'The name you want used in results.' },
      { key: 'url', label: 'Site URL', type: 'url', required: true, help: 'Absolute homepage URL.' },
      { key: 'alternateName', label: 'Alternate name', type: 'text', required: false, help: 'A shorter or older brand name.' },
      { key: 'description', label: 'Description', type: 'text', required: false, help: 'One sentence about the site.' },
    ],
  },
];

export function getKindSpec(kind: SchemaKind): SchemaKindSpec {
  const spec = KIND_SPECS.find((item) => item.kind === kind);
  if (!spec) throw new Error(`Unknown schema kind: ${kind}`);
  return spec;
}

export const DEFAULT_KIND: SchemaKind = 'Product';
