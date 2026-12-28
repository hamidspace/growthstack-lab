/**
 * Batch input normalising for the Bulk Meta Rewriter.
 *
 * Accepted shapes:
 * 1. one pasted document containing `---PAGE---` (or `<!--PAGE-->`) separators;
 * 2. one pasted document containing several `<!doctype html>` documents;
 * 3. several uploaded `.html` / `.htm` / `.xhtml` files (one page each).
 *
 * Parsing goes through the audit engine's `extractPage`, so title length,
 * description length and the H1 are measured identically to the audit.
 */

import { extractPage } from '../../seo-audit/engines/extract';
import type { ExtractedPage } from '../../seo-audit/types';
import type { PageMetaInput } from '../types';

const DELIMITER = /^(?:-{3,}\s*page\s*-{3,}|<!--\s*page\s*-->)\s*$/gim;
const DOCTYPE = /<!doctype\s+html/gi;
const MAX_BATCH_BYTES = 3_000_000;

export interface BatchParseResult {
  pages: PageMetaInput[];
  warnings: string[];
  error?: string;
}

export function splitHtmlBatch(raw: string): string[] {
  const text = raw.replace(/\r\n/g, '\n').trim();
  if (!text) return [];
  const byDelimiter = text.split(DELIMITER);
  const chunks = byDelimiter.length > 1 ? byDelimiter : splitOnDoctype(text);
  return chunks.map((chunk) => chunk.trim()).filter((chunk) => chunk.length > 0);
}

function splitOnDoctype(text: string): string[] {
  const starts: number[] = [];
  for (const match of text.matchAll(DOCTYPE)) {
    if (typeof match.index === 'number') starts.push(match.index);
  }
  if (starts.length <= 1) return [text];
  return starts.map((start, index) => text.slice(start, index + 1 < starts.length ? starts[index + 1] : undefined));
}

/** A block is only accepted when the parser finds something to talk about. */
function isUsable(page: ExtractedPage): boolean {
  return Boolean(page.title) || Boolean(page.metaDescription) || page.headings.length > 0;
}

function toMetaInput(page: ExtractedPage, label: string, index: number): PageMetaInput {
  const h1 = page.headings.find((heading) => heading.level === 1)?.text ?? null;
  return {
    id: `page-${index + 1}`,
    label,
    url: page.canonical,
    title: page.title,
    titleLength: page.titleLength,
    description: page.metaDescription,
    descriptionLength: page.metaDescriptionLength,
    h1: h1 && h1.length > 0 ? h1 : null,
    wordCount: page.wordCount,
    htmlBytes: page.htmlBytes,
  };
}

export function pagesFromHtmlChunks(chunks: string[]): BatchParseResult {
  const warnings: string[] = [];
  const pages: PageMetaInput[] = [];

  chunks.forEach((html, index) => {
    const label = `Page ${index + 1}`;
    const page = extractPage(html, null);
    if (!isUsable(page)) {
      warnings.push(`${label} was skipped: no title, meta description or headings were found inside it.`);
      return;
    }
    if (!/<html[\s>]/i.test(html)) {
      warnings.push(`${label} has no <html> element — a fragment was accepted, so double-check the source file.`);
    }
    pages.push(toMetaInput(page, label, index));
  });

  return { pages, warnings };
}

export function parseBatch(raw: string): BatchParseResult {
  const chunks = splitHtmlBatch(raw);
  if (chunks.length === 0) {
    return { pages: [], warnings: [], error: 'Paste at least one page of HTML to rewrite.' };
  }

  const warnings: string[] = [];
  if (raw.length > MAX_BATCH_BYTES) {
    warnings.push(
      'The paste is larger than 3 MB. It is processed in this tab, but a smaller batch keeps the browser responsive.',
    );
  }
  if (chunks.length === 1 && !/(<!doctype\s+html|<html[\s>])/i.test(chunks[0])) {
    warnings.push('No <html> element was found. Paste the page source (Ctrl+U → copy all), not the rendered text.');
  }

  const result = pagesFromHtmlChunks(chunks);
  const combined: BatchParseResult = { pages: result.pages, warnings: [...warnings, ...result.warnings] };
  if (result.pages.length === 0) {
    combined.error = 'None of the pasted blocks contained recognisable page HTML.';
  }
  return combined;
}

export function pagesFromFiles(files: { name: string; html: string }[]): BatchParseResult {
  const warnings: string[] = [];
  const pages: PageMetaInput[] = [];

  files.forEach((file, index) => {
    if (!/\.(html?|xhtml)$/i.test(file.name)) {
      warnings.push(`${file.name} was skipped: only .html, .htm and .xhtml files are parsed.`);
      return;
    }
    const page = extractPage(file.html, null);
    if (!isUsable(page)) {
      warnings.push(`${file.name} was skipped: no title, meta description or headings were found inside it.`);
      return;
    }
    pages.push(toMetaInput(page, file.name, index));
  });

  const result: BatchParseResult = { pages, warnings };
  if (pages.length === 0) {
    result.error = 'None of the uploaded files contained a page the tool could read.';
  }
  return result;
}
