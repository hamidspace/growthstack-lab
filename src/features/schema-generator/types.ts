/**
 * Schema Markup Generator — domain types.
 * The generator only emits JSON-LD that is structurally valid for schema.org;
 * it never claims that a rich result is guaranteed.
 */

export type SchemaKind =
  | 'Product'
  | 'LocalBusiness'
  | 'FAQPage'
  | 'Article'
  | 'Organization'
  | 'BreadcrumbList'
  | 'WebSite';

export type FieldType =
  | 'text'
  | 'url'
  | 'image'
  | 'number'
  | 'currency'
  | 'date'
  | 'textList'
  | 'urlList'
  | 'faqList'
  | 'crumbList';

export type FieldGroup = 'address' | 'offers' | 'aggregateRating' | 'author' | 'publisher' | 'brand';

export interface FieldSpec {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  help: string;
  placeholder?: string;
  group?: FieldGroup;
}

export interface SchemaKindSpec {
  kind: SchemaKind;
  label: string;
  summary: string;
  /** What the markup enables in Google — stated as eligibility, not a promise. */
  eligibility: string;
  fields: FieldSpec[];
}

export type FormValues = Record<string, string>;

export interface SchemaIssue {
  key: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface SchemaBuildResult {
  kind: SchemaKind;
  data: Record<string, unknown> | null;
  json: string;
  jsonLdSnippet: string;
  issues: SchemaIssue[];
  errors: number;
  warnings: number;
}
