/**
 * URL fetching for the audit.
 *
 * The app is client-only (no backend and no Cloud Functions — blueprint
 * constraint), so a cross-origin fetch is subject to the site's CORS policy.
 * When the browser blocks the request this module reports that honestly instead
 * of pretending the page was audited. It never proxies, never fabricates HTML
 * and never falls back to a third-party scraping API.
 */

export type FetchFailureKind = 'cors-or-network' | 'http' | 'timeout' | 'not-html' | 'empty';

export interface FetchFailure {
  kind: FetchFailureKind;
  message: string;
  detail?: string;
}

export interface FetchSuccess {
  ok: true;
  html: string;
  finalUrl: string;
  status: number;
  bytes: number;
  notes: string[];
}

export interface FetchError {
  ok: false;
  failure: FetchFailure;
}

export type FetchOutcome = FetchSuccess | FetchError;

export const FETCH_TIMEOUT_MS = 15_000;
export const MAX_HTML_BYTES = 3_000_000;

export async function fetchPageHtml(
  url: string,
  fetcher: typeof fetch = fetch,
  timeoutMs = FETCH_TIMEOUT_MS,
): Promise<FetchOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const notes: string[] = [];

  try {
    const response = await fetcher(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      redirect: 'follow',
      signal: controller.signal,
      headers: { Accept: 'text/html,application/xhtml+xml' },
    });

    if (!response.ok) {
      return {
        ok: false,
        failure: {
          kind: 'http',
          message: `The server answered ${response.status} ${response.statusText}`.trim(),
          detail: 'A non-2xx response means there is no HTML to audit for this URL.',
        },
      };
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType && !/text\/html|application\/xhtml|text\/plain/i.test(contentType)) {
      return {
        ok: false,
        failure: {
          kind: 'not-html',
          message: `The response is "${contentType}", not HTML.`,
          detail: 'Only HTML documents can be audited. Use the paste or upload tab for other content.',
        },
      };
    }

    const html = await response.text();
    if (html.trim().length === 0) {
      return {
        ok: false,
        failure: {
          kind: 'empty',
          message: 'The response body was empty.',
          detail: 'The server returned no HTML, so no checks could run.',
        },
      };
    }

    const truncated = html.length > MAX_HTML_BYTES;
    const finalHtml = truncated ? html.slice(0, MAX_HTML_BYTES) : html;
    if (truncated) {
      notes.push(`HTML exceeded ${Math.round(MAX_HTML_BYTES / 1_000_000)} MB and was truncated before parsing.`);
    }
    if (response.redirected) {
      notes.push(`The request was redirected to ${response.url}.`);
    }
    notes.push('The HTML was retrieved directly by this browser tab, not by a crawler.');

    return {
      ok: true,
      html: finalHtml,
      finalUrl: response.url || url,
      status: response.status,
      bytes: new Blob([finalHtml]).size,
      notes,
    };
  } catch (error) {
    const aborted = controller.signal.aborted;
    if (import.meta.env.DEV) {
      console.debug('[seo-audit] fetch failed:', error);
    }

    const failure: FetchFailure = aborted
      ? {
          kind: 'timeout',
          message: `The request timed out after ${Math.round(timeoutMs / 1000)} seconds.`,
          detail: 'The server did not respond in time. Retry, or use the paste/upload tab.',
        }
      : {
          kind: 'cors-or-network',
          message: 'The browser could not read the page HTML.',
          detail:
            "This is almost always the site's CORS policy blocking a browser-side request, which a client-only app cannot bypass. Paste the page source or upload the saved .html file to audit it.",
        };

    return { ok: false, failure };
  } finally {
    clearTimeout(timer);
  }
}
