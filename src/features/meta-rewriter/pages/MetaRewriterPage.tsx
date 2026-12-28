import { ClipboardCheck, Copy, Download, FileUp, Loader2, Sparkles } from 'lucide-react';
import { useRef, useState } from 'react';
import { Alert, Badge, Button, Card, CardBody, CardHeader, CardTitle, Input, Label, Stat, Textarea } from '../../../components/ui';
import { useSeo } from '../../../hooks/useSeo';
import { LeadCapturePanel } from '../../leads/components/LeadCapturePanel';
import { downloadTextFile, toCsv, todayStamp } from '../../../lib/download';
import { DEFAULT_OPTIONS, rewriteBatch, summarise } from '../engines/rewrite';
import { parseBatch, pagesFromFiles } from '../services/parse-batch';
import type { BatchRewriteResult, FieldRewrite, PageMetaInput, RewriteOptions } from '../types';

type Tone = 'success' | 'warning' | 'danger' | 'muted';

const STATUS_TONE: Record<FieldRewrite['status'], Tone> = {
  ok: 'success',
  'too-long': 'warning',
  'too-short': 'warning',
  missing: 'danger',
};

const STATUS_LABEL: Record<FieldRewrite['status'], string> = {
  ok: 'Within guidance',
  'too-long': 'Too long',
  'too-short': 'Too short',
  missing: 'Missing',
};

interface LoadedFile {
  name: string;
  html: string;
}

export function MetaRewriterPage() {
  useSeo({
    title: 'Bulk Meta Rewriter',
    description:
      'Rewrite title tags and meta descriptions for many pages at once. Deterministic, rule-based proposals with a stated character budget and a CSV export.',
    path: '/tools/meta-rewriter',
  });

  const [raw, setRaw] = useState('');
  const [files, setFiles] = useState<LoadedFile[]>([]);
  const [options, setOptions] = useState<RewriteOptions>(DEFAULT_OPTIONS);
  const [pages, setPages] = useState<PageMetaInput[]>([]);
  const [result, setResult] = useState<BatchRewriteResult | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);

  const setOption = <K extends keyof RewriteOptions>(key: K, value: RewriteOptions[K]) => {
    setOptions((current) => ({ ...current, [key]: value }));
  };

  const handleFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const loaded: LoadedFile[] = [];
    for (const file of Array.from(list)) {
      loaded.push({ name: file.name, html: await file.text() });
    }
    setFiles(loaded);
  };

  const handleRun = () => {
    setBusy(true);
    setError(null);
    setCopied(null);
    try {
      const parsed = files.length > 0 ? pagesFromFiles(files) : parseBatch(raw);
      setWarnings(parsed.warnings);
      if (parsed.error) {
        setError(parsed.error);
        setPages([]);
        setResult(null);
        return;
      }
      setPages(parsed.pages);
      setResult(rewriteBatch(parsed.pages, options));
    } finally {
      setBusy(false);
    }
  };

  const summary = result ? summarise(result) : null;

  const handleCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  const handleCsv = () => {
    if (!result) return;
    const rows: (string | number)[][] = [
      ['page', 'url', 'current_title', 'proposed_title', 'current_description', 'proposed_description', 'issues'],
      ...result.rewrites.map((item) => [
        item.label,
        item.url ?? '',
        item.title.current ?? '',
        item.title.proposed,
        item.description.current ?? '',
        item.description.proposed,
        item.issues.map((issue) => issue.message).join(' ; '),
      ]),
    ];
    downloadTextFile(`meta-rewrite-${todayStamp()}.csv`, toCsv(rows), 'text/csv');
  };

  const handleJson = () => {
    if (!result) return;
    const payload = {
      generatedAt: new Date().toISOString(),
      options,
      pages: result.rewrites.map((item) => ({
        label: item.label,
        url: item.url,
        title: { current: item.title.current, proposed: item.title.proposed, status: item.title.status },
        description: {
          current: item.description.current,
          proposed: item.description.proposed,
          status: item.description.status,
        },
        issues: item.issues.map((issue) => issue.message),
      })),
    };
    downloadTextFile(`meta-rewrite-${todayStamp()}.json`, JSON.stringify(payload, null, 2), 'application/json');
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Tool 02</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">Bulk Meta Rewriter</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Drop in the saved HTML of several pages and get proposed title tags and meta descriptions for each one, with
          the character budget, the reason for every change and a CSV you can hand to a developer. The proposals are
          rule-based — no language model, no invented copy.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>1 · Add pages</CardTitle>
        </CardHeader>
        <CardBody className="space-y-4">
          <div>
            <Label htmlFor="batch-html">Paste page HTML</Label>
            <Textarea
              id="batch-html"
              rows={8}
              value={raw}
              onChange={(event) => setRaw(event.target.value)}
              placeholder={'<!doctype html>… first page …\n---PAGE---\n<!doctype html>… second page …'}
              spellCheck={false}
            />
            <p className="mt-1 text-xs text-slate-500">
              Separate pages with a line containing <code className="rounded bg-slate-100 px-1">---PAGE---</code>. Consecutive{' '}
              <code className="rounded bg-slate-100 px-1">&lt;!doctype html&gt;</code> documents are also split
              automatically.
            </p>
          </div>

          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" onClick={() => fileInput.current?.click()}>
                <FileUp aria-hidden className="h-4 w-4" />
                Choose .html files
              </Button>
              <span className="text-xs text-slate-500">
                {files.length > 0
                  ? `${files.length} file${files.length === 1 ? '' : 's'} loaded: ${files.map((file) => file.name).join(', ')}`
                  : 'One file = one page. Files are read in this tab and never uploaded.'}
              </span>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept=".html,.htm,.xhtml,text/html"
              multiple
              className="hidden"
              onChange={(event) => void handleFiles(event.target.files)}
            />
          </div>
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>2 · Set the rewriting rules</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="brand">Brand suffix</Label>
              <Input
                id="brand"
                value={options.brand}
                onChange={(event) => setOption('brand', event.target.value)}
                placeholder="GrowthStack Lab"
              />
            </div>
            <div>
              <Label htmlFor="keyword">Primary keyword</Label>
              <Input
                id="keyword"
                value={options.primaryKeyword}
                onChange={(event) => setOption('primaryKeyword', event.target.value)}
                placeholder="seo audit tool"
              />
            </div>
            <div>
              <Label htmlFor="separator">Separator</Label>
              <Input
                id="separator"
                value={options.separator}
                onChange={(event) => setOption('separator', event.target.value)}
                placeholder=" | "
              />
            </div>
            <div>
              <Label htmlFor="cta">Call to action appended to short descriptions</Label>
              <Input
                id="cta"
                value={options.callToAction}
                onChange={(event) => setOption('callToAction', event.target.value)}
                placeholder=" Learn more."
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="max-title">Max title</Label>
                <Input
                  id="max-title"
                  type="number"
                  min={20}
                  max={90}
                  value={options.maxTitle}
                  onChange={(event) => setOption('maxTitle', Number(event.target.value) || DEFAULT_OPTIONS.maxTitle)}
                />
              </div>
              <div>
                <Label htmlFor="min-title">Min title</Label>
                <Input
                  id="min-title"
                  type="number"
                  min={5}
                  max={40}
                  value={options.minTitle}
                  onChange={(event) => setOption('minTitle', Number(event.target.value) || DEFAULT_OPTIONS.minTitle)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="max-desc">Max description</Label>
                <Input
                  id="max-desc"
                  type="number"
                  min={80}
                  max={320}
                  value={options.maxDescription}
                  onChange={(event) =>
                    setOption('maxDescription', Number(event.target.value) || DEFAULT_OPTIONS.maxDescription)
                  }
                />
              </div>
              <div>
                <Label htmlFor="min-desc">Min description</Label>
                <Input
                  id="min-desc"
                  type="number"
                  min={20}
                  max={160}
                  value={options.minDescription}
                  onChange={(event) =>
                    setOption('minDescription', Number(event.target.value) || DEFAULT_OPTIONS.minDescription)
                  }
                />
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={handleRun} disabled={busy} data-testid="run-rewrite">
              {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Sparkles aria-hidden className="h-4 w-4" />}
              Rewrite meta
            </Button>
            <span className="text-xs text-slate-500">
              Length limits are display guidance, not ranking thresholds — Google may rewrite either tag.
            </span>
          </div>
        </CardBody>
      </Card>

      {error && (
        <Alert tone="danger" title="Nothing to rewrite" className="mt-4">
          {error}
        </Alert>
      )}

      {warnings.length > 0 && (
        <Alert tone="warning" title={`${warnings.length} note${warnings.length === 1 ? '' : 's'} on the input`} className="mt-4">
          <ul className="list-disc space-y-1 pl-4">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Alert>
      )}

      {result && summary && (
        <section className="mt-6 space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat label="Pages read" value={summary.pages} hint={`${pages.length} parsed`} />
            <Stat label="Titles changed" value={summary.titlesChanged} />
            <Stat label="Descriptions changed" value={summary.descriptionsChanged} />
            <Stat label="Pages with issues" value={summary.pagesWithIssues} hint={`${summary.duplicateGroups} duplicate group(s)`} />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={handleCsv}>
              <Download aria-hidden className="h-4 w-4" />
              Export CSV
            </Button>
            <Button variant="outline" onClick={handleJson}>
              <Download aria-hidden className="h-4 w-4" />
              Export JSON
            </Button>
            {copied && (
              <Badge tone="success">
                <ClipboardCheck aria-hidden className="h-3.5 w-3.5" />
                {copied} copied
              </Badge>
            )}
          </div>

          {result.duplicates.length > 0 && (
            <Alert tone="warning" title="Duplicate meta across pages">
              <ul className="list-disc space-y-1 pl-4">
                {result.duplicates.map((group) => (
                  <li key={`${group.field}-${group.value}`}>
                    {group.field === 'title' ? 'Title' : 'Description'} repeated on {group.pageIds.length} pages: “
                    {group.value}”
                  </li>
                ))}
              </ul>
            </Alert>
          )}

          <div className="space-y-3">
            {result.rewrites.map((item) => (
              <Card key={item.id}>
                <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{item.label}</CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={STATUS_TONE[item.title.status]}>Title: {STATUS_LABEL[item.title.status]}</Badge>
                    <Badge tone={STATUS_TONE[item.description.status]}>
                      Description: {STATUS_LABEL[item.description.status]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardBody className="space-y-4">
                  {item.url && (
                    <p className="truncate text-xs text-slate-500">
                      canonical: <span className="font-mono">{item.url}</span>
                    </p>
                  )}

                  {(['title', 'description'] as const).map((field) => {
                    const rewrite = field === 'title' ? item.title : item.description;
                    const label = field === 'title' ? 'Title tag' : 'Meta description';
                    return (
                      <div key={field} className="rounded-lg border border-slate-200 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500">
                              {rewrite.length} / {field === 'title' ? options.maxTitle : options.maxDescription} chars
                            </span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => void handleCopy(`${item.label} ${field}`, rewrite.proposed)}
                            >
                              <Copy aria-hidden className="h-3.5 w-3.5" />
                              Copy
                            </Button>
                          </div>
                        </div>
                        <p className="mt-2 text-sm text-slate-500">
                          <span className="font-medium text-slate-600">Now:</span>{' '}
                          {rewrite.current ?? <span className="italic">nothing set</span>}
                        </p>
                        <p className="mt-1 text-sm text-slate-900">
                          <span className="font-medium text-slate-600">Proposed:</span>{' '}
                          {rewrite.proposed || <span className="italic text-rose-700">needs manual copy</span>}
                        </p>
                        {rewrite.notes.length > 0 && (
                          <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-slate-500">
                            {rewrite.notes.map((note) => (
                              <li key={note}>{note}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}

                  {item.issues.length > 0 && (
                    <ul className="space-y-1 text-xs">
                      {item.issues.map((issue) => (
                        <li key={`${issue.field}-${issue.message}`} className="flex items-start gap-2 text-slate-600">
                          <Badge tone={issue.severity === 'high' ? 'danger' : issue.severity === 'medium' ? 'warning' : 'muted'}>
                            {issue.severity}
                          </Badge>
                          <span>{issue.message}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">What this tool will not do</h2>
        <ul className="mt-2 space-y-1 text-sm text-slate-600">
          <li>It does not crawl your site or fetch live URLs — you supply the HTML, so nothing is guessed.</li>
          <li>It does not predict click-through rate, rankings or snippet pixels; it counts characters.</li>
          <li>It does not invent claims about your business: every proposal reuses your keyword, H1, brand and existing copy.</li>
          <li>It does not write anything back to your CMS. You copy the results or export the CSV.</li>
        </ul>
      </section>

      <section className="mt-6">
        <LeadCapturePanel source="meta-rewriter" />
      </section>
    </div>
  );
}
