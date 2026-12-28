/**
 * Central WhatsApp configuration.
 *
 * Brief §3: the number must live in ONE place. Never hardcode a number in a
 * component, PDF, or document. Both whatsapp.me links and the PDF report CTA
 * read from here.
 */
export const WHATSAPP_NUMBER = '923167417135';
export const WHATSAPP_DISPLAY = '+92 316 741 7135';
export const WHATSAPP_BASE_URL = `https://wa.me/${WHATSAPP_NUMBER}`;

export function buildWhatsAppUrl(message: string): string {
  return `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(message)}`;
}

export interface WhatsAppPreset {
  id: string;
  label: string;
  message: string;
}

/** Brief §3: the seven approved message variations. */
export const WHATSAPP_PRESETS: Record<string, WhatsAppPreset> = {
  hero: {
    id: 'hero',
    label: 'Chat on WhatsApp',
    message:
      'Hi Hamid, I found GrowthStack Lab and would like to talk about my marketing and SEO needs.',
  },
  auditResult: {
    id: 'auditResult',
    label: 'Discuss my audit',
    message:
      'Hi Hamid, I ran the free SEO Audit Pro report on my website and would like help fixing the issues it found.',
  },
  pdfReport: {
    id: 'pdfReport',
    label: 'Talk about my report',
    message:
      'Hi Hamid, I downloaded my SEO audit PDF and would like to discuss the priority fixes with you.',
  },
  fullReport: {
    id: 'fullReport',
    label: 'Request full report',
    message:
      'Hi Hamid, please send me the full SEO audit report and an action plan for my website.',
  },
  hire: {
    id: 'hire',
    label: 'Hire me',
    message: 'Hi Hamid, I would like to hire you for an SEO / growth marketing project.',
  },
  toolFeedback: {
    id: 'toolFeedback',
    label: 'Send feedback',
    message: 'Hi Hamid, I used a GrowthStack Lab tool and would like to share feedback.',
  },
  mvp: {
    id: 'mvp',
    label: 'Build a tool like this',
    message: 'Hi Hamid, I want a custom marketing tool built for my business.',
  },
};

export function presetUrl(presetId: keyof typeof WHATSAPP_PRESETS): string {
  const preset = WHATSAPP_PRESETS[presetId];
  return buildWhatsAppUrl(preset?.message ?? WHATSAPP_PRESETS.hero.message);
}
