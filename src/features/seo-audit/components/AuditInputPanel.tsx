import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, FileUp, Link2, Loader2, Play, RotateCcw, ShieldCheck } from 'lucide-react';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Input, Label, Progress, Textarea } from '../../../components/ui';
import { isSafeHtmlFileName, normalizeUrl, validateHtmlInput } from '../services/input';
import type { AuditSource } from '../types';
import type { AuditFailure, AuditState } from '../hooks/useAudit';

// The three inputs are validated per tab in `submit()` using the pure helpers in
// services/input.ts, so this schema only declares the shape RHF should track.
const formSchema = z.object({
  url: z.string(),
  html: z.string(),
  fileName: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

const TABS: { id: AuditSource; label: string; icon: typeof Link2; hint: string }[] = [
  { id: 'url', label: 'Live URL', icon: Link2, hint: 'Fetches the HTML in your browser' },
  { id: 'paste', label: 'Paste HTML', icon: ShieldCheck, hint: 'Nothing leaves this tab' },
  { id: 'upload', label: 'Upload file', icon: FileUp, hint: 'Saved .html file, parsed locally' },
];

export interface AuditInputPanelProps {
  state: AuditState;
  onRun: (values: { source: AuditSource; pageUrl?: string; html?: string; fileName?: string }) => void;
  onReset: () => void;
}

export function AuditInputPanel({ state, onRun, onReset }: AuditInputPanelProps) {
  const [tab, setTab] = useState<AuditSource>('url');
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [fileNote, setFileNote] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { register, getValues, setValue, formState } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { url: '', html: '', fileName: '' },
    mode: 'onSubmit',
  });

  const busy = state.phase === 'running';

  const handleFile = async (file: File | undefined) => {
    setErrors([]);
    setWarnings([]);
    setFileNote(null);
    if (!file) return;

    if (!isSafeHtmlFileName(file.name)) {
      setErrors(['Only .html, .htm or .xhtml files can be audited. Save the page source first.']);
      return;
    }
    if (file.size > 5_000_000) {
      setErrors(['That file is larger than 5 MB. Save a trimmed copy of the page source and retry.']);
      return;
    }

    const text = await file.text();
    setValue('html', text, { shouldDirty: true });
    setValue('fileName', file.name, { shouldDirty: true });
    setFileNote(`${file.name} · ${Math.round(file.size / 1024)} KB loaded, ${text.split('\n').length} lines`);
  };

  const submit = () => {
    setErrors([]);
    setWarnings([]);
    const values = getValues();

    if (tab === 'url') {
      const check = normalizeUrl(values.url);
      if (!check.ok) {
        setErrors([check.error ?? 'Invalid URL']);
        return;
      }
      setWarnings(check.warnings);
      onRun({ source: 'url', pageUrl: check.value });
      return;
    }

    const check = validateHtmlInput(values.html);
    if (!check.ok) {
      setErrors([check.error ?? 'Invalid HTML input']);
      return;
    }
    setWarnings(check.warnings);
    onRun({
      source: tab,
      html: check.value,
      pageUrl: tab === 'paste' && values.url.trim() ? normalizeUrl(values.url).value : undefined,
      fileName: tab === 'upload' ? values.fileName || 'uploaded.html' : undefined,
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Start an audit</CardTitle>
          <p className="mt-1 text-xs text-slate-500">
            One page per audit. Every check runs on the markup you provide.
          </p>
        </div>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="tablist" aria-label="Audit source">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(item.id);
                  setErrors([]);
                  setWarnings([]);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  active ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon aria-hidden className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardBody className="space-y-4">
        <p className="text-xs text-slate-500">{TABS.find((item) => item.id === tab)?.hint}</p>

        {tab === 'url' && (
          <div>
            <Label htmlFor="audit-url">Page URL</Label>
            <Input
              id="audit-url"
              inputMode="url"
              placeholder="https://example.com/services/seo"
              disabled={busy}
              {...register('url')}
            />
          </div>
        )}

        {tab !== 'url' && (
          <div className="space-y-4">
            {tab === 'upload' ? (
              <div>
                <Label htmlFor="audit-file">HTML file</Label>
                <input
                  id="audit-file"
                  ref={fileRef}
                  type="file"
                  accept=".html,.htm,.xhtml,text/html"
                  disabled={busy}
                  onChange={(event) => {
                    void handleFile(event.target.files?.[0]);
                  }}
                  className="block w-full cursor-pointer rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-6 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-700 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:border-brand-500"
                />
                {fileNote && <p className="mt-1 text-xs text-emerald-700">{fileNote}</p>}
              </div>
            ) : (
              <div>
                <Label htmlFor="audit-html">Page HTML</Label>
                <Textarea
                  id="audit-html"
                  rows={10}
                  placeholder="View source (Ctrl+U) → select all → paste here"
                  disabled={busy}
                  {...register('html')}
                />
              </div>
            )}

            <div>
              <Label htmlFor="audit-base-url">
                Page URL <span className="font-normal text-slate-400">(optional, resolves relative links)</span>
              </Label>
              <Input
                id="audit-base-url"
                inputMode="url"
                placeholder="https://example.com/services/seo"
                disabled={busy}
                {...register('url')}
              />
            </div>
          </div>
        )}

        {errors.map((message) => (
          <Alert key={message} tone="danger" title="Cannot start this audit">
            <span className="flex items-start gap-2">
              <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{message}</span>
            </span>
          </Alert>
        ))}

        {warnings.map((message) => (
          <p key={message} className="text-xs text-amber-700">
            {message}
          </p>
        ))}

        {busy && (
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-sm text-slate-700">
              <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
              {state.step}
            </p>
            <Progress value={65} className="animate-pulse" />
          </div>
        )}

        {state.phase === 'error' && state.failure && <FailureBox failure={state.failure} />}

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={submit} disabled={busy || formState.isSubmitting} data-testid="run-audit">
            {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Play aria-hidden className="h-4 w-4" />}
            {busy ? 'Auditing…' : 'Run audit'}
          </Button>
          {(state.phase === 'success' || state.phase === 'error') && (
            <Button variant="ghost" onClick={onReset} data-testid="reset-audit">
              <RotateCcw aria-hidden className="h-4 w-4" />
              Start over
            </Button>
          )}
          <p className="text-xs text-slate-500">
            No account, no tracking pixel, no HTML stored on a server. Live URL mode fetches the raw HTML in your browser — for JavaScript-rendered (SPA) sites, use Paste HTML with the rendered source to avoid under-scoring.
          </p>
        </div>
      </CardBody>
    </Card>
  );
}

function FailureBox({ failure }: { failure: AuditFailure }) {
  const isCors = /CORS|could not read/i.test(`${failure.message} ${failure.detail ?? ''}`);
  return (
    <Alert tone={isCors ? 'warning' : 'danger'} title={failure.message}>
      <div className="space-y-2">
        {failure.detail && <p>{failure.detail}</p>}
        {isCors && (
          <p className="text-xs">
            Fix in one step: open the page, press <kbd className="rounded border px-1">Ctrl</kbd>+
            <kbd className="rounded border px-1">U</kbd>, copy all, and paste it into the “Paste HTML” tab — the
            findings are identical.
          </p>
        )}
      </div>
    </Alert>
  );
}
