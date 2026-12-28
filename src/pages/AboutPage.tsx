import { ExternalLink, Github, MessageCircle } from 'lucide-react';
import { Card, CardBody, CardHeader, CardTitle, LinkButton } from '../components/ui';
import { SITE } from '../config/site';
import { WHATSAPP_DISPLAY, presetUrl } from '../config/contact';

export function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">About</h1>
      <p className="mt-3 text-sm text-slate-600">
        GrowthStack Lab is built by {SITE.owner}, {SITE.ownerTitle.toLowerCase()}. The tools exist because most free
        marketing checkers either hide their method, invent data, or harvest your URL and email before showing you
        anything.
      </p>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Principles</CardTitle>
        </CardHeader>
        <CardBody>
          <ul className="space-y-3 text-sm text-slate-600">
            <li>
              <span className="font-medium text-slate-900">Show the method.</span> Every score is traceable to a
              documented rule with a stated weight.
            </li>
            <li>
              <span className="font-medium text-slate-900">Never invent data.</span> If a check cannot run, it is
              reported as not tested. Nothing is presented as a crawl, a ranking position or a performance score unless
              it was actually measured.
            </li>
            <li>
              <span className="font-medium text-slate-900">Keep data where it belongs.</span> Audits run in your browser.
              There is no audit database, no account, and no stored URL.
            </li>
          </ul>
        </CardBody>
      </Card>

      <div className="mt-6 flex flex-wrap gap-3">
        <LinkButton href={presetUrl('hire')} variant="whatsapp" target="_blank" rel="noopener noreferrer">
          <MessageCircle aria-hidden className="h-4 w-4" />
          WhatsApp {WHATSAPP_DISPLAY}
        </LinkButton>
        <LinkButton href={SITE.github} variant="outline" target="_blank" rel="noopener noreferrer">
          <Github aria-hidden className="h-4 w-4" />
          GitHub
        </LinkButton>
        <LinkButton href={SITE.personalSite} variant="ghost" target="_blank" rel="noopener noreferrer">
          <ExternalLink aria-hidden className="h-4 w-4" />
          Portfolio
        </LinkButton>
      </div>
    </div>
  );
}


