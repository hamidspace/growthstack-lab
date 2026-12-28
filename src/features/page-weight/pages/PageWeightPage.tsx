import { ClipboardCheck, Copy, Download, FileUp, Loader2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Progress,
  Stat,
  Textarea,
} from '../../../components/ui';
import { useSeo } from '../../../hooks/useSeo';
import { downloadTextFile, toCsv, todayStamp } from '../../../lib/download';
import { LeadCapturePanel } from '../../leads/components/LeadCapturePanel';
import { analyseMarkup } from '../engines/analyse';
import { fetchPageHtml, type FetchFailure } from '../../seo-audit/services/fetch-page';
import { normalizeUrl } from '../../seo-audit/services/input';
import type { CheckStatus, MarkupReport } from '../types';

const STATUS_TONE: Record<CheckStatus, 'success' | 'warning' | 'danger'> = {
  pass: 'success',
  warn: 'warning',
  fail: 'danger',
};

const STATUS_LABEL: Record<CheckStatus, string> = {
  pass: 'Pass',
  warn: 'Watch',
  fail: 'Fix',
};

const FETCH_MESSAGES: Record<FetchFailure['kind'], string> = {
  'cors-or-network':
    'The browser could not read that URL — the site does not allow cross-origin requests. Copy the page source (Ctrl+U) and paste it below; the analysis is identical.',
  http: 'The server returned an error status, so there is no HTML to inspect.',
  timeout: 'The request took too long. Save the page and upload the .html file instead.',
  'not-html': 'That URL did not return HTML.',
  empty: 'The response was empty — many single-page apps render only in the browser. Paste the rendered HTML instead.',
};

const kb = (bytes: number): string => `${Math.round((bytes / 1024) * 10) / 10} KB`;

export function PageWeightPage() {
  useSeo({
    title: 'Delivery & Page Weight Check',
    description:
      'Inspect HTML weight, render-blocking resources, third-party origins and image stability — in your browser, without calling a paid performance API.',
    path: '/tools/page-weight',
  });

  const [url, setUrl] = useState('');
  const [html, setHtml] = useState('');
  const [report, setReport] = useState<MarkupReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement | null>(null);

  const counts = useMemo(() => {
    if (!report) return null;
    return report.checks.reduce(
      (accumulator, check) => {
        accumulator[check.status] += 1;
        return accumulator;
      },
      { pass: 0, warn: 0, fail: 0 } as Record<CheckStatus, number>,
    );
  }, [report]);

  const runAnalysis = (sourceHtml: string, sourceUrl: string | null) => {
    if (sourceHtml.trim().length === 0) {
      setError('Paste the page HTML or upload the saved .html file first.');
      return;
    }
    setError(null);
    setReport(analyseMarkup(sourceHtml, sourceUrl));
  };

  const handleFetch = async () => {
    const validation = normalizeUrl(url);
    if (!validation.ok) {
      setError(validation.error ?? 'Enter a valid URL.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(validation.warnings.length > 0 ? validation.warnings.join(' ') : null);
    try {
      const outcome = await fetchPageHtml(validation.value);
      if (!outcome.ok) {
        setReport(null);
        setError(FETCH_MESSAGES[outcome.failure.kind]);
        return;
      }
      setHtml(outcome.html);
      runAnalysis(outcome.html, outcome.finalUrl);
    } finally {
      setBusy(false);
    }
  };

  const handleFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const file = list[0];
    if (!/\.html?$/i.test(file.name)) {
      setError('Upload a saved .html or .htm file.');
      return;
    }
    const text = await file.text();
    setHtml(text);
    setNotice(`Loaded ${file.name} (${kb(new Blob([text]).size)}).`);
    runAnalysis(text, null);
  };

  const handleCopy = async () => {
    if (!report) return;
    const lines = report.checks.map((check) => `${STATUS_LABEL[check.status]} · ${check.label} — ${check.evidence}`);
    try {
      await navigator.clipboard.writeText(
        [`Markup health: ${report.score}/100 (${report.url ?? 'pasted HTML'})`, ...lines].join('\n'),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCsv = () => {
    if (!report) return;
    const rows: (string | number)[][] = [
      ['check', 'status', 'weight', 'scored', 'evidence', 'recommendation'],
      ...report.checks.map((check) => [
        check.label,
        check.status,
        check.weight,
        check.scored ? 'yes' : 'no',
        check.evidence,
        check.recommendation,
      ]),
    ];
    downloadTextFile(`page-weight-${todayStamp()}.csv`, toCsv(rows), 'text/csv');
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <Badge tone="info">Tool 04 · client-side</Badge>
      <h1 className="mt-3 text-2xl font-semibold text-slate-900 sm:text-3xl">Delivery &amp; Page Weight Check</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        A markup-level view of what makes a page expensive to load: HTML bytes, inline script and CSS, render-blocking
        resources, third-party origins and image stability. It runs entirely in your browser and never calls a paid
        performance API — and it never claims to be a Core Web Vitals score.
      </p>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Inspect a page</CardTitle>
        </CardHeader>
        <CardBody className="space-y-4">
          <div>
            <Label htmlFor="weight-url">Page URL (optional — fetching can be blocked by CORS)</Label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="weight-url"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://example.com/pricing"
                className="min-w-[240px] flex-1"
                disabled={busy}
              />
              <Button onClick={handleFetch} disabled={busy} data-testid="fetch-weight">
                {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}
                Fetch &amp; analyse
              </Button>
            </div>
          </div>

          <div>
            <Label htmlFor="weight-html">Or paste the HTML (Ctrl+U → copy all)</Label>
            <Textarea
              id="weight-html"
              value={html}
              onChange={(event) => setHtml(event.target.value)}
              rows={8}
              placeholder="<!doctype html> …"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={() => runAnalysis(html, null)} data-testid="run-weight">
                Check markup
              </Button>
              <Button variant="outline" onClick={() => fileInput.current?.click()}>
                <FileUp aria-hidden className="h-4 w-4" />
                Upload .html
              </Button>
              <input
                ref={fileInput}
                type="file"
                accept=".html,.htm,text/html"
                className="hidden"
                onChange={(event) => void handleFiles(event.target.files)}
              />
              <span className="text-xs text-slate-500">Nothing you paste or upload leaves the tab.</span>
            </div>
          </div>

          {notice ? <Alert tone="info">{notice}</Alert> : null}
          {error ? (
            <Alert tone="warning" title="Nothing analysed yet">
              {error}
            </Alert>
          ) : null}
        </CardBody>
      </Card>

      {report ? (
        <>
          <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Markup health" value={`${report.score}/100`} hint={`${report.scoredWeight} weighted points scored`} />
            <Stat label="HTML bytes" value={kb(report.htmlBytes)} hint={`${report.domNodes} DOM elements`} />
            <Stat
              label="Render-blocking"
              value={`${report.renderBlockingScripts + report.renderBlockingStyles}`}
              hint={`${report.renderBlockingScripts} script(s), ${report.renderBlockingStyles} stylesheet(s)`}
            />
            <Stat
              label="Third-party origins"
              value={report.thirdPartyOrigins.length}
              hint={report.url ? 'Compared against the page host' : 'Needs a URL to classify'}
            />
          </section>

          <Card className="mt-4">
            <CardBody>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-900">Weighted markup health</p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge tone="success">{counts?.pass ?? 0} pass</Badge>
                  <Badge tone="warning">{counts?.warn ?? 0} watch</Badge>
                  <Badge tone="danger">{counts?.fail ?? 0} fix</Badge>
                </div>
              </div>
              <Progress value={report.score} className="mt-3" />
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={handleCsv}>
                  <Download aria-hidden className="h-4 w-4" />
                  Export CSV
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void handleCopy()}>
                  {copied ? <ClipboardCheck aria-hidden className="h-4 w-4" /> : <Copy aria-hidden className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy findings'}
                </Button>
              </div>
            </CardBody>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Checks</CardTitle>
            </CardHeader>
            <CardBody className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="pb-2 pr-3 font-medium">Check</th>
                    <th className="pb-2 pr-3 font-medium">Status</th>
                    <th className="pb-2 pr-3 font-medium">Evidence</th>
                    <th className="pb-2 font-medium">Recommendation</th>
                  </tr>
                </thead>
                <tbody className="align-top">
                  {report.checks.map((check) => (
                    <tr key={check.id} className="border-t border-slate-100">
                      <td className="py-2 pr-3 font-medium text-slate-900">
                        {check.label}
                        {check.scored ? null : <span className="ml-2 text-xs font-normal text-slate-400">not scored</span>}
                      </td>
                      <td className="py-2 pr-3">
                        <Badge tone={STATUS_TONE[check.status]}>{STATUS_LABEL[check.status]}</Badge>
                      </td>
                      <td className="py-2 pr-3 text-slate-600">{check.evidence}</td>
                      <td className="py-2 text-slate-600">{check.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>

          {report.thirdPartyOrigins.length > 0 ? (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Origins referenced in the markup</CardTitle>
              </CardHeader>
              <CardBody>
                <ul className="grid gap-1 text-sm text-slate-600 sm:grid-cols-2">
                  {report.origins.map((origin) => (
                    <li key={origin} className="truncate">
                      {origin}
                      {report.thirdPartyOrigins.includes(origin) ? (
                        <Badge tone="warning" className="ml-2">
                          third-party
                        </Badge>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ) : null}

          <Alert tone="neutral" title="What this check cannot tell you" className="mt-4">
            <ul className="list-disc space-y-1 pl-5">
              {report.limitations.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Alert>

          <div className="mt-6">
            <LeadCapturePanel source="general" context="page-weight check" />
          </div>
        </>
      ) : null}
    </div>
  );
}
