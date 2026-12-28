import { describe, expect, it } from 'vitest';
import { AuditError, STANDING_LIMITATIONS, runAudit } from '../engines/audit';
import { buildAuditPdf, reportFileName } from '../reports/pdf';

const HTML = `<!doctype html><html lang="en"><head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Pasted HTML audit fixture for the GrowthStack Lab engine</title>
  <meta name="description" content="A pasted-HTML fixture that gives the audit engine enough on-page markup to score metadata, headings, links and images credibly." />
  <link rel="canonical" href="https://example.com/fixture" />
  <meta property="og:title" content="Fixture" />
</head><body>
  <h1>Fixture heading</h1>
  <p>${'Body copy for the fixture. '.repeat(50)}</p>
  <img src="/a.png" />
  <a href="#">Click here</a>
  <a href="/internal">Internal</a>
</body></html>`;

async function auditPastedHtml() {
  return runAudit({
    source: 'paste',
    html: HTML,
  });
}

describe('runAudit', () => {
  it('produces a scored result from pasted HTML', async () => {
    const result = await auditPastedHtml();
    expect(result.auditId).toMatch(/^aud-/);
    expect(result.methodologyVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(result.source).toBe('paste');
    expect(result.sourceLabel).toBe('Pasted HTML');
    expect(result.rules.length).toBeGreaterThanOrEqual(30);
    expect(result.categories).toHaveLength(8);
    expect(result.score === null || (result.score >= 0 && result.score <= 100)).toBe(true);
    expect(result.coveragePct).toBeGreaterThan(0);
    expect(result.limitations.length).toBeGreaterThanOrEqual(STANDING_LIMITATIONS.length);
  });

  it('marks a pasted audit as partial and explains why', async () => {
    const result = await auditPastedHtml();
    expect(result.partial).toBe(true);
    expect(result.notes.join(' ')).toMatch(/paste/i);
    expect(result.limitations.join(' ')).toMatch(/robots\.txt/i);
  });

  it('records concrete findings instead of vague claims', async () => {
    const result = await auditPastedHtml();
    const altRule = result.rules.find((rule) => rule.ruleId === 'images.alt.missing');
    expect(altRule?.status).toBe('fail');
    expect(altRule?.evidence.join(' ')).toMatch(/a\.png/);
  });

  it('rejects empty HTML with an input error', async () => {
    await expect(runAudit({ source: 'paste', html: '   ' })).rejects.toBeInstanceOf(AuditError);
  });

  it('builds a branded PDF whose filename follows the required pattern', async () => {
    const result = await auditPastedHtml();
    const fileName = reportFileName(result, new Date('2026-11-17T09:00:00Z'));
    expect(fileName).toMatch(/^SEO-Audit-[a-z0-9.-]+-\d{4}-\d{2}-\d{2}\.pdf$/);

    const doc = buildAuditPdf(result);
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);
    expect(doc.output('arraybuffer').byteLength).toBeGreaterThan(1000);
  });
});
