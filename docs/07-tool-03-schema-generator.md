# 07 — Tool 03: Schema Markup Generator

Route: `/tools/schema-generator` · Engine: `src/features/schema-generator/engines/build-schema.ts`

Builds a JSON-LD block for one of seven schema.org types from a form, validates the
required properties first, and refuses to fill anything in. Output is a `script` snippet you
paste into the page yourself.

## Supported types

| Type | Notes |
| --- | --- |
| `Product` | Offers, aggregateRating and brand are nested objects, not flat keys |
| `LocalBusiness` | Address nested; `openingHours` passed through as supplied |
| `FAQPage` | `mainEntity` list, minimum two question/answer pairs |
| `Article` | author / publisher nested; `dateModified` checked |
| `Organization` | `sameAs` list of profile URLs |
| `BreadcrumbList` | `itemListElement` with sequential `position` values |
| `WebSite` | Site-level entity, name plus URL |

Field definitions live in `engines/field-specs.ts` (`KIND_SPECS`), typed by `FieldType`:
`text`, `url`, `image`, `number`, `currency`, `date`, `textList`, `urlList`, `faqList`,
`crumbList`.

## Validation

| Check | Severity |
| --- | --- |
| Required property missing | error — build still returns what it has, but is marked invalid |
| `url` / `image` not an absolute `http(s)` URL | error |
| Currency not ISO 4217 (three letters) | error |
| Date not `YYYY-MM-DD` | error |
| Number not numeric | error |
| FAQ with fewer than two entries | error |
| Breadcrumb with fewer than two items | error |
| `Offer` without price or priceCurrency | error |
| Product with no `offers` and no `aggregateRating` | warning |
| `aggregateRating` missing one of ratingValue / reviewCount | warning |
| LocalBusiness without `openingHours` | warning |

Each issue carries a `key` that maps back to the offending form field, which the UI
highlights.

## Output

`buildSchema(kind, values)` returns `SchemaBuildResult`: `kind`, `data`, `json`,
`jsonLdSnippet` (a ready `<script type="application/ld+json">` block), `issues`, `errors`,
`warnings`. The page offers copy-to-clipboard for both the snippet and the raw JSON, plus a
`.json` download.

## What it will not do

- It does not fetch or inject anything into your site.
- It does not guarantee a rich result: valid markup is necessary, not sufficient — Google
  applies its own quality and eligibility rules, and the UI says so.
- It does not invent identifiers, ratings, prices or addresses.

## Tests

`src/features/schema-generator/engines/build-schema.test.ts` — 7 assertions: parseable
JSON-LD with the right `@type`, missing required properties reported instead of guessed,
relative image URLs rejected, FAQ minimum enforced, breadcrumb ordering, Product without
offers warning (build still succeeds), non-ISO currency rejected, `emptyValues` returning an
empty string for every field.
