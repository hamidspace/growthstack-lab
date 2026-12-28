import { useEffect } from 'react';
import { SITE } from '../config/site';

interface SeoInput {
  title: string;
  description: string;
  path?: string;
}

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

/** Lightweight per-route head updates — no extra dependency, no SSR assumptions. */
export function useSeo({ title, description, path }: SeoInput) {
  useEffect(() => {
    const fullTitle = `${title} · ${SITE.name}`;
    document.title = fullTitle;
    setMeta('meta[name="description"]', 'name', 'description', description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    const ogImage = `${SITE.baseUrl}/og-image.png`;
    setMeta('meta[property="og:image"]', 'property', 'og:image', ogImage);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage);

    if (path) {
      const href = `${SITE.baseUrl}${path === '/' ? '/' : path}`;
      setMeta('meta[property="og:url"]', 'property', 'og:url', href);
      let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = href;
    }
  }, [title, description, path]);
}
