import { describe, expect, it } from 'vitest';
import { buildSchema, emptyValues } from './build-schema';

describe('buildSchema', () => {
  it('emits parseable JSON-LD with the right @type', () => {
    const result = buildSchema('Organization', {
      name: 'GrowthStack Lab',
      url: 'https://example.com',
      logo: 'https://example.com/logo.png',
    });

    expect(result.errors).toBe(0);
    const parsed = JSON.parse(result.json) as Record<string, unknown>;
    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@type']).toBe('Organization');
    expect(parsed.name).toBe('GrowthStack Lab');
    expect(result.jsonLdSnippet).toContain('<script type="application/ld+json">');
    expect(result.jsonLdSnippet).toContain('</script>');
  });

  it('reports missing required properties instead of guessing values', () => {
    const result = buildSchema('Product', { name: 'Water bottle' });

    expect(result.errors).toBeGreaterThan(0);
    const keys = result.issues.filter((issue) => issue.severity === 'error').map((issue) => issue.key);
    expect(keys).toContain('image');
  });

  it('rejects relative URLs for image properties', () => {
    const result = buildSchema('Product', {
      name: 'Water bottle',
      image: '/images/bottle.jpg',
      description: 'Insulated bottle.',
    });

    const imageIssue = result.issues.find((issue) => issue.key === 'image');
    expect(imageIssue?.severity).toBe('error');
    expect(imageIssue?.message.toLowerCase()).toContain('absolute');
  });

  it('requires at least two FAQ entries', () => {
    const single = buildSchema('FAQPage', { faq: 'What is an SEO audit? | A page-level review.' });
    expect(single.issues.some((issue) => issue.severity === 'error')).toBe(true);

    const pair = buildSchema('FAQPage', {
      faq: 'What is an SEO audit? | A page-level review.\nDo you store my URL? | No, it runs in your browser.',
    });
    expect(pair.errors).toBe(0);
    const data = pair.data as { mainEntity?: unknown[] };
    expect(data.mainEntity).toHaveLength(2);
  });

  it('builds BreadcrumbList item elements in order', () => {
    const result = buildSchema('BreadcrumbList', {
      crumbs: 'Home | https://example.com/\nTools | https://example.com/tools',
    });

    expect(result.errors).toBe(0);
    const data = result.data as { itemListElement?: Array<{ position: number; name: string }> };
    expect(data.itemListElement).toHaveLength(2);
    expect(data.itemListElement?.[0].position).toBe(1);
    expect(data.itemListElement?.[1].name).toBe('Tools');
  });

  it('warns when a Product has no offer or rating, without failing the build', () => {
    const result = buildSchema('Product', {
      name: 'Water bottle',
      image: 'https://example.com/bottle.jpg',
      description: 'Insulated bottle that keeps drinks cold.',
    });

    expect(result.errors).toBe(0);
    expect(result.warnings).toBeGreaterThan(0);
  });

  it('names nested Brand / Person / Organization objects with schema.org properties', () => {
    const product = buildSchema('Product', {
      name: 'Water bottle',
      image: 'https://example.com/bottle.jpg',
      description: 'Insulated bottle.',
      brand: 'ExampleCo',
    });
    const productData = product.data as { brand?: Record<string, unknown> };
    expect(productData.brand).toEqual({ '@type': 'Brand', name: 'ExampleCo' });
    expect(productData.brand).not.toHaveProperty('brand');

    const article = buildSchema('Article', {
      headline: 'How to audit a page',
      author: 'Muhammad Hamid',
      publisherName: 'GrowthStack Lab',
      publisherLogo: 'https://example.com/logo.png',
    });
    const articleData = article.data as {
      author?: Record<string, unknown>;
      publisher?: Record<string, unknown>;
    };
    expect(articleData.author).toEqual({ '@type': 'Person', name: 'Muhammad Hamid' });
    expect(articleData.publisher).toEqual({
      '@type': 'Organization',
      name: 'GrowthStack Lab',
      logo: 'https://example.com/logo.png',
    });
  });

  it('rejects a price without an ISO currency', () => {
    const result = buildSchema('Product', {
      name: 'Water bottle',
      image: 'https://example.com/bottle.jpg',
      description: 'Insulated bottle.',
      price: '29.00',
      priceCurrency: 'dollars',
    });

    expect(result.issues.some((issue) => issue.key === 'priceCurrency' && issue.severity === 'error')).toBe(true);
  });
});

describe('emptyValues', () => {
  it('returns an empty string for every field of the kind', () => {
    const values = emptyValues('LocalBusiness');

    expect(Object.keys(values).length).toBeGreaterThan(0);
    expect(Object.values(values).every((value) => value === '')).toBe(true);
  });
});
