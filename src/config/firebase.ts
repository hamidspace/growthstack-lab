/**
 * Firebase web configuration for the optional lead form.
 *
 * A Firebase *web* config (project id + API key) is not a secret — it identifies
 * the project, it does not grant access. Firestore security rules decide what a
 * browser may write, which is why `firestore.rules` validates every field of a
 * lead document before accepting it.
 *
 * Lead storage stays disabled unless all three of these are true:
 *   1. VITE_ENABLE_LEAD_STORAGE=true
 *   2. VITE_FIREBASE_PROJECT_ID is set
 *   3. VITE_FIREBASE_API_KEY is set
 * so a deployment without configuration can never claim to store submissions.
 */

const env = import.meta.env as unknown as Record<string, string | undefined>;

const projectId = String(env.VITE_FIREBASE_PROJECT_ID ?? '').trim();
const apiKey = String(env.VITE_FIREBASE_API_KEY ?? '').trim();
const requested = String(env.VITE_ENABLE_LEAD_STORAGE ?? '').trim().toLowerCase() === 'true';

export interface FirebaseWebConfig {
  projectId: string;
  apiKey: string;
  leadCollection: string;
  enabled: boolean;
}

export const LEAD_COLLECTION = 'leads';

export const FIREBASE_WEB: FirebaseWebConfig = {
  projectId,
  apiKey,
  leadCollection: LEAD_COLLECTION,
  enabled: requested && projectId.length > 0 && apiKey.length > 0,
};

export type LeadStorageStatus = 'ready' | 'disabled-by-flag' | 'missing-config';

export function leadStorageStatus(config: FirebaseWebConfig = FIREBASE_WEB): LeadStorageStatus {
  if (config.enabled) return 'ready';
  return requested ? 'missing-config' : 'disabled-by-flag';
}
