import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../components/ui';
import { AuditDashboard } from '../components/AuditDashboard';
import { AuditInputPanel } from '../components/AuditInputPanel';
import { LeadCaptureCard } from '../components/LeadCaptureCard';
import { useAudit } from '../hooks/useAudit';
import { downloadAuditPdf } from '../reports/pdf';

export function SeoAuditPage() {
  const { state, run, reset } = useAudit();
  const [exporting, setExporting] = useState(false);

  const handleDownload = async () => {
    if (!state.result) return;
    setExporting(true);
    try {
      downloadAuditPdf(state.result);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Tool 01</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">SEO Audit Pro</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Paste a URL, paste the HTML, or upload a saved page. You get a transparent on-page score, the evidence behind
          every check, and a branded PDF you can hand to a client. No signup, no crawl claims, no invented data.
        </p>
      </header>

      <AuditInputPanel
        state={state}
        onRun={(input) => {
          void run({
            source: input.source,
            pageUrl: input.pageUrl,
            html: input.html,
            fileName: input.fileName,
          });
        }}
        onReset={reset}
      />

      {state.phase === 'success' && state.result && (
        <section className="mt-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Audit result</h2>
            <Button onClick={() => void handleDownload()} disabled={exporting} data-testid="download-pdf">
              {exporting ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Download aria-hidden className="h-4 w-4" />}
              Download PDF report
            </Button>
          </div>

          <AuditDashboard result={state.result} />
          <LeadCaptureCard result={state.result} />
        </section>
      )}

      <section className="mt-10 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">How the score is calculated</h2>
        <p className="mt-2 text-sm text-slate-600">
          Eight weighted domains — metadata 20, headings 15, technical 20, indexability 15, images 10, internal links 10,
          structured data 5, social 5. A pass earns full weight, a review item half, a fail nothing, and a check that
          cannot run against your input is excluded from the denominator instead of being counted as a pass. That is why
          the report shows a coverage percentage next to the score.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Bands: 90+ Excellent · 80–89 Good · 60–79 Needs Improvement · 40–59 Poor · 0–39 Critical.
        </p>
      </section>
    </div>
  );
}


