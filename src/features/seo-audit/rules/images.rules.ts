import type { RuleResult } from '../types';
import { listEvidence, rule, type RuleContext } from './helpers';

/** Brief §6.5 — images. */
export function runImageRules({ page }: RuleContext): RuleResult[] {
  const results: RuleResult[] = [];
  const images = page.images;

  if (images.length === 0) {
    return [
      rule({
        ruleId: 'images.alt.missing',
        category: 'images',
        title: 'Images carry alt text',
        status: 'not-tested',
        severity: 'informational',
        weight: 45,
        evidence: ['No <img> elements found in the document'],
        explanation: 'There are no images in the markup, so alt text cannot be evaluated.',
        recommendation: 'No action needed unless images are expected on this template.',
        effort: 'quick',
        notTestedReason: 'No images in the HTML',
      }),
      rule({
        ruleId: 'images.dimensions',
        category: 'images',
        title: 'Images declare width and height',
        status: 'not-tested',
        severity: 'informational',
        weight: 25,
        evidence: ['No <img> elements found'],
        explanation: 'No images to check.',
        recommendation: 'No action needed.',
        effort: 'quick',
        notTestedReason: 'No images in the HTML',
      }),
      rule({
        ruleId: 'images.lazy',
        category: 'images',
        title: 'Below-the-fold images lazy-load',
        status: 'not-tested',
        severity: 'informational',
        weight: 15,
        evidence: ['No <img> elements found'],
        explanation: 'No images to check.',
        recommendation: 'No action needed.',
        effort: 'quick',
        notTestedReason: 'No images in the HTML',
      }),
      rule({
        ruleId: 'images.src.present',
        category: 'images',
        title: 'Every image has a source',
        status: 'not-tested',
        severity: 'informational',
        weight: 15,
        evidence: ['No <img> elements found'],
        explanation: 'No images to check.',
        recommendation: 'No action needed.',
        effort: 'quick',
        notTestedReason: 'No images in the HTML',
      }),
    ];
  }

  // --- Alt attributes ------------------------------------------------------
  const missingAlt = images.filter((image) => !image.hasAltAttribute);
  const emptyAlt = images.filter((image) => image.hasAltAttribute && (image.alt ?? '').trim().length === 0);
  results.push(
    rule({
      ruleId: 'images.alt.missing',
      category: 'images',
      title: 'Images carry alt text',
      status: missingAlt.length === 0 ? 'pass' : missingAlt.length / images.length > 0.2 ? 'fail' : 'warning',
      severity: missingAlt.length === 0 ? 'informational' : missingAlt.length / images.length > 0.2 ? 'high' : 'medium',
      weight: 45,
      evidence:
        missingAlt.length === 0
          ? [`All ${images.length} images declare an alt attribute (${emptyAlt.length} with empty alt, valid for decorative images)`]
          : listEvidence(missingAlt.map((image) => `<img src="${image.src || '(no src)'}"> has no alt attribute`)),
      explanation:
        'Alt text is the fallback description for screen readers and for search engines reading image context. An empty alt="" is legitimate for purely decorative images, but the attribute must still be present.',
      recommendation:
        missingAlt.length === 0
          ? 'Review that descriptive alt text states what the image contributes, not the file name.'
          : 'Add alt attributes: a short description for informative images, alt="" for decorative ones.',
      effort: 'quick',
    }),
  );

  // --- Intrinsic dimensions ------------------------------------------------
  const missingDimensions = images.filter((image) => !image.width || !image.height);
  results.push(
    rule({
      ruleId: 'images.dimensions',
      category: 'images',
      title: 'Images declare width and height',
      status: missingDimensions.length === 0 ? 'pass' : 'warning',
      severity: 'low',
      weight: 25,
      evidence:
        missingDimensions.length === 0
          ? ['All images declare width and height attributes']
          : listEvidence(
              missingDimensions.map((image) => `<img src="${image.src || '(no src)'}"> lacks width/height`),
            ),
      explanation:
        'Explicit dimensions let the browser reserve layout space, which reduces cumulative layout shift. This is a Core Web Vitals consideration, not an image-SEO ranking rule.',
      recommendation: 'Add width and height attributes, or set a CSS aspect-ratio for each image slot.',
      effort: 'quick',
    }),
  );

  // --- Lazy loading --------------------------------------------------------
  const withoutLazy = images.filter((image) => image.loading !== 'lazy' && image.loading !== 'eager');
  results.push(
    rule({
      ruleId: 'images.lazy',
      category: 'images',
      title: 'Image loading strategy is declared',
      status: withoutLazy.length === 0 ? 'pass' : 'warning',
      severity: 'low',
      weight: 15,
      evidence:
        withoutLazy.length === 0
          ? ['Every image declares a loading attribute']
          : listEvidence(
              withoutLazy.map((image) => `<img src="${image.src || '(no src)'}"> has no loading attribute`),
            ),
      explanation:
        'loading="lazy" defers offscreen images. Marking the hero image eager avoids delayed LCP. This is a delivery optimisation, not a guarantee of faster load times on its own.',
      recommendation: 'Add loading="lazy" to below-the-fold images and loading="eager" to the hero image.',
      effort: 'quick',
    }),
  );

  // --- Source present ------------------------------------------------------
  const missingSrc = images.filter((image) => image.src.trim().length === 0);
  results.push(
    rule({
      ruleId: 'images.src.present',
      category: 'images',
      title: 'Every image has a source',
      status: missingSrc.length === 0 ? 'pass' : 'fail',
      severity: missingSrc.length === 0 ? 'informational' : 'medium',
      weight: 15,
      evidence:
        missingSrc.length === 0
          ? [`${images.length} images declare a src attribute`]
          : [`${missingSrc.length} <img> elements have an empty src`],
      explanation: 'An empty src can trigger a request to the page URL itself and always renders a broken image.',
      recommendation: 'Remove the element or set a real src; use srcset for responsive variants.',
      effort: 'quick',
    }),
  );

  return results;
}
