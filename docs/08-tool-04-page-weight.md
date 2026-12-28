---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: a60f8e46820ea466ef0868a20e79d739_ede6eb00e28411f1913b525400393706
    ReservedCode1: jPNty/r+1WWvVhQjOtpmsXpN2GFujYP6gPprPLEwC/OiCGUEMUjBrCEZDgPifZnsHK6/D6Xda4aQit9enUXm+zGV0pg+gxv/bfOB7KrsplXM4GKY4n1QVFRM/Ul3MaKFaLm6jGX+f/MbsLF2j/2CaagBjqDeMBlfbjceWoA/vJiTPFesQEJ87AzTDNE=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: a60f8e46820ea466ef0868a20e79d739_ede6eb00e28411f1913b525400393706
    ReservedCode2: jPNty/r+1WWvVhQjOtpmsXpN2GFujYP6gPprPLEwC/OiCGUEMUjBrCEZDgPifZnsHK6/D6Xda4aQit9enUXm+zGV0pg+gxv/bfOB7KrsplXM4GKY4n1QVFRM/Ul3MaKFaLm6jGX+f/MbsLF2j/2CaagBjqDeMBlfbjceWoA/vJiTPFesQEJ87AzTDNE=
---

# Tool 04 — Delivery & Page Weight Check

**Route:** `/tools/page-weight`
**Status:** live
**Cost:** 0 — no PageSpeed Insights, no CrUX API, no server rendering.

## Why this tool exists

PageSpeed Insights and the Chrome UX Report give field data (LCP, CLS, INP) but require a Google API key and, in
practice, a server-side proxy the browser cannot provide on the Spark plan. Rather than fake a "performance score",
this tool does the part that is genuinely computable from the document itself: what the markup is asking the browser
to download, parse and block on.

## Inputs

Three accepted paths, identical to the rest of the platform:

1. **URL** — `fetchPageHtml()` with `mode: 'cors'`, `credentials: 'omit'`, `redirect: 'follow'`, 15 s abort.
2. **Pasted HTML** — the canonical fallback when a site refuses cross-origin reads.
3. **Uploaded `.html` / `.htm`** — the page as saved from the browser.

Failure kinds are surfaced verbatim (`cors-or-network`, `http`, `timeout`, `not-html`, `empty`), each with the action
that resolves it. The tool never invents HTML it could not read.

## What is measured

Parsed with `DOMParser` in a detached document — no scripts execute, no sub-resources load.

| Measure | Detail |
| --- | --- |
| `htmlBytes` | UTF-8 byte length of the document handed in |
| `domNodes` | `getElementsByTagName('*').length` |
| `inlineScriptBytes` / `inlineStyleBytes` | Inline block payloads |
| `visibleTextBytes` | Text after removing script/style/noscript/template/svg |
| `textToMarkupPct` | Visible text as a share of total bytes |
| `renderBlockingScripts` | External `<script>` with no `async`, `defer` or `type="module"` |
| `renderBlockingStyles` | `<link rel="stylesheet">` that is not `media="print"` and not `disabled` |
| `origins` / `thirdPartyOrigins` | Distinct origins referenced; third-party needs a page URL to classify |
| Counts | external/inline scripts, stylesheets, style blocks, images, lazy images, images without dimensions, iframes, preconnects, dns-prefetch, font preloads |

## Scoring

Twelve checks, each `pass` / `warn` / `fail`, mapped to 1 / 0.5 / 0 and weighted:

| Check | Weight |
| --- | --- |
| HTML bytes ≤ 100 KB / ≤ 300 KB | 3 |
| DOM elements ≤ 1 500 / ≤ 3 000 | 2 |
| Inline script bytes ≤ 50 KB / ≤ 150 KB | 2 |
| Inline style bytes ≤ 30 KB / ≤ 80 KB | 2 |
| Render-blocking scripts 0 / 1–2 | 3 |
| Render-blocking stylesheets ≤ 1 / ≤ 2 | 2 |
| Third-party origins ≤ 2 / ≤ 5 | 3 |
| Images with width+height ≥ 90% / ≥ 60% | 3 |
| Lazy-loaded below-fold images ≥ 80% / ≥ 50% | 2 |
| `preconnect` for third-party origins | 1 |
| Visible-text ratio ≥ 10% / ≥ 5% | 2 |
| Embeds (iframes) ≤ 1 / ≤ 3 | 1 |

`score = round(100 × earned ÷ scoredWeight)`. Checks that cannot be evaluated honestly are marked `scored: false` and
excluded from the denominator instead of being guessed — for example third-party classification without a page URL, or
`preconnect` when there is no third party at all.

## Honesty boundaries

The report always carries a limitations list stating that it:

- does not measure LCP, CLS, INP or TTFB — those need real field data;
- does not measure server compression, caching headers, HTTP/2 or CDN behaviour;
- cannot see images, fonts or scripts whose size is only known after download;
- reflects the HTML supplied, not what a bot or a browser finally renders;
- cannot classify third parties when no page URL is supplied.

The word "performance score" is deliberately not used. The headline number is **markup health**.

## Evidence and exports

Every check returns `evidence` (the measured value) and `recommendation` (the action). Findings copy to the clipboard
as plain text and export as CSV (`check, status, weight, scored, evidence, recommendation`). Everything is generated in
the browser; nothing is uploaded.

## Tests

`src/features/page-weight/engines/analyse.test.ts` covers a light page scoring high, a heavy page failing four or more
checks, the unscored third-party check without a URL, the no-image case, and score bounds.
*（内容由AI生成，仅供参考）*
