/**
 * Client-side lead validation.
 *
 * This is the first of two gates. The second gate is `firestore.rules`, which
 * re-validates the same shape server-side — a browser can be tampered with, a
 * security rule cannot be skipped. Both must accept a document for it to land.
 */

import { z } from 'zod';

export const LEAD_SOURCES = ['seo-audit', 'meta-rewriter', 'schema-generator', 'general'] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined));

export const leadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter your name (at least 2 characters).')
    .max(80, 'Name must be 80 characters or fewer.'),
  email: z.string().trim().email('Enter a valid email address.').max(160, 'Email must be 160 characters or fewer.'),
  website: optionalText(200, 'Website must be 200 characters or fewer.'),
  message: optionalText(500, 'Keep the message under 500 characters.'),
  context: optionalText(200, 'Context must be 200 characters or fewer.'),
  source: z.enum(LEAD_SOURCES),
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Confirm you agree to be contacted about this request.' }),
  }),
});

export type LeadInput = z.infer<typeof leadSchema>;

export interface LeadValidation {
  ok: boolean;
  lead?: LeadInput;
  errors: Record<string, string>;
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateLead(input: unknown): LeadValidation {
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    parsed.error.issues.forEach((issue) => {
      const key = issue.path.join('.') || 'form';
      if (!errors[key]) errors[key] = issue.message;
    });
    return { ok: false, errors };
  }

  if (parsed.data.website && !isHttpUrl(parsed.data.website)) {
    return { ok: false, errors: { website: 'Include http:// or https:// so the link is usable.' } };
  }

  return { ok: true, lead: parsed.data, errors: {} };
}
