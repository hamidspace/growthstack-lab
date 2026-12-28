import { ClipboardCheck, Copy, Download, FileUp, Loader2, Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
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
  Stat,
  Textarea,
} from '../../../components/ui';
import { useSeo } from '../../../hooks/useSeo';
import { downloadTextFile, toCsv, todayStamp } from '../../../lib/download';
import { LeadCapturePanel } from '../../leads/components/LeadCapturePanel';
import { compareContent } from '../engines/compare';
import { splitPages } from '../services/split-pages';
import { fetchPageHtml, type FetchFailure } from '../../seo-audit/services/fetch-page';
import { normalizeUrl } from '../../seo-audit/services/input';
import type { ContentGapReport, Verdict } from '../types';

const FETCH_MESSAGES: Record<FetchFailure['kind'], string> = {
  'cors-or-network':
    'That site does not allow cross-origin reads. Open it, press Ctrl+U, copy the source and paste it instead — the comparison is identical.',
  http: 'The server returned an error status, so there is no HTML to compare.',
  timeout: 'The request timed out. Save the page as .html and upload it.',
  'not-html': 'That URL did not return HTML.',
  empty: 'The response was empty — likely a client-rendered app. Paste the rendered HTML instead.',
};

const VERDICT_TONE: Record<Verdict, 'success' | 'warning' | 'danger' | 'muted'> = {
  ahead: 'success',
  behind: 'warning',
  even: 'muted',
  info: 'muted',
};

const VERDICT_LABEL: Record<Verdict, string> = {
  ahead: 'Ahead',
  behind: 'Behind',
  even: 'Even',
  info: 'Info',
};

interface Competitor {
  id: string;
  label: string;
  html: string;
  url: string | null;
}

let counter = 0;
const nextId = (): string => {
  counter += 1;
  return `competitor-${counter}`;
};

export function ContentGapPage() {
  useSeo({
    title: 'Content Gap & Competitor Compare',
    description:
      'Compare your page against competitor pages on visible-text vocabulary, headings, metadata, schema and links — computed in your browser, with no paid keyword data claimed.',
    path: '/tools/content-gap',
  });

  const [yourUrl, setYourUrl] = useState('');
  const [yourHtml, setYourHtml] = useState('');
  const [yourLabel, setYourLabel] = useState<string | null>(null);
  const [competitorUrl, setCompetitorUrl] = useState('');
  const [competitorText, setCompetitorText] = useState('');
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [report, setReport] = useState<ContentGapReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const yourFile = useRef<HTMLInputElement | null>(null);
  const competitorFiles = useRef<HTMLInputElement | null>(null);

  const addCompetitorChunks = (chunks: string[], prefix: string) => {
    setCompetitors((current) => [
      ...current,
      ...chunks.map((html, index) => ({
        id: nextId(),
        label: chunks.length === 1 ? prefix : `${prefix} ${index + 1}`,
        html,
        url: null,
      })),
    ]);
  };

  const fetchYours = async () => {
    const validation = normalizeUrl(yourUrl);
    if (!validation.ok) {
      setError(validation.error ?? 'Enter a valid URL.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const outcome = await fetchPageHtml(validation.value);
      if (!outcome.ok) {
        setError(FETCH_MESSAGES[outcome.failure.kind]);
        return;
      }
      setYourHtml(outcome.html);
      setYourLabel(outcome.finalUrl);
      setNotice(`Loaded your page from ${outcome.finalUrl}.`);
    } finally {
      setBusy(false);
    }
  };

  const fetchCompetitor = async () => {
    const validation = normalizeUrl(competitorUrl);
    if (!validation.ok) {
      setError(validation.error ?? 'Enter a valid URL.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const outcome = await fetchPageHtml(validation.value);
      if (!outcome.ok) {
        setError(FETCH_MESSAGES[outcome.failure.kind]);
        return;
      }
      let label = outcome.finalUrl;
      try {
        label = new URL(outcome.finalUrl).hostname;
      } catch {
        /* keep the full URL as the label */
      }
      setCompetitors((current) => [...current, { id: nextId(), label, html: outcome.html, url: outcome.finalUrl }]);
      setCompetitorUrl('');
    } finally {
      setBusy(false);
    }
  };

  const addPastedCompetitors = () => {
    const split = splitPages(competitorText);
    if (split.error) {
      setError(split.error);
      return;
    }
    addCompetitorChunks(split.chunks, 'Pasted competitor');
    setCompetitorText('');
    setError(null);
    setNotice(`Added ${split.chunks.length} competitor page(s).`);
  };

  const handleCompetitorFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const accepted = Array.from(list).filter((file) => /\.html?$/i.test(file.name));
    if (accepted.length === 0) {
      setError('Upload saved .html or .htm files.');
      return;
    }
    const loaded = await Promise.all(accepted.map(async (file) => ({ name: file.name, html: await file.text() })));
    setCompetitors((current) => [
      ...current,
      ...loaded.map((file) => ({ id: nextId(), label: file.name.replace(/\.html?$/i, ''), html: file.html, url: null })),
    ]);
    setError(null);
    setNotice(`Added ${loaded.length} competitor file(s).`);
  };

  const handleRun = () => {
    if (!yourHtml.trim()) {
      setError('Load your own page first — by URL, paste or upload.');
      return;
    }
    if (competitors.length === 0) {
      setError('Add at least one competitor page to compare against.');
      return;
    }
    setError(null);
    setReport(
      compareContent(
        yourHtml,
        competitors.map((competitor) => ({ label: competitor.label, html: competitor.html, url: competitor.url })),
      ),
    );
  };

  const handleCsv = () => {
    if (!report) return;
    const rows: (string | number)[][] = [
      ['term', 'yours', 'competitor_total', 'competitor_pages'],
      ...report.gapTerms.map((entry) => [entry.term, entry.yours, entry.competitorTotal, entry.pageCount]),
    ];
    downloadTextFile(`content-gap-${todayStamp()}.csv`, toCsv(rows), 'text/csv');
  };

  const handleCopy = async () => {
    if (!report) return;
    const lines = report.gapTerms.map((entry) => `${entry.term} (${entry.competitorTotal}x across ${entry.pageCount} page(s))`);
    try {
      await navigator.clipboard.writeText([`Gap terms — coverage ${report.coveragePct}%`, ...lines].join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <Badge tone="info">Tool 05 · client-side</Badge>
      <h1 className="mt-3 text-2xl font-semibold text-slate-900 sm:text-3xl">Content Gap &amp; Competitor Compare</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        Compare your page with competitor pages on the things a page can actually prove: visible-text vocabulary, heading
        structure, metadata, schema types and link counts. No keyword database, no rankings, no invented search volume.
      </p>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>1 · Your page</CardTitle>
        </CardHeader>
        <CardBody className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input
              value={yourUrl}
              onChange={(event) => setYourUrl(event.target.value)}
              placeholder="https://yoursite.com/page"
              className="min-w-[240px] flex-1"
              aria-label="Your page URL"
              disabled={busy}
            />
            <Button onClick={() => void fetchYours()} disabled={busy} variant="secondary">
              {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}
              Fetch
            </Button>
            <Button variant="outline" onClick={() => yourFile.current?.click()}>
              <FileUp aria-hidden className="h-4 w-4" />
              Upload
            </Button>
            <input
              ref={yourFile}
              type="file"
              accept=".html,.htm,text/html"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setYourHtml(await file.text());
                setYourLabel(file.name);
              }}
            />
          </div>
          <Textarea
            value={yourHtml}
            onChange={(event) => {
              setYourHtml(event.target.value);
              setYourLabel('Pasted HTML');
            }}
            rows={6}
            placeholder="…or paste your page HTML here"
            aria-label="Your page HTML"
          />
          <p className="text-xs text-slate-500">
            {yourLabel ? `Loaded: ${yourLabel}` : 'No page loaded yet.'} Everything stays in the tab.
          </p>
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>2 · Competitor pages</CardTitle>
        </CardHeader>
        <CardBody className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input
              value={competitorUrl}
              onChange={(event) => setCompetitorUrl(event.target.value)}
              placeholder="https://competitor.com/page"
              className="min-w-[240px] flex-1"
              aria-label="Competitor page URL"
              disabled={busy}
            />
            <Button onClick={() => void fetchCompetitor()} disabled={busy} variant="secondary">
              <Plus aria-hidden className="h-4 w-4" />
              Add by URL
            </Button>
            <Button variant="outline" onClick={() => competitorFiles.current?.click()}>
              <FileUp aria-hidden className="h-4 w-4" />
              Upload files
            </Button>
            <input
              ref={competitorFiles}
              type="file"
              accept=".html,.htm,text/html"
              multiple
              className="hidden"
              onChange={(event) => void handleCompetitorFiles(event.target.files)}
            />
          </div>
          <div>
            <Label htmlFor="competitor-html">Or paste competitor HTML (separate pages with ---PAGE---)</Label>
            <Textarea
              id="competitor-html"
              value={competitorText}
              onChange={(event) => setCompetitorText(event.target.value)}
              rows={6}
              placeholder="<!doctype html> …&#10;---PAGE---&#10;<!doctype html> …"
            />
            <Button variant="outline" size="sm" className="mt-2" onClick={addPastedCompetitors}>
              <Plus aria-hidden className="h-4 w-4" />
              Add pasted page(s)
            </Button>
          </div>

          {competitors.length > 0 ? (
            <ul className="space-y-2">
              {competitors.map((competitor) => (
                <li
                  key={competitor.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate text-slate-700">
                    {competitor.label}
                    <span className="ml-2 text-xs text-slate-400">{Math.round(competitor.html.length / 1024)} KB</span>
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove ${competitor.label}`}
                    onClick={() => setCompetitors((current) => current.filter((item) => item.id !== competitor.id))}
                  >
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">No competitor page added yet.</p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleRun} data-testid="run-gap">
              Compare pages
            </Button>
            <span className="text-xs text-slate-500">{competitors.length} competitor page(s) queued.</span>
          </div>

          {notice ? <Alert tone="info">{notice}</Alert> : null}
          {error ? (
            <Alert tone="warning" title="Cannot compare yet">
              {error}
            </Alert>
          ) : null}
        </CardBody>
      </Card>

      {report ? (
        <>
          <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Vocabulary coverage" value={`${report.coveragePct}%`} hint="Competitor terms present on your page" />
            <Stat label="Gap terms" value={report.gapTerms.length} hint="Absent from your page, used repeatedly by them" />
            <Stat label="Their unique terms" value={report.uniqueCompetitorTerms} hint="Absent from your page at any frequency" />
            <Stat
              label="Word count"
              value={`${report.yours.wordCount} vs ${Math.round(
                report.competitors.reduce((sum, page) => sum + page.wordCount, 0) / report.competitors.length,
              )}`}
              hint="Yours vs competitor average"
            />
          </section>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Structure comparison</CardTitle>
            </CardHeader>
            <CardBody className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="pb-2 pr-3 font-medium">Metric</th>
                    <th className="pb-2 pr-3 font-medium">Yours</th>
                    <th className="pb-2 pr-3 font-medium">Them (avg)</th>
                    <th className="pb-2 pr-3 font-medium">Verdict</th>
                    <th className="pb-2 font-medium">Note</th>
                  </tr>
                </thead>
                <tbody className="align-top">
                  {report.rows.map((row) => (
                    <tr key={row.metric} className="border-t border-slate-100">
                      <td className="py-2 pr-3 font-medium text-slate-900">{row.metric}</td>
                      <td className="py-2 pr-3 text-slate-700">{row.yours}</td>
                      <td className="py-2 pr-3 text-slate-700">{row.competitors}</td>
                      <td className="py-2 pr-3">
                        <Badge tone={VERDICT_TONE[row.verdict]}>{VERDICT_LABEL[row.verdict]}</Badge>
                      </td>
                      <td className="py-2 text-slate-600">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Terms they use and you do not</CardTitle>
            </CardHeader>
            <CardBody className="overflow-x-auto">
              {report.gapTerms.length === 0 ? (
                <p className="text-sm text-slate-600">
                  No repeated competitor term is missing from your page. That does not mean the content is better —
                  check structure and depth above.
                </p>
              ) : (
                <>
                  <div className="mb-3 flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={handleCsv}>
                      <Download aria-hidden className="h-4 w-4" />
                      Export CSV
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => void handleCopy()}>
                      {copied ? <ClipboardCheck aria-hidden className="h-4 w-4" /> : <Copy aria-hidden className="h-4 w-4" />}
                      {copied ? 'Copied' : 'Copy list'}
                    </Button>
                  </div>
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="pb-2 pr-3 font-medium">Term</th>
                        <th className="pb-2 pr-3 font-medium">Theirs</th>
                        <th className="pb-2 pr-3 font-medium">Pages using it</th>
                        <th className="pb-2 font-medium">Yours</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.gapTerms.map((entry) => (
                        <tr key={entry.term} className="border-t border-slate-100">
                          <td className="py-2 pr-3 font-medium text-slate-900">{entry.term}</td>
                          <td className="py-2 pr-3 text-slate-700">{entry.competitorTotal}</td>
                          <td className="py-2 pr-3 text-slate-700">
                            {entry.pageCount}/{report.competitors.length}
                          </td>
                          <td className="py-2 text-slate-500">0</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </CardBody>
          </Card>

          {report.sharedTerms.length > 0 ? (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Shared vocabulary</CardTitle>
              </CardHeader>
              <CardBody>
                <div className="flex flex-wrap gap-2">
                  {report.sharedTerms.map((entry) => (
                    <Badge key={entry.term} tone="info">
                      {entry.term} · {entry.count}
                    </Badge>
                  ))}
                </div>
              </CardBody>
            </Card>
          ) : null}

          {report.yours.questionHeadings.length > 0 ? (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Question headings already on your page</CardTitle>
              </CardHeader>
              <CardBody>
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
                  {report.yours.questionHeadings.map((heading) => (
                    <li key={heading}>{heading}</li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ) : null}

          <Alert tone="neutral" title="What this comparison cannot tell you" className="mt-4">
            <ul className="list-disc space-y-1 pl-5">
              {report.limitations.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Alert>

          <div className="mt-6">
            <LeadCapturePanel source="general" context="content gap comparison" />
          </div>
        </>
      ) : null}
    </div>
  );
}
