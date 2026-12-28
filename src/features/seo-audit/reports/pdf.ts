import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SITE } from '../../../config/site';
import { WHATSAPP_DISPLAY } from '../../../config/contact';
import type { AuditResult, RuleResult } from '../types';

const BRAND = {
  ink: [15, 23, 42] as [number, number, number],
  slate: [71, 85, 105] as [number, number, number],
  brand: [42, 82, 152] as [number, number, number],
  light: [241, 245, 249] as [number, number, number],
  good: [5, 150, 105] as [number, number, number],
  warn: [217, 119, 6] as [number, number, number],
  bad: [225, 29, 72] as [number, number, number],
};

const MARGIN = 14;

function scoreColor(score: number | null): [number, number, number] {
  if (score === null) return BRAND.slate;
  if (score >= 80) return BRAND.good;
  if (score >= 60) return BRAND.warn;
  return BRAND.bad;
}

export function reportDomain(result: AuditResult): string {
  if (result.pageHost) return result.pageHost;
  if (result.fileName) return result.fileName.replace(/\.[a-z]+$/i, '').replace(/[^a-z0-9.-]+/gi, '-');
  return 'pasted-html';
}

export function reportFileName(result: AuditResult, date = new Date()): string {
  const stamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const domain = reportDomain(result).replace(/[^a-z0-9.-]+/gi, '-');
  return `SEO-Audit-${domain}-${stamp}.pdf`;
}

function header(doc: jsPDF, result: AuditResult) {
  doc.setFillColor(...BRAND.ink);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('GrowthStack Lab', MARGIN, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('SEO Audit Pro — on-page markup audit', MARGIN, 18);

  doc.setFontSize(9);
  doc.text(`Report date: ${new Date(result.auditedAt).toLocaleString()}`, doc.internal.pageSize.getWidth() - MARGIN, 12, {
    align: 'right',
  });
  doc.text(`Methodology v${result.methodologyVersion}`, doc.internal.pageSize.getWidth() - MARGIN, 18, { align: 'right' });

  doc.setTextColor(...BRAND.ink);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(result.sourceLabel, MARGIN, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...BRAND.slate);
  doc.text(
    `Source type: ${result.source} · Audit ID: ${result.auditId}`,
    MARGIN,
    41,
  );
  return 48;
}

function scoreBlock(doc: jsPDF, result: AuditResult, startY: number): number {
  const width = doc.internal.pageSize.getWidth();
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(...BRAND.light);
  doc.roundedRect(MARGIN, startY, width - MARGIN * 2, 30, 3, 3, 'FD');

  doc.setFontSize(30);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...scoreColor(result.score));
  doc.text(result.score === null ? '—' : `${result.score}`, MARGIN + 8, startY + 20);
  doc.setFontSize(9);
  doc.setTextColor(...BRAND.slate);
  doc.text('/100', MARGIN + 8 + (result.score === null ? 8 : 18), startY + 20);

  doc.setFontSize(12);
  doc.setTextColor(...BRAND.ink);
  doc.text(result.band, MARGIN + 40, startY + 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...BRAND.slate);
  doc.text(
    `Coverage: ${result.coveragePct}% of score weight testable · ${result.counts.critical} critical · ${result.counts.high} high · ${result.counts.warnings} review · ${result.counts.passed} passed · ${result.counts.notTested} not tested`,
    MARGIN + 40,
    startY + 20,
  );

  if (result.partial) {
    doc.setTextColor(...BRAND.warn);
    doc.text('Partial result: some checks could not run on this input and were excluded from the score.', MARGIN + 40, startY + 25);
    doc.setTextColor(...BRAND.slate);
  }

  return startY + 38;
}

function categoryTable(doc: jsPDF, result: AuditResult, startY: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...BRAND.ink);
  doc.text('Category scores', MARGIN, startY);

  autoTable(doc, {
    startY: startY + 3,
    margin: { left: MARGIN, right: MARGIN },
    head: [['Category', 'Weight', 'Score', 'Pass', 'Fix', 'Not tested']],
    body: result.categories.map((category) => [
      category.label,
      `${category.weightPct}%`,
      category.score === null ? 'not scored' : `${category.score}/100`,
      String(category.counts.passed),
      String(category.counts.failed + category.counts.warnings),
      String(category.counts.notTested),
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: BRAND.ink, textColor: 255 },
    alternateRowStyles: { fillColor: BRAND.light },
  });

  return (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? startY + 40;
}

function priorityTable(doc: jsPDF, result: AuditResult, startY: number): number {
  const issues = result.rules
    .filter((rule) => rule.status === 'fail' || rule.status === 'warning')
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 15);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...BRAND.ink);
  doc.text('Priority fixes', MARGIN, startY + 8);

  autoTable(doc, {
    startY: startY + 11,
    margin: { left: MARGIN, right: MARGIN },
    head: [['#', 'Check', 'Status', 'Severity', 'What to do']],
    body:
      issues.length > 0
        ? issues.map((rule, index) => [
            String(index + 1),
            rule.title,
            rule.status === 'fail' ? 'Fail' : 'Review',
            rule.severity,
            rule.recommendation,
          ])
        : [['—', 'No failing checks in the tested domains', '—', '—', 'Re-run once coverage is complete.']],
    styles: { fontSize: 7.5, cellPadding: 2, valign: 'top' },
    columnStyles: { 0: { cellWidth: 8 }, 1: { cellWidth: 40 }, 2: { cellWidth: 16 }, 3: { cellWidth: 18 } },
    headStyles: { fillColor: BRAND.ink, textColor: 255 },
    alternateRowStyles: { fillColor: BRAND.light },
  });

  return (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? startY + 40;
}

function findingsTable(doc: jsPDF, result: AuditResult, startY: number): number {
  const categories = [...new Set(result.rules.map((rule) => rule.category))];
  let cursor = startY;

  for (const category of categories) {
    const rules = result.rules.filter((rule) => rule.category === category);
    const label = result.categories.find((item) => item.id === category)?.label ?? category;

    if (cursor > doc.internal.pageSize.getHeight() - 60) {
      doc.addPage();
      cursor = 24;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...BRAND.ink);
    doc.text(label, MARGIN, cursor + 8);

    autoTable(doc, {
      startY: cursor + 11,
      margin: { left: MARGIN, right: MARGIN },
      head: [['Check', 'Status', 'Findings', 'Why it matters']],
      body: rules.map((rule) => [rule.title, statusText(rule), evidenceText(rule), rule.explanation]),
      styles: { fontSize: 7, cellPadding: 2, valign: 'top' },
      columnStyles: { 0: { cellWidth: 42 }, 1: { cellWidth: 16 }, 2: { cellWidth: 55 } },
      headStyles: { fillColor: BRAND.slate, textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    cursor = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursor + 30;
  }

  return cursor;
}

function statusText(rule: RuleResult): string {
  if (rule.status === 'pass') return 'Pass';
  if (rule.status === 'warning') return 'Review';
  if (rule.status === 'fail') return 'Fail';
  return 'Not tested';
}

function evidenceText(rule: RuleResult): string {
  if (rule.evidence.length === 0) return rule.notTestedReason ?? '—';
  return rule.evidence.join('\n');
}

function limitationsBlock(doc: jsPDF, result: AuditResult, startY: number): number {
  if (startY > doc.internal.pageSize.getHeight() - 70) {
    doc.addPage();
    startY = 24;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND.ink);
  doc.text('Limitations and scope', MARGIN, startY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND.slate);
  const lines = result.limitations.map((item) => `• ${item}`);
  const text = doc.splitTextToSize(lines.join('\n'), doc.internal.pageSize.getWidth() - MARGIN * 2);
  doc.text(text, MARGIN, startY + 13);

  const height = text.length * 3.6;
  return startY + 13 + height;
}

function footerBlock(doc: jsPDF, startY: number) {
  const pageHeight = doc.internal.pageSize.getHeight();
  let cursor = startY + 6;
  if (cursor > pageHeight - 30) {
    doc.addPage();
    cursor = 28;
  }

  doc.setDrawColor(226, 232, 240);
  doc.line(MARGIN, cursor, doc.internal.pageSize.getWidth() - MARGIN, cursor);
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND.slate);
  doc.text(`Prepared by ${SITE.owner} · GrowthStack Lab · WhatsApp ${WHATSAPP_DISPLAY}`, MARGIN, cursor + 5);
  doc.text(SITE.github, MARGIN, cursor + 9);
  doc.text(
    'This report describes on-page markup only. It contains no ranking, traffic, backlink or performance measurements.',
    MARGIN,
    cursor + 13,
  );
}

function addPageNumbers(doc: jsPDF) {
  const total = doc.getNumberOfPages();
  for (let page = 1; page <= total; page += 1) {
    doc.setPage(page);
    doc.setFontSize(7);
    doc.setTextColor(...BRAND.slate);
    doc.text(
      `Page ${page} of ${total}`,
      doc.internal.pageSize.getWidth() - MARGIN,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'right' },
    );
  }
}

/** Build the branded PDF. Pure: no download side effect, which keeps it testable. */
export function buildAuditPdf(result: AuditResult): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', 'normal');

  let cursor = header(doc, result);
  cursor = scoreBlock(doc, result, cursor);
  cursor = categoryTable(doc, result, cursor + 6);
  cursor = priorityTable(doc, result, cursor);
  cursor = findingsTable(doc, result, cursor);
  cursor = limitationsBlock(doc, result, cursor);
  footerBlock(doc, cursor);
  addPageNumbers(doc);

  return doc;
}

export function downloadAuditPdf(result: AuditResult): string {
  const doc = buildAuditPdf(result);
  const fileName = reportFileName(result);
  doc.save(fileName);
  return fileName;
}
