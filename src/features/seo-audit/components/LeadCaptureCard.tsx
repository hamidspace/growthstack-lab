import { MessageCircle, ShieldCheck } from 'lucide-react';
import { WHATSAPP_DISPLAY, presetUrl } from '../../../config/contact';
import { Card, CardBody, CardHeader, CardTitle, LinkButton } from '../../../components/ui';
import type { AuditResult } from '../types';

/**
 * Lead flow (brief §12 + blueprint constraints):
 * - nothing is emailed automatically,
 * - nothing is written to a public Firestore collection,
 * - the CTA opens WhatsApp with a pre-filled, editable message.
 */
export function LeadCaptureCard({ result }: { result: AuditResult }) {
  const headline =
    result.score === null
      ? 'This page could not be scored'
      : `Your page scored ${result.score}/100 (${result.band})`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Want these findings fixed for you?</CardTitle>
      </CardHeader>
      <CardBody className="space-y-3">
        <p className="text-sm text-slate-600">
          {headline}. Send the summary on WhatsApp ({WHATSAPP_DISPLAY}) and you will get a short reply on what to change
          first. The message is pre-filled and editable — nothing is sent until you press send inside WhatsApp.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <LinkButton href={presetUrl('auditResult')} target="_blank" rel="noopener noreferrer" variant="whatsapp">
            <MessageCircle aria-hidden className="h-4 w-4" />
            Discuss my audit
          </LinkButton>
          <LinkButton href={presetUrl('pdfReport')} target="_blank" rel="noopener noreferrer" variant="outline">
            Ask about the PDF
          </LinkButton>
        </div>
        <p className="flex items-start gap-2 text-xs text-slate-500">
          <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          No email capture, no subscriber list, no storage of the URL you audited. The report exists in this browser tab
          only.
        </p>
      </CardBody>
    </Card>
  );
}
