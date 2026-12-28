import { CheckCircle2, ClipboardCheck, Copy, Download, Eraser, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { Alert, Badge, Button, Card, CardBody, CardHeader, CardTitle, Input, Label, Textarea } from '../../../components/ui';
import { useSeo } from '../../../hooks/useSeo';
import { LeadCapturePanel } from '../../leads/components/LeadCapturePanel';
import { downloadTextFile, todayStamp } from '../../../lib/download';
import { buildSchema, emptyValues } from '../engines/build-schema';
import { DEFAULT_KIND, KIND_SPECS, getKindSpec } from '../engines/field-specs';
import type { FieldGroup, FieldSpec, FormValues, SchemaKind } from '../types';

const GROUP_LABEL: Record<FieldGroup, string> = {
  address: 'Postal address',
  offers: 'Offer',
  aggregateRating: 'Aggregate rating',
  author: 'Author',
  publisher: 'Publisher',
  brand: 'Brand',
};

const SAMPLES: Record<SchemaKind, FormValues> = {
  Product: {
    name: 'Stainless Steel Water Bottle 750ml',
    image: 'https://example.com/images/bottle.jpg',
    description: 'Insulated bottle that keeps drinks cold for 24 hours.',
    sku: 'BTL-750',
    brand: 'ExampleCo',
    price: '29.00',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
    url: 'https://example.com/products/bottle',
    ratingValue: '4.6',
    reviewCount: '128',
  },
  LocalBusiness: {
    name: 'Example Studio',
    url: 'https://example.com',
    telephone: '+92 316 741 7135',
    image: 'https://example.com/images/studio.jpg',
    priceRange: '$$',
    openingHours: 'Mo-Fr 09:00-18:00\nSa 10:00-14:00',
    streetAddress: '12 Example Street',
    addressLocality: 'Lahore',
    addressRegion: 'Punjab',
    postalCode: '54000',
    addressCountry: 'PK',
  },
  FAQPage: {
    faq: 'How much does an SEO audit cost? | The audit is free and runs entirely in your browser.\nDo you store the URL I audit? | No, the audit runs client-side and nothing is uploaded.',
  },
  Article: {
    headline: 'How to read an SEO audit without panicking',
    image: 'https://example.com/images/cover.jpg',
    datePublished: '2026-11-10',
    dateModified: '2026-11-17',
    description: 'A short guide to triaging audit findings by severity and effort.',
    author: 'Muhammad Hamid',
    publisherName: 'GrowthStack Lab',
    publisherLogo: 'https://example.com/images/logo.png',
  },
  Organization: {
    name: 'GrowthStack Lab',
    url: 'https://example.com',
    logo: 'https://example.com/images/logo.png',
    description: 'Practical marketing intelligence tools for SMBs and agencies.',
    sameAs: 'https://www.linkedin.com/company/example\nhttps://github.com/example',
  },
  BreadcrumbList: {
    crumbs: 'Home | https://example.com/\nTools | https://example.com/tools\nSEO audit | https://example.com/tools/seo-audit',
  },
  WebSite: {
    name: 'GrowthStack Lab',
    url: 'https://example.com',
    alternateName: 'GrowthStack',
    description: 'Free, transparent marketing tools.',
  },
};

export function SchemaGeneratorPage() {
  useSeo({
    title: 'Schema Markup Generator',
    description:
      'Build valid JSON-LD for Product, LocalBusiness, FAQ, Article, Organization, Breadcrumb and WebSite markup, with required-property validation.',
    path: '/tools/schema-generator',
  });

  const [kind, setKind] = useState<SchemaKind>(DEFAULT_KIND);
  const [valuesByKind, setValuesByKind] = useState<Record<string, FormValues>>({});
  const [copied, setCopied] = useState<string | null>(null);

  const spec = getKindSpec(kind);
  const values = valuesByKind[kind] ?? emptyValues(kind);
  const result = buildSchema(kind, values);

  const setField = (key: string, value: string) => {
    setValuesByKind((current) => ({
      ...current,
      [kind]: { ...(current[kind] ?? emptyValues(kind)), [key]: value },
    }));
  };

  const loadSample = () => {
    setValuesByKind((current) => ({ ...current, [kind]: { ...SAMPLES[kind] } }));
  };

  const clear = () => {
    setValuesByKind((current) => ({ ...current, [kind]: emptyValues(kind) }));
  };

  const handleCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  const issueKeys = new Set(result.issues.map((issue) => issue.key));

  const fieldError = (key: string) => result.issues.some((issue) => issue.key === key && issue.severity === 'error');

  const renderField = (field: FieldSpec) => {
    const multiline = ['faqList', 'crumbList', 'textList', 'urlList'].includes(field.type);
    const value = values[field.key] ?? '';
    return (
      <div key={field.key}>
        <Label htmlFor={field.key}>
          {field.label}
          {field.required ? <span className="text-rose-600"> *</span> : null}
        </Label>
        {multiline ? (
          <Textarea
            id={field.key}
            rows={4}
            value={value}
            placeholder={field.placeholder}
            onChange={(event) => setField(field.key, event.target.value)}
            className={fieldError(field.key) ? 'border-rose-400' : undefined}
          />
        ) : (
          <Input
            id={field.key}
            type={field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : 'text'}
            step={field.type === 'number' ? 'any' : undefined}
            value={value}
            placeholder={field.placeholder}
            onChange={(event) => setField(field.key, event.target.value)}
            className={fieldError(field.key) ? 'border-rose-400' : undefined}
          />
        )}
        <p className="mt-1 text-xs text-slate-500">{field.help}</p>
      </div>
    );
  };

  const plainFields = spec.fields.filter((field) => !field.group);
  const groups = Array.from(new Set(spec.fields.filter((field) => field.group).map((field) => field.group as FieldGroup)));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Tool 03</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">Schema Markup Generator</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Fill the fields you actually have and get JSON-LD that is structurally valid for the type you picked. Required
          properties are enforced, recommended ones are reported as warnings, and nothing is invented on your behalf.
        </p>
      </header>

      <div className="mb-4 flex flex-wrap gap-2">
        {KIND_SPECS.map((item) => (
          <Button
            key={item.kind}
            size="sm"
            variant={item.kind === kind ? 'primary' : 'outline'}
            onClick={() => setKind(item.kind)}
            aria-pressed={item.kind === kind}
          >
            {item.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{spec.label} fields</CardTitle>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={loadSample}>
                <Wand2 aria-hidden className="h-3.5 w-3.5" />
                Load example
              </Button>
              <Button size="sm" variant="ghost" onClick={clear}>
                <Eraser aria-hidden className="h-3.5 w-3.5" />
                Clear
              </Button>
            </div>
          </CardHeader>
          <CardBody className="space-y-4">
            <p className="text-xs text-slate-500">{spec.summary}</p>
            {plainFields.map(renderField)}
            {groups.map((group) => (
              <fieldset key={group} className="rounded-lg border border-slate-200 p-3">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {GROUP_LABEL[group]}
                </legend>
                <div className="mt-2 space-y-3">
                  {spec.fields.filter((field) => field.group === group).map(renderField)}
                </div>
              </fieldset>
            ))}
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>JSON-LD output</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={result.errors > 0 ? 'danger' : result.warnings > 0 ? 'warning' : 'success'}>
                  {result.errors > 0
                    ? `${result.errors} error${result.errors === 1 ? '' : 's'}`
                    : result.warnings > 0
                      ? `${result.warnings} warning${result.warnings === 1 ? '' : 's'}`
                      : 'No issues'}
                </Badge>
                <Button size="sm" variant="outline" onClick={() => void handleCopy('Script tag', result.jsonLdSnippet)}>
                  <Copy aria-hidden className="h-3.5 w-3.5" />
                  Copy script
                </Button>
              </div>
            </CardHeader>
            <CardBody className="space-y-3">
              <Textarea readOnly value={result.json} rows={18} spellCheck={false} aria-label="Generated JSON-LD" />
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => void handleCopy('JSON', result.json)}>
                  <Copy aria-hidden className="h-3.5 w-3.5" />
                  Copy JSON
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => downloadTextFile(`${kind.toLowerCase()}-${todayStamp()}.json`, result.json, 'application/ld+json')}
                >
                  <Download aria-hidden className="h-3.5 w-3.5" />
                  Download .json
                </Button>
                {copied && (
                  <Badge tone="success">
                    <ClipboardCheck aria-hidden className="h-3.5 w-3.5" />
                    {copied} copied
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500">{spec.eligibility}</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Validation</CardTitle>
            </CardHeader>
            <CardBody className="space-y-2">
              {result.issues.length === 0 ? (
                <p className="flex items-center gap-2 text-sm text-emerald-800">
                  <CheckCircle2 aria-hidden className="h-4 w-4" />
                  Every required property for {kind} is present.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {result.issues.map((issue) => (
                    <li key={`${issue.key}-${issue.message}`} className="flex items-start gap-2">
                      <Badge tone={issue.severity === 'error' ? 'danger' : 'warning'}>{issue.severity}</Badge>
                      <span className="text-slate-700">{issue.message}</span>
                    </li>
                  ))}
                </ul>
              )}
              {issueKeys.size === 0 ? null : (
                <p className="text-xs text-slate-500">
                  Fields with a red outline are the ones blocking a clean build.
                </p>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <Alert tone="info" title="How to deploy this markup" className="mt-6">
        <p>
          Paste the script into the page <code className="rounded bg-white/60 px-1">&lt;head&gt;</code>, or inject it from
          your framework's head component. Then run the URL through Google's Rich Results Test — structured data being
          valid does not guarantee a rich result, because Google also applies its own quality and content rules.
        </p>
      </Alert>

      <div className="mt-6">
        <LeadCapturePanel source="schema-generator" context={kind} />
      </div>
    </div>
  );
}
