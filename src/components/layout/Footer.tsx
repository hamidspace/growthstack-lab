import { Link } from 'react-router-dom';
import { Github, Linkedin, Mail } from 'lucide-react';
import { SITE } from '@/config/site';
import { WHATSAPP_DISPLAY, presetUrl } from '@/config/contact';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="container grid gap-8 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="text-sm font-semibold text-slate-900">{SITE.name}</p>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            {SITE.description} Built client-first on Firebase Hosting so every tool runs without a
            login, a database, or a paid API.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            {SITE.owner} — {SITE.ownerTitle}
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900">Tools</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-600">
            <li>
              <Link to="/tools/seo-audit" className="hover:text-brand-700">
                SEO Audit Pro
              </Link>
            </li>
            <li>
              <Link to="/tools" className="hover:text-brand-700">
                All tools (17 specified)
              </Link>
            </li>
            <li>
              <Link to="/tools/seo-audit/methodology" className="hover:text-brand-700">
                Scoring methodology
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900">Contact</p>
          <ul className="mt-2 space-y-2 text-sm text-slate-600">
            <li>
              <a
                href={presetUrl('hire')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-brand-700"
              >
                <Mail className="h-4 w-4" aria-hidden /> WhatsApp {WHATSAPP_DISPLAY}
              </a>
            </li>
            <li>
              <a
                href={SITE.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-brand-700"
              >
                <Github className="h-4 w-4" aria-hidden /> GitHub
              </a>
            </li>
            <li>
              <a
                href={SITE.personalSite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-brand-700"
              >
                <Linkedin className="h-4 w-4" aria-hidden /> Portfolio
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4">
        <p className="container text-xs text-slate-500">
          © {new Date().getFullYear()} {SITE.name}. Scores reflect on-page markup only — not rankings,
          traffic, or backlinks.
        </p>
        <p className="container mt-1 text-xs text-slate-500">
          <a href={SITE.baseUrl} className="hover:text-brand-700">
            {SITE.baseUrl.replace('https://', '')}
          </a>
          {SITE.baseUrlVerified ? ' · live' : ''} · deployed on Firebase Hosting
        </p>
      </div>
    </footer>
  );
}
