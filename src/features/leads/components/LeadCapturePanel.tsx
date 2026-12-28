import { MessageCircle, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, CardBody, CardHeader, CardTitle, Input, Label, LinkButton, Textarea } from '../../../components/ui';
import { WHATSAPP_DISPLAY, presetUrl } from '../../../config/contact';
import { FIREBASE_WEB, leadStorageStatus } from '../../../config/firebase';
import { validateLead, type LeadSource } from '../schema';
import { submitLead } from '../submit';

interface LeadCapturePanelProps {
  source: LeadSource;
  /** Short machine-ish context, e.g. "3 pages rewritten". */
  context?: string;
}

const EMPTY_FORM = { name: '', email: '', website: '', message: '', consent: false };

export function LeadCapturePanel({ source, context }: LeadCapturePanelProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [failure, setFailure] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState('');

  const storage = leadStorageStatus();

  if (!FIREBASE_WEB.enabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Want a second pair of eyes on this?</CardTitle>
        </CardHeader>
        <CardBody className="space-y-3">
          <p className="text-sm text-slate-600">
            Direct form capture is {storage === 'missing-config' ? 'switched on but missing its Firebase config' : 'disabled on this deployment'},
            so this page cannot accept a submission — and it will not pretend to. Send the details over WhatsApp instead and
            you will get a reply from a person.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <LinkButton href={presetUrl('toolFeedback')} variant="whatsapp" target="_blank" rel="noreferrer">
              <MessageCircle aria-hidden className="h-4 w-4" />
              Message on WhatsApp
            </LinkButton>
            <span className="text-xs text-slate-500">{WHATSAPP_DISPLAY}</span>
          </div>
        </CardBody>
      </Card>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFailure(null);

    const candidate = {
      name: form.name,
      email: form.email,
      website: form.website,
      message: form.message,
      context,
      source,
      consent: form.consent,
    };

    const validation = validateLead(candidate);
    setErrors(validation.errors);
    if (!validation.ok || !validation.lead) return;

    setStatus('sending');
    setSentTo(validation.lead.email);
    const outcome = await submitLead(validation.lead);
    if (outcome.ok) {
      setStatus('sent');
      setForm(EMPTY_FORM);
      return;
    }
    setStatus('failed');
    setFailure(outcome.error ?? 'The submission failed.');
  };

  if (status === 'sent') {
    return (
      <Alert tone="success" title="Sent">
        Your details were written to the lead log. Expect a reply at {sentTo || 'the address you entered'} within one
        business day.
        <p className="mt-1 text-xs">
          Stored fields: name, email, optional website and message, source, consent and a timestamp. Nothing else.
        </p>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Ask a question about these results</CardTitle>
        <Badge tone="info">Stored securely</Badge>
      </CardHeader>
      <CardBody>
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="lead-name">Name</Label>
              <Input
                id="lead-name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                aria-invalid={Boolean(errors.name)}
                autoComplete="name"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-700">{errors.name}</p>}
            </div>
            <div>
              <Label htmlFor="lead-email">Email</Label>
              <Input
                id="lead-email"
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                aria-invalid={Boolean(errors.email)}
                autoComplete="email"
              />
              {errors.email && <p className="mt-1 text-xs text-rose-700">{errors.email}</p>}
            </div>
          </div>

          <div>
            <Label htmlFor="lead-website">Website (optional)</Label>
            <Input
              id="lead-website"
              value={form.website}
              onChange={(event) => setForm({ ...form, website: event.target.value })}
              placeholder="https://example.com"
            />
            {errors.website && <p className="mt-1 text-xs text-rose-700">{errors.website}</p>}
          </div>

          <div>
            <Label htmlFor="lead-message">What would you like reviewed? (optional)</Label>
            <Textarea
              id="lead-message"
              rows={3}
              value={form.message}
              onChange={(event) => setForm({ ...form, message: event.target.value })}
              maxLength={500}
            />
            {errors.message && <p className="mt-1 text-xs text-rose-700">{errors.message}</p>}
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-slate-300"
              checked={form.consent}
              onChange={(event) => setForm({ ...form, consent: event.target.checked })}
            />
            <span>
              I agree to be contacted about this request. The submitted fields are stored in Firestore and are not sold or
              shared.
            </span>
          </label>
          {errors.consent && <p className="text-xs text-rose-700">{errors.consent}</p>}

          {failure && <Alert tone="danger" title="Not sent">{failure}</Alert>}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={status === 'sending'}>
              <Send aria-hidden className="h-4 w-4" />
              {status === 'sending' ? 'Sending…' : 'Send'}
            </Button>
            <span className="text-xs text-slate-500">
              Validated in the browser and again by Firestore security rules before the write is accepted.
            </span>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
