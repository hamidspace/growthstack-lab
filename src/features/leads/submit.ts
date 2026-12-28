/**
 * Lead submission over the Firestore REST API.
 *
 * No Firebase SDK is loaded: the tool ships one `fetch` call, so the bundle cost
 * is zero for visitors who never open the form. The document is written with
 * Firestore's typed-value envelope; `firestore.rules` then re-validates it.
 */

import { FIREBASE_WEB, type FirebaseWebConfig } from '../../config/firebase';
import type { LeadInput } from './schema';

type FirestoreValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { integerValue: string };

export interface FirestoreDocument {
  fields: Record<string, FirestoreValue>;
}

export function buildLeadDocument(lead: LeadInput, now: Date = new Date()): FirestoreDocument {
  const fields: Record<string, FirestoreValue> = {
    name: { stringValue: lead.name },
    email: { stringValue: lead.email },
    source: { stringValue: lead.source },
    consent: { booleanValue: lead.consent },
    createdAt: { timestampValue: now.toISOString() },
  };
  if (lead.website) fields.website = { stringValue: lead.website };
  if (lead.message) fields.message = { stringValue: lead.message };
  if (lead.context) fields.context = { stringValue: lead.context };
  return { fields };
}

export function leadEndpoint(config: FirebaseWebConfig = FIREBASE_WEB): string {
  return `https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/(default)/documents/${config.leadCollection}?key=${encodeURIComponent(config.apiKey)}`;
}

export interface SubmitResult {
  ok: boolean;
  error?: string;
  id?: string;
}

export interface SubmitOptions {
  config?: FirebaseWebConfig;
  fetcher?: typeof fetch;
  now?: Date;
}

export async function submitLead(lead: LeadInput, options: SubmitOptions = {}): Promise<SubmitResult> {
  const config = options.config ?? FIREBASE_WEB;
  if (!config.enabled) {
    return {
      ok: false,
      error: 'Lead storage is not configured on this deployment, so nothing was sent.',
    };
  }

  const fetcher = options.fetcher ?? fetch;
  try {
    const response = await fetcher(leadEndpoint(config), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildLeadDocument(lead, options.now)),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      return {
        ok: false,
        error: `Firestore rejected the document (HTTP ${response.status}). ${detail.slice(0, 180)}`.trim(),
      };
    }

    const payload = (await response.json().catch(() => null)) as { name?: string } | null;
    return { ok: true, id: payload?.name };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? `Network error: ${error.message}` : 'Network error while submitting the form.',
    };
  }
}
