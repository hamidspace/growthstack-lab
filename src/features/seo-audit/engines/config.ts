import type { Band, CategoryDefinition } from '../types';

/**
 * Category weights — brief §7. The eight weights must sum to 100; a unit test
 * enforces that so the published methodology cannot drift silently.
 */
export const CATEGORY_DEFINITIONS: CategoryDefinition[] = [
  { id: 'metadata', label: 'Metadata', weightPct: 20 },
  { id: 'headings', label: 'Headings', weightPct: 15 },
  { id: 'technical', label: 'Technical SEO', weightPct: 20 },
  { id: 'indexability', label: 'Indexability signals', weightPct: 15 },
  { id: 'images', label: 'Images', weightPct: 10 },
  { id: 'links', label: 'Internal links', weightPct: 10 },
  { id: 'structuredData', label: 'Structured data', weightPct: 5 },
  { id: 'social', label: 'Social metadata', weightPct: 5 },
];

export const METHODOLOGY_VERSION = '1.0.0';

export const BANDS: { min: number; label: Band }[] = [
  { min: 90, label: 'Excellent' },
  { min: 80, label: 'Good' },
  { min: 60, label: 'Needs Improvement' },
  { min: 40, label: 'Poor' },
  { min: 0, label: 'Critical' },
];
