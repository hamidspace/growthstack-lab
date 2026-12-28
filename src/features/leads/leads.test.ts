import { describe, expect, it, vi } from 'vitest';
import type { FirebaseWebConfig } from '../../config/firebase';
import { validateLead } from './schema';
import { buildLeadDocument, leadEndpoint, submitLead } from './submit';

const VALID = {
  name: 'Muhammad Hamid',
  email: 'hamid@example.com',
  website: 'https://example.com',
  message: 'Please review my product pages.',
  context: '3 pages rewritten',
  source: 'meta-rewriter' as const,
  consent: true,
};

const CONFIG: FirebaseWebConfig = {
  projectId: 'my-1st-web-app-ef52d',
  apiKey: 'fake-key',
  leadCollection: 'leads',
  enabled: true,
};

describe('validateLead', () => {
  it('accepts a complete submission and trims the fields', () => {
    const result = validateLead({ ...VALID, name: '  Muhammad Hamid  ' });

    expect(result.ok).toBe(true);
    expect(result.lead?.name).toBe('Muhammad Hamid');
    expect(result.errors).toEqual({});
  });

  it('rejects an invalid email', () => {
    const result = validateLead({ ...VALID, email: 'not-an-email' });

    expect(result.ok).toBe(false);
    expect(result.errors.email).toMatch(/valid email/i);
  });

  it('requires explicit consent', () => {
    const result = validateLead({ ...VALID, consent: false });

    expect(result.ok).toBe(false);
    expect(result.errors.consent).toBeDefined();
  });

  it('requires an absolute website URL when one is supplied', () => {
    const result = validateLead({ ...VALID, website: 'example.com' });

    expect(result.ok).toBe(false);
    expect(result.errors.website).toMatch(/http/i);
  });

  it('accepts a submission with no optional fields', () => {
    const result = validateLead({ name: 'Ali', email: 'ali@example.com', source: 'general', consent: true });

    expect(result.ok).toBe(true);
    expect(result.lead?.website).toBeUndefined();
  });

  it('rejects an unknown source', () => {
    const result = validateLead({ ...VALID, source: 'made-up' });

    expect(result.ok).toBe(false);
  });
});

describe('buildLeadDocument', () => {
  it('wraps values in Firestore typed fields and stamps createdAt', () => {
    const validation = validateLead(VALID);
    if (!validation.lead) throw new Error('fixture should validate');

    const document = buildLeadDocument(validation.lead, new Date('2026-11-17T10:00:00.000Z'));

    expect(document.fields.name).toEqual({ stringValue: 'Muhammad Hamid' });
    expect(document.fields.consent).toEqual({ booleanValue: true });
    expect(document.fields.createdAt).toEqual({ timestampValue: '2026-11-17T10:00:00.000Z' });
    expect(document.fields.source).toEqual({ stringValue: 'meta-rewriter' });
  });

  it('omits optional fields that were not supplied', () => {
    const validation = validateLead({ name: 'Ali', email: 'ali@example.com', source: 'general', consent: true });
    if (!validation.lead) throw new Error('fixture should validate');

    const document = buildLeadDocument(validation.lead);

    expect(document.fields.website).toBeUndefined();
    expect(document.fields.message).toBeUndefined();
    expect(Object.keys(document.fields).sort()).toEqual(['consent', 'createdAt', 'email', 'name', 'source']);
  });
});

describe('leadEndpoint', () => {
  it('targets the configured collection with the web API key', () => {
    const url = leadEndpoint(CONFIG);

    expect(url).toContain('/projects/my-1st-web-app-ef52d/databases/(default)/documents/leads');
    expect(url).toContain('key=fake-key');
  });
});

describe('submitLead', () => {
  it('refuses to submit when storage is not configured', async () => {
    const result = await submitLead(VALID as never, { config: { ...CONFIG, enabled: false } });

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not configured/i);
  });

  it('posts a Firestore document and reports success', async () => {
    const validation = validateLead(VALID);
    if (!validation.lead) throw new Error('fixture should validate');

    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ name: 'projects/p/databases/(default)/documents/leads/abc' }),
      text: async () => '',
    });

    const result = await submitLead(validation.lead, {
      config: CONFIG,
      fetcher: fetcher as unknown as typeof fetch,
    });

    expect(result.ok).toBe(true);
    expect(result.id).toContain('leads/abc');
    expect(fetcher).toHaveBeenCalledTimes(1);

    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/documents/leads');
    expect(init.method).toBe('POST');
    const body = JSON.parse(String(init.body)) as { fields: Record<string, unknown> };
    expect(body.fields.email).toEqual({ stringValue: 'hamid@example.com' });
  });

  it('surfaces a rules rejection instead of pretending it worked', async () => {
    const validation = validateLead(VALID);
    if (!validation.lead) throw new Error('fixture should validate');

    const fetcher = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({}),
      text: async () => 'Missing or insufficient permissions.',
    });

    const result = await submitLead(validation.lead, {
      config: CONFIG,
      fetcher: fetcher as unknown as typeof fetch,
    });

    expect(result.ok).toBe(false);
    expect(result.error).toContain('403');
  });

  it('reports a network failure without throwing', async () => {
    const validation = validateLead(VALID);
    if (!validation.lead) throw new Error('fixture should validate');

    const fetcher = vi.fn().mockRejectedValue(new Error('offline'));

    const result = await submitLead(validation.lead, {
      config: CONFIG,
      fetcher: fetcher as unknown as typeof fetch,
    });

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/offline/);
  });
});
