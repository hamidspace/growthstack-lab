import type { CheckStatus, MarkupReport, ResourceCounts, WeightCheck } from '../types';

const KB = 1024;

const byteLength = (text: string): number => {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).length;
  return text.length;
};

const round1 = (value: number): number => Math.round(value * 10) / 10;

const statusValue: Record<CheckStatus, number> = { pass: 1, warn: 0.5, fail: 0 };

function hostOf(raw: string | null, base: string | null): string | null {
  const value = (raw ?? '').trim();
  if (!value) return null;
  try {
    const parsed = new URL(value, base ?? undefined);
    if (!/^https?:$/.test(parsed.protocol)) return null;
    return parsed.hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Inspects the delivered markup only. Scripts are never executed and
 * sub-resources are never downloaded — DOMParser detaches the document.
 */
export function analyseMarkup(html: string, pageUrl?: string | null): MarkupReport {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const base = pageUrl ?? null;
  const internalHost = hostOf(pageUrl ?? null, null);

  const htmlBytes = byteLength(html);
  const domNodes = doc.querySelectorAll('*').length;

  let inlineScriptBytes = 0;
  let inlineStyleBytes = 0;
  let renderBlockingScripts = 0;
  const origins = new Set<string>();

  const scripts = Array.from(doc.querySelectorAll('script'));
  scripts.forEach((script) => {
    const src = script.getAttribute('src');
    if (src && src.trim().length > 0) {
      const blocking = !script.hasAttribute('async') && !script.hasAttribute('defer') && script.getAttribute('type') !== 'module';
      if (blocking) renderBlockingScripts += 1;
      const host = hostOf(src, base);
      if (host) origins.add(host);
      return;
    }
    inlineScriptBytes += byteLength(script.textContent ?? '');
  });

  const styleBlocks = Array.from(doc.querySelectorAll('style'));
  styleBlocks.forEach((block) => {
    inlineStyleBytes += byteLength(block.textContent ?? '');
  });
  Array.from(doc.querySelectorAll('[style]')).forEach((element) => {
    inlineStyleBytes += byteLength(element.getAttribute('style') ?? '');
  });

  let stylesheets = 0;
  let renderBlockingStyles = 0;
  let preconnects = 0;
  let dnsPrefetch = 0;
  let fontPreloads = 0;

  Array.from(doc.querySelectorAll('link')).forEach((link) => {
    const rel = (link.getAttribute('rel') ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    const href = link.getAttribute('href');
    if (rel.includes('stylesheet')) {
      stylesheets += 1;
      const media = (link.getAttribute('media') ?? '').toLowerCase();
      const nonBlocking = media === 'print' || link.hasAttribute('disabled');
      if (!nonBlocking) renderBlockingStyles += 1;
    }
    if (rel.includes('preconnect')) preconnects += 1;
    if (rel.includes('dns-prefetch')) dnsPrefetch += 1;
    if (rel.includes('preload') && (link.getAttribute('as') ?? '').toLowerCase() === 'font') fontPreloads += 1;
    if (href) {
      const host = hostOf(href, base);
      if (host) origins.add(host);
    }
  });

  const images = Array.from(doc.querySelectorAll('img'));
  let imagesLazy = 0;
  let imagesWithoutDimensions = 0;
  images.forEach((image) => {
    if ((image.getAttribute('loading') ?? '').toLowerCase() === 'lazy') imagesLazy += 1;
    const hasWidth = Boolean((image.getAttribute('width') ?? '').trim());
    const hasHeight = Boolean((image.getAttribute('height') ?? '').trim());
    if (!hasWidth || !hasHeight) imagesWithoutDimensions += 1;
    const host = hostOf(image.getAttribute('src'), base);
    if (host) origins.add(host);
  });

  const iframes = Array.from(doc.querySelectorAll('iframe'));
  iframes.forEach((frame) => {
    const host = hostOf(frame.getAttribute('src'), base);
    if (host) origins.add(host);
  });

  const counts: ResourceCounts = {
    scriptsExternal: scripts.filter((script) => ((script.getAttribute('src') ?? '').trim().length > 0)).length,
    scriptsInline: scripts.filter((script) => ((script.getAttribute('src') ?? '').trim().length === 0)).length,
    stylesheets,
    styleBlocks: styleBlocks.length,
    images: images.length,
    imagesLazy,
    imagesWithoutDimensions,
    iframes: iframes.length,
    preconnects,
    dnsPrefetch,
    fontPreloads,
  };

  const originList = Array.from(origins).sort();
  const thirdPartyOrigins = internalHost ? originList.filter((host) => host !== internalHost) : [];
  const canJudgeThirdParty = internalHost !== null;

  const visibleText = (doc.body?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const visibleTextBytes = byteLength(visibleText);
  const textToMarkupPct = htmlBytes > 0 ? round1((visibleTextBytes / htmlBytes) * 100) : 0;
  const missingDimPct = images.length > 0 ? round1((imagesWithoutDimensions / images.length) * 100) : 0;

  const checks: WeightCheck[] = [];

  const add = (check: WeightCheck) => checks.push(check);

  add({
    id: 'html-bytes',
    label: 'HTML document size',
    weight: 3,
    scored: true,
    status: htmlBytes <= 100 * KB ? 'pass' : htmlBytes <= 300 * KB ? 'warn' : 'fail',
    evidence: `Document is ${round1(htmlBytes / KB)} KB of HTML.`,
    recommendation:
      'Keep the HTML payload under ~100 KB. Large payloads delay first paint on mobile connections before any sub-resource is even requested.',
  });

  add({
    id: 'dom-size',
    label: 'DOM size',
    weight: 2,
    scored: true,
    status: domNodes <= 1500 ? 'pass' : domNodes <= 3000 ? 'warn' : 'fail',
    evidence: `${domNodes} elements in the document.`,
    recommendation: 'Aim for under 1,500 elements. Large DOMs raise style and layout cost on every interaction.',
  });

  add({
    id: 'inline-script-bytes',
    label: 'Inline script bytes',
    weight: 2,
    scored: true,
    status: inlineScriptBytes <= 30 * KB ? 'pass' : inlineScriptBytes <= 100 * KB ? 'warn' : 'fail',
    evidence: `${round1(inlineScriptBytes / KB)} KB across ${counts.scriptsInline} inline script block(s).`,
    recommendation:
      'Move large inline scripts to cacheable files. Inline script is re-downloaded on every page view and cannot be cached.',
  });

  add({
    id: 'inline-style-bytes',
    label: 'Inline CSS bytes',
    weight: 2,
    scored: true,
    status: inlineStyleBytes <= 30 * KB ? 'pass' : inlineStyleBytes <= 80 * KB ? 'warn' : 'fail',
    evidence: `${round1(inlineStyleBytes / KB)} KB across ${counts.styleBlocks} <style> block(s) and style attributes.`,
    recommendation: 'Keep critical CSS inline small; move the rest to an external stylesheet so repeat visits hit cache.',
  });

  add({
    id: 'render-blocking-scripts',
    label: 'Render-blocking scripts',
    weight: 3,
    scored: true,
    status: renderBlockingScripts === 0 ? 'pass' : renderBlockingScripts <= 2 ? 'warn' : 'fail',
    evidence:
      renderBlockingScripts === 0
        ? 'No external script blocks parsing.'
        : `${renderBlockingScripts} external script(s) have neither async, defer nor type="module".`,
    recommendation: 'Add defer (or async when order does not matter) to every external script that is not critical.',
  });

  add({
    id: 'render-blocking-styles',
    label: 'Render-blocking stylesheets',
    weight: 2,
    scored: true,
    status: renderBlockingStyles <= 1 ? 'pass' : renderBlockingStyles <= 3 ? 'warn' : 'fail',
    evidence: `${renderBlockingStyles} of ${stylesheets} stylesheet(s) block rendering.`,
    recommendation: 'Consolidate stylesheets and load non-critical ones with media="print" plus an onload swap.',
  });

  add({
    id: 'third-party-origins',
    label: 'Third-party origins',
    weight: 3,
    scored: canJudgeThirdParty,
    status: !canJudgeThirdParty
      ? 'warn'
      : thirdPartyOrigins.length <= 2
        ? 'pass'
        : thirdPartyOrigins.length <= 5
          ? 'warn'
          : 'fail',
    evidence: canJudgeThirdParty
      ? thirdPartyOrigins.length === 0
        ? 'No third-party origins referenced.'
        : `${thirdPartyOrigins.length} third-party origin(s): ${thirdPartyOrigins.slice(0, 6).join(', ')}${thirdPartyOrigins.length > 6 ? '…' : ''}`
      : `No page URL was supplied, so ${originList.length} referenced origin(s) cannot be classified as first- or third-party.`,
    recommendation:
      'Each new origin costs a DNS lookup, TLS handshake and connection. Remove tags you do not measure, and self-host fonts.',
  });

  add({
    id: 'image-dimensions',
    label: 'Images with explicit dimensions',
    weight: 3,
    scored: true,
    status:
      images.length === 0
        ? 'pass'
        : imagesWithoutDimensions === 0
          ? 'pass'
          : missingDimPct <= 25
            ? 'warn'
            : 'fail',
    evidence:
      images.length === 0
        ? 'No <img> elements in the markup.'
        : `${imagesWithoutDimensions} of ${images.length} image(s) lack width or height attributes (${missingDimPct}%).`,
    recommendation: 'Always set width and height (or aspect-ratio) so the browser reserves space and layout does not shift.',
  });

  add({
    id: 'lazy-loading',
    label: 'Offscreen image loading',
    weight: 2,
    scored: true,
    status: images.length <= 4 ? 'pass' : imagesLazy > 0 ? 'pass' : 'warn',
    evidence:
      images.length <= 4
        ? `Only ${images.length} image(s); lazy loading is optional at this count.`
        : `${imagesLazy} of ${images.length} image(s) use loading="lazy".`,
    recommendation: 'Add loading="lazy" to below-the-fold images, but never to the hero image.',
  });

  add({
    id: 'preconnect',
    label: 'Connection hints for third parties',
    weight: 1,
    scored: canJudgeThirdParty && thirdPartyOrigins.length > 0,
    status: preconnects + dnsPrefetch > 0 ? 'pass' : 'warn',
    evidence: `${preconnects} preconnect and ${dnsPrefetch} dns-prefetch hint(s) found.`,
    recommendation: 'Add rel="preconnect" for the two or three origins that are always used on first paint.',
  });

  add({
    id: 'text-ratio',
    label: 'Text-to-markup ratio',
    weight: 2,
    scored: true,
    status: textToMarkupPct >= 15 ? 'pass' : textToMarkupPct >= 7 ? 'warn' : 'fail',
    evidence: `${textToMarkupPct}% of the document bytes are visible text.`,
    recommendation:
      'A very low ratio usually means navigation, tracking or inline data dominate the page. Trim what is not needed for the first view.',
  });

  add({
    id: 'embeds',
    label: 'Embedded frames',
    weight: 1,
    scored: true,
    status: counts.iframes === 0 ? 'pass' : counts.iframes <= 2 ? 'warn' : 'fail',
    evidence: counts.iframes === 0 ? 'No iframes.' : `${counts.iframes} iframe(s) embedded.`,
    recommendation: 'Load iframes only on interaction (click-to-load) — each one brings its own document, CSS and JS.',
  });

  const scored = checks.filter((check) => check.scored);
  const totalWeight = scored.reduce((sum, check) => sum + check.weight, 0);
  const earned = scored.reduce((sum, check) => sum + check.weight * statusValue[check.status], 0);
  const score = totalWeight > 0 ? Math.round((earned / totalWeight) * 100) : 0;

  const limitations = [
    'This inspects the HTML you supplied. It does not download CSS, JS or images, so transferred bytes and request counts are unknown.',
    'No field data: Core Web Vitals (LCP, INP, CLS) require real-user measurement, which needs a paid analytics pipeline.',
    'No render measurement: paint timing, hydration cost and main-thread blocking cannot be measured from markup alone.',
    'Render-blocking counts are inferred from attributes (async/defer/type=module, media, disabled), not from an actual request waterfall.',
  ];
  if (!canJudgeThirdParty) {
    limitations.push('Without a page URL, hostnames cannot be classified as first- or third-party; that check is excluded from the score.');
  }

  return {
    url: pageUrl ?? null,
    htmlBytes,
    domNodes,
    inlineScriptBytes,
    inlineStyleBytes,
    visibleTextBytes,
    textToMarkupPct,
    renderBlockingScripts,
    renderBlockingStyles,
    origins: originList,
    thirdPartyOrigins,
    counts,
    checks,
    score,
    scoredWeight: totalWeight,
    limitations,
  };
}
