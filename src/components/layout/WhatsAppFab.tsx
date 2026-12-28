import { MessageCircle } from 'lucide-react';
import { WHATSAPP_PRESETS, buildWhatsAppUrl } from '@/config/contact';

/**
 * Floating WhatsApp CTA (brief §3, placement #8).
 * Mobile-safe: it sits above the safe area and never covers form controls,
 * because pages reserve bottom padding (`pb-24 md:pb-0`) where needed.
 */
export function WhatsAppFab() {
  const preset = WHATSAPP_PRESETS.auditResult;
  return (
    <a
      href={buildWhatsAppUrl(preset.message)}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-slate-950 shadow-lg transition hover:bg-[#1fbe5b] focus-visible:ring-4 focus-visible:ring-emerald-200 md:bottom-6 md:right-6"
      aria-label={`${preset.label} — opens WhatsApp chat`}
      data-testid="whatsapp-fab"
    >
      <MessageCircle className="h-5 w-5" aria-hidden />
      <span className="hidden sm:inline">{preset.label}</span>
    </a>
  );
}
