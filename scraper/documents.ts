/**
 * `pnpm run download-documents --date=YYYY-MM-DD [--include-pending] [--keys=k1,k2]`  (Phase 5)
 *
 * Downloads the documents of the files kept by the semantic review (status selected or
 * uncertain in classification.json): PCAP, PPT, annexes, characteristics tables, the tender
 * notice and the complementary documents listed in the official XML (SPEC §7, SOURCES §12.5).
 *
 * - URLs are used exactly as delivered by the XML parser (never re-encoded).
 * - Originals are stored unmodified in data/documents/<key>/<docId>.<ext> with their SHA-256
 *   (immutable cache: a document is never downloaded twice).
 * - The format is detected from the first bytes (%PDF, PK, OLE…); an HTML page instead of a
 *   document, a 404/410 or a persistent 5xx is recorded as `unavailable`, never as a document.
 * - When the XML carries DocumentHash (= base64(SHA-1(file))), it is compared: a mismatch
 *   means the document changed after the XML version (SPEC §5, "documentos modificados").
 *
 * Output: data/processed/<date>/documents.json. Exit code 1 if some item could not be
 * processed at all (download errors of single documents are recorded, not fatal).
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { open } from 'node:fs/promises';
import path from 'node:path';
import type { DocType, DocumentStatus } from '../src/lib/schema.ts';
import type { ClassifiedItem } from '../analyzer/classification/classify.ts';
import { PATHS, processedDirFor, toRepoRelative } from './config.ts';
import { assertKnownFlags, getBool, getList, requireDate } from './lib/args.ts';
import { COMMAND_FLAGS } from './lib/flags.ts';
import { sha256, writeJsonAtomic } from './lib/fs.ts';
import { EXPECT, HttpClient, HttpError } from './lib/http.ts';
import type { CommandContext } from './main.ts';
import type { ScrapeItem } from './scrape.ts';
import type { DocRef } from './types.ts';

export const DOCUMENTS_SCHEMA = 'impulsax-documents/1';
const MAX_DOCS_PER_ITEM = 40;
const CONCURRENCY = 4;

export type DocFormat = 'pdf' | 'zip_or_office' | 'ole_office' | 'rtf' | 'html' | 'xml' | 'unknown';
export type HashCheck = 'match' | 'mismatch' | 'absent';

export interface PlannedDocument {
  id: string;
  type: DocType;
  kind: DocRef['kind'];
  title: string;
  url_official: string;
  xml_hash: string | null;
  notice_type: string | null;
}

export interface DocumentResult extends PlannedDocument {
  status: DocumentStatus;
  local_path: string | null;
  sha256: string | null;
  sha1_base64: string | null;
  hash_check: HashCheck | null;
  bytes: number | null;
  format: DocFormat | null;
  content_type: string | null;
  http_status: number | null;
  from_cache: boolean | null;
  fetched_at: string | null;
  note: string | null;
  /** Only for documents that could not be obtained: what failed and what was tried. */
  diagnosis?: FailureDiagnosis | null;
}

/** Why a document could not be obtained. */
export type FailureCause =
  | 'origin_server_error' // the platform's server fails while looking the document up (5xx)
  | 'not_found' // 404/410
  | 'html_instead_of_document' // an HTML page instead of the file
  | 'empty' // 0 bytes
  | 'waf' // still rejected by the WAF after the retries
  | 'network'; // network error or timeout

/**
 * What the pipeline did to get a failing document, recorded so that the record can explain it
 * (all of it comes from real requests: nothing is assumed).
 */
export interface FailureDiagnosis {
  checked_at: string;
  cause: FailureCause;
  http_status: number | null;
  /** Text of the server's error page, e.g. "Error 500: java.lang.NullPointerException". */
  server_message: string | null;
  /** Real requests to the XML link over every run (SQLite http_requests). */
  history: { requests: number; first: string | null; last: string | null; ok: number; waf: number; statuses: number[] };
  /** Same path on the other official domain of the platform. */
  alternate: { url: string; status: number | null; server_message: string | null; ok: boolean } | null;
  /**
   * The official page of the file: how many linked documents were examined (file name given by
   * the server for each), whether one of them is this document (`listed`; null when it cannot be
   * told) and that link's result. If it works, the document is downloaded from there.
   */
  official_page: {
    url: string;
    checked: boolean;
    listed: boolean | null;
    files_checked?: number;
    /** How many of them gave their file name (the others did not answer). */
    files_identified?: number;
    match?: { url: string; status: number | null; ok: boolean } | null;
    error: string | null;
  } | null;
}

/** The two official domains of the platform serve the same paths. */
const PLATFORM_HOSTS = ['contrataciondelestado.es', 'contrataciondelsectorpublico.gob.es'] as const;

/** Same URL on the other official domain of the platform, or null for any other host. */
export function alternateHostUrl(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const i = PLATFORM_HOSTS.indexOf(u.hostname as (typeof PLATFORM_HOSTS)[number]);
  if (i < 0) return null;
  const other = PLATFORM_HOSTS[1 - i] as string;
  return url.replace(`//${u.hostname}`, `//${other}`);
}

/** Cause of a failure from the HTTP error (status, kind) or from what was received instead. */
export function failureCause(e: { kind?: string; status?: number | null } | null, received: 'html' | 'empty' | null): FailureCause {
  if (received === 'html') return 'html_instead_of_document';
  if (received === 'empty') return 'empty';
  if (e?.kind === 'waf') return 'waf';
  if (e?.status === 404 || e?.status === 410) return 'not_found';
  if (e?.status !== null && e?.status !== undefined && e.status >= 500) return 'origin_server_error';
  return 'network';
}

const fold = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Whether a document is listed on the official page of the file, by its name: the title as
 * planned ("Estudio Económico (Memoria economica firmada.pdf)") gives the label and the file
 * name, without extension. Only distinctive names (12+ characters) are used, so a generic word
 * such as "Anexo" never counts as a match.
 */
export function listedOnPage(title: string, pageText: string): boolean {
  const page = fold(pageText);
  const parts = [title, ...title.split(/\s*\(([^)]*)\)\s*/)]
    .map((p) => fold(p).replace(/\.(pdf|docx?|xlsx?|odt|zip|rtf)$/i, '').trim())
    .filter((p) => p.length >= 12);
  return [...new Set(parts)].some((p) => page.includes(p));
}

/** Plain text of an HTML page (scripts and styles removed); used only to search for names. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}

const RELEVANT_NOTICES = new Set(['DOC_CN', 'DOC_CD']);

/** Document type from the reference kind and its name (organs use different names, SPEC §7). */
export function docTypeOf(ref: DocRef): DocType | null {
  const name = `${ref.file_name ?? ''} ${ref.id ?? ''} ${ref.type_name ?? ''}`.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();
  const byName = (): DocType | null => {
    if (/cuadro\s*(de\s*)?caracter/.test(name)) return 'CUADRO_CARACTERISTICAS';
    if (/rectifica|correccion de errores|modificacion del pliego/.test(name)) return 'RECTIFICACION';
    if (/pliego.*(clausulas|administrativ)|\bpcap\b|plec.*administratiu/.test(name)) return 'PCAP';
    if (/pliego.*(prescripciones|tecnic)|\bppt\b|plec.*(prescripcions|tecnic)/.test(name)) return 'PPT';
    if (/anexo|annex/.test(name)) return 'ANEXO';
    if (/memoria\s*justificativa|informe\s*(de\s*)?necesidad|informe\s*justificativo/.test(name)) return 'MEMORIA';
    return null;
  };
  switch (ref.kind) {
    // A memoria or a needs report linked in the PCAP/PPT slot (frequent in minor contracts) is
    // not a pliego: its file name says what it is (auditoría F10, R-2).
    case 'legal':
      return byName() === 'MEMORIA' ? 'MEMORIA' : 'PCAP';
    case 'technical':
      return byName() === 'MEMORIA' ? 'MEMORIA' : 'PPT';
    case 'additional':
      return byName() === 'CUADRO_CARACTERISTICAS' ? 'CUADRO_CARACTERISTICAS' : 'ANEXO';
    case 'general':
      return byName() ?? 'OTRO';
    case 'notice':
      if (!RELEVANT_NOTICES.has(ref.notice_type ?? '')) return null; // award/formalisation notices: not needed
      if (byName() === 'RECTIFICACION') return 'RECTIFICACION';
      return ref.notice_type === 'DOC_CN' ? 'ANUNCIO' : 'OTRO';
  }
}

function extensionOf(name: string | null): string {
  const m = /\.([A-Za-z0-9]{2,5})$/.exec(name ?? '');
  return m ? (m[1] as string).toLowerCase() : 'bin';
}

/** Stable plan of documents for one record (deduplicated by URL, in XML order). */
export function planDocuments(item: ScrapeItem): PlannedDocument[] {
  const out: PlannedDocument[] = [];
  const seen = new Set<string>();
  for (const ref of item.record.documents) {
    if (ref.uri === null || !/^https?:\/\//i.test(ref.uri) || seen.has(ref.uri)) continue;
    const type = docTypeOf(ref);
    if (type === null) continue;
    seen.add(ref.uri);
    const title = ref.file_name ?? ref.id ?? ref.type_name ?? `${type} (${ref.kind})`;
    out.push({
      id: `${ref.kind}-${sha256(ref.uri).slice(0, 10)}`,
      type,
      kind: ref.kind,
      title,
      url_official: ref.uri,
      xml_hash: ref.hash,
      notice_type: ref.notice_type,
    });
  }
  return out.slice(0, MAX_DOCS_PER_ITEM);
}

/** Format from the first bytes of the file. */
export function detectFormat(head: Buffer): DocFormat {
  const latin = head.subarray(0, 1024).toString('latin1');
  if (latin.includes('%PDF-')) return 'pdf';
  if (head[0] === 0x50 && head[1] === 0x4b) return 'zip_or_office';
  if (head.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))) return 'ole_office';
  if (latin.startsWith('{\\rtf')) return 'rtf';
  const trimmed = latin.replace(/^﻿|^\xEF\xBB\xBF/, '').trimStart().toLowerCase();
  if (trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html') || /<html[\s>]/.test(trimmed.slice(0, 400))) return 'html';
  if (trimmed.startsWith('<?xml')) return 'xml';
  return 'unknown';
}

async function readHead(file: string, n = 1024): Promise<Buffer> {
  const h = await open(file, 'r');
  try {
    const buf = Buffer.alloc(n);
    const { bytesRead } = await h.read(buf, 0, n, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await h.close();
  }
}

function sha1Base64(file: string): string {
  return createHash('sha1').update(readFileSync(file)).digest('base64');
}

async function fetchDocument(http: HttpClient, key: string, doc: PlannedDocument): Promise<DocumentResult> {
  const ext = extensionOf(doc.title);
  const dest = path.join(PATHS.documents, key, `${doc.id}.${ext}`);
  const empty = { local_path: null, sha256: null, sha1_base64: null, hash_check: null, bytes: null, format: null, content_type: null, from_cache: null, fetched_at: null };
  try {
    const res = await http.download(doc.url_official, dest, { cache: 'immutable', retries: 2, timeoutMs: 120_000 });
    const format = detectFormat(await readHead(res.path));
    const base = {
      ...doc,
      local_path: toRepoRelative(res.path),
      sha256: res.sha256,
      bytes: res.bytes,
      format,
      content_type: res.contentType,
      http_status: res.status,
      from_cache: res.fromCache,
      fetched_at: res.fetchedAt,
    };
    if (format === 'html') {
      return {
        ...base,
        status: 'unavailable',
        sha1_base64: null,
        hash_check: null,
        note: 'El servidor devolvió una página HTML en lugar del documento (se conserva como evidencia)',
        diagnosis: initialDiagnosis(failureCause(null, 'html'), res.status, null),
      };
    }
    if (res.bytes === 0) {
      return { ...base, status: 'unavailable', sha1_base64: null, hash_check: null, note: 'Respuesta vacía (0 bytes)', diagnosis: initialDiagnosis('empty', res.status, null) };
    }
    const sha1 = sha1Base64(res.path);
    const hashCheck: HashCheck = doc.xml_hash === null ? 'absent' : doc.xml_hash.trim() === sha1 ? 'match' : 'mismatch';
    return {
      ...base,
      status: 'downloaded',
      sha1_base64: sha1,
      hash_check: hashCheck,
      note:
        hashCheck === 'mismatch'
          ? `El SHA-1 del archivo (${sha1}) no coincide con el DocumentHash del XML (${doc.xml_hash}): el documento ha cambiado respecto a esa versión del expediente`
          : format === 'unknown'
            ? 'Formato no reconocido por la firma inicial'
            : null,
    };
  } catch (err) {
    const e = err as HttpError;
    const status = e instanceof HttpError ? e.status : null;
    const unavailable = status !== null && (status === 404 || status === 410 || status >= 500);
    const serverMessage = e instanceof HttpError ? e.serverMessage : null;
    return {
      ...doc,
      ...empty,
      status: unavailable ? 'unavailable' : 'error',
      http_status: status,
      note: `${unavailable ? 'No disponible' : 'Error de descarga'}: ${e.message}${serverMessage ? ` («${serverMessage}»)` : ''}`,
      diagnosis: initialDiagnosis(failureCause(e instanceof HttpError ? e : null, null), status, serverMessage),
    };
  }
}

/** A document linked from the official page, identified by the file name the server gives. */
export interface PageFile {
  url: string;
  status: number | null;
  /** From the Content-Disposition header of the response (null if the server gives none). */
  filename: string | null;
  /** The link returns a file (2xx and not an HTML page). */
  ok: boolean;
}

interface OfficialPage {
  url: string;
  /** Plain text of the page; null when it could not be read. */
  text: string | null;
  /** Every document linked from the page (first bytes requested), or null if not examined. */
  files: PageFile[] | null;
  linkCount: number;
  error: string | null;
}

/** File name of a Content-Disposition header (`inline;filename=DOC.pdf`, RFC 5987 too). */
export function contentDispositionFilename(header: string | null | undefined): string | null {
  if (!header) return null;
  const star = /filename\*\s*=\s*(?:UTF-8|utf-8)?''([^;]+)/.exec(header);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].trim());
    } catch {
      return star[1].trim();
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header);
  return plain?.[1]?.trim() || null;
}

/** Document links of the official page (absolute, without duplicates). */
export function pageDocumentLinks(html: string, baseUrl: string): string[] {
  const out = new Set<string>();
  const base = new URL(baseUrl);
  const markup = html.replace(/<!--[^]*?-->|<(script|style)\b[^>]*>[^]*?<\/\1>/gi, '');
  for (const anchor of markup.matchAll(/<a\s[^>]*>/gi)) {
    const attr = /\shref\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(anchor[0]);
    const href = (attr?.[1] ?? attr?.[2] ?? '').replace(/&amp;/gi, '&');
    if (!/GetDocumentByIdServlet|GetDocumentsById|docAccCmpnt/i.test(href)) continue;
    try {
      const link = new URL(href, base);
      const official = PLATFORM_HOSTS.some((host) => host === link.hostname) && !link.port;
      if (/^https?:$/.test(link.protocol) && !link.username && !link.password && (link.origin === base.origin || official)) out.add(link.href);
    } catch {
      // ignore malformed links
    }
  }
  return [...out];
}

/** File name of a planned document: "Estudio (Memoria firmada.pdf)" → "Memoria firmada.pdf". */
export function plannedFileName(title: string): string | null {
  const inParens = /\(([^()]+\.[a-z0-9]{2,5})\)\s*$/i.exec(title);
  if (inParens?.[1]) return inParens[1].trim();
  return /\.[a-z0-9]{2,5}$/i.test(title.trim()) ? title.trim() : null;
}

/** Identify a unique file by its full name; a partial sample cannot establish absence. */
export function pageFileEvidence(title: string, files: readonly PageFile[], linkCount: number): { match: PageFile | null; listed: boolean | null } {
  const wanted = plannedFileName(title);
  if (wanted === null) return { match: null, listed: null };
  const key = fold(wanted);
  const matches = files.filter((f) => f.filename !== null && fold(f.filename) === key);
  const complete = files.length === linkCount && files.length > 0 && files.every((f) => f.filename !== null);
  return { match: matches.length === 1 ? matches[0]! : null, listed: matches.length > 0 ? true : complete ? false : null };
}

const MAX_PAGE_FILES = 15;

/**
 * The official page of the file (deeplink): its text and the documents it links, each one
 * identified by the file name the server returns for its first bytes. A plain GET is enough
 * (no browser; H-004).
 */
async function fetchOfficialPage(http: HttpClient, url: string | null): Promise<OfficialPage | null> {
  if (url === null || !/^https?:\/\//.test(url)) return null;
  let html: string;
  let finalUrl = url;
  try {
    const res = await http.get(url, { cache: 'revalidate', maxAgeMs: 6 * 3_600_000, expect: EXPECT.html, timeoutMs: 60_000, retries: 2 });
    html = res.body.toString('utf8');
    finalUrl = res.finalUrl || url;
  } catch (err) {
    return { url, text: null, files: null, linkCount: 0, error: (err as Error).message };
  }
  const text = htmlToText(html);
  if (/Request Rejected/i.test(text)) return { url, text: null, files: null, linkCount: 0, error: 'El WAF rechazó la petición de la página' };
  const files: PageFile[] = [];
  const links = pageDocumentLinks(html, finalUrl);
  for (const link of links.slice(0, MAX_PAGE_FILES)) {
    try {
      const r = await http.get(link, { cache: 'no-store', range: { start: 0, end: 1023 }, timeoutMs: 30_000, retries: 1 });
      const isHtml = /html/i.test(r.contentType ?? '') || detectFormat(r.body) === 'html';
      files.push({ url: link, status: r.status, filename: contentDispositionFilename(r.headers['content-disposition']), ok: r.body.length > 0 && !isHtml });
    } catch (err) {
      files.push({ url: link, status: err instanceof HttpError ? err.status : null, filename: null, ok: false });
    }
  }
  return { url, text, files, linkCount: links.length, error: null };
}

function initialDiagnosis(cause: FailureCause, status: number | null, serverMessage: string | null): FailureDiagnosis {
  return {
    checked_at: new Date().toISOString(),
    cause,
    http_status: status,
    server_message: serverMessage,
    history: { requests: 0, first: null, last: null, ok: 0, waf: 0, statuses: [] },
    alternate: null,
    official_page: null,
  };
}

/**
 * Tries everything reasonable for a document that failed, and records it (FailureDiagnosis):
 * the same path on the other official domain (if it works, the document is downloaded from
 * there), whether the official page of the file lists it, and the request history of the link.
 */
async function diagnoseFailure(
  http: HttpClient,
  db: CommandContext['db'],
  key: string,
  doc: DocumentResult,
  page: () => Promise<OfficialPage | null>,
): Promise<DocumentResult> {
  const base = doc.diagnosis ?? initialDiagnosis(failureCause({ status: doc.http_status }, null), doc.http_status, null);
  let result: DocumentResult = doc;
  let alternate: FailureDiagnosis['alternate'] = null;
  const altUrl = base.cause === 'origin_server_error' || base.cause === 'not_found' ? alternateHostUrl(doc.url_official) : null;
  if (altUrl !== null) {
    const alt = await fetchDocument(http, key, { ...doc, url_official: altUrl });
    alternate = { url: altUrl, status: alt.http_status, server_message: alt.diagnosis?.server_message ?? null, ok: alt.status === 'downloaded' };
    if (alt.status === 'downloaded') {
      result = {
        ...alt,
        note: [alt.note, `El enlace del XML falló (HTTP ${doc.http_status ?? '?'}); descargado del dominio oficial alternativo`].filter(Boolean).join(' · '),
      };
    }
  }
  const p = await page();
  let officialPage: FailureDiagnosis['official_page'] = null;
  if (p !== null) {
    const files = p.files ?? [];
    const evidence = pageFileEvidence(doc.title, files, p.linkCount);
    const match = evidence.match;
    // By file name (server header) first; by the name shown on the page only for documents the
    // page lists by name (annexes, other documents: PCAP and PPT appear as a generic "Pliego").
    const byText = p.text !== null && (doc.kind === 'general' || doc.kind === 'additional') && listedOnPage(doc.title, p.text);
    // "Not listed" is only stated when the name of EVERY linked file was identified: a link that
    // did not answer (e.g. rejected by the WAF) could be this very document.
    const identified = files.filter((f) => f.filename !== null).length;
    const listed = p.text === null ? null : byText ? true : evidence.listed;
    officialPage = {
      url: p.url,
      checked: p.text !== null,
      listed,
      files_checked: files.length,
      files_identified: identified,
      match: match === null ? null : { url: match.url, status: match.status, ok: match.ok },
      error: p.error,
    };
    if (result.status !== 'downloaded' && match?.ok === true) {
      const fromPage = await fetchDocument(http, key, { ...doc, url_official: match.url });
      if (fromPage.status === 'downloaded') {
        result = {
          ...fromPage,
          note: [fromPage.note, `El enlace del XML falló (HTTP ${doc.http_status ?? '?'}); descargado del enlace de la página oficial del expediente`].filter(Boolean).join(' · '),
        };
      }
    }
  }
  const diagnosis: FailureDiagnosis = { ...base, history: db.httpHistory(doc.url_official), alternate, official_page: officialPage };
  return { ...result, diagnosis };
}

async function pool<T, R>(items: T[], n: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(n, items.length) }, async () => {
    for (;;) {
      const i = next++;
      if (i >= items.length) return;
      out[i] = await fn(items[i] as T);
    }
  });
  await Promise.all(workers);
  return out;
}

function readJson<T>(file: string, hint: string): T {
  if (!existsSync(file)) throw new Error(`Falta ${toRepoRelative(file)}: ${hint}`);
  return JSON.parse(readFileSync(file, 'utf8')) as T;
}

export interface DocumentsItem {
  key: string;
  classification_status: string;
  documents: DocumentResult[];
}

/**
 * Merges a partial run (`--keys`) into the previous documents.json so that the other
 * expedientes are not lost. `order` is the list of keys still eligible for download, in
 * classification order: previous entries outside it are dropped, fresh entries win.
 */
export function mergeDocumentItems(previous: readonly DocumentsItem[], fresh: readonly DocumentsItem[], order: readonly string[]): DocumentsItem[] {
  const byKey = new Map<string, DocumentsItem>();
  for (const it of previous) byKey.set(it.key, it);
  for (const it of fresh) byKey.set(it.key, it);
  return order.flatMap((k) => {
    const it = byKey.get(k);
    return it ? [it] : [];
  });
}

export async function run(ctx: CommandContext): Promise<number> {
  const { args, db, log, runId } = ctx;
  assertKnownFlags(args, COMMAND_FLAGS['download-documents']);
  const date = requireDate(args);
  const includePending = getBool(args, 'include-pending');
  const onlyKeys = getList(args, 'keys');
  const dir = processedDirFor(date);
  const classification = readJson<{ items: ClassifiedItem[] }>(path.join(dir, 'classification.json'), 'ejecuta antes pnpm run classify');
  const scrapeItems = new Map<string, ScrapeItem>();
  for (const f of ['scrape-candidates.json', 'scrape-review.json']) {
    for (const it of readJson<{ items: ScrapeItem[] }>(path.join(dir, f), 'ejecuta antes pnpm run scrape').items) scrapeItems.set(it.key, it);
  }
  const eligible = classification.items.filter(
    (c) => c.status === 'selected' || c.status === 'uncertain' || (includePending && (c.status === 'pending' || c.status === 'invalid')),
  );
  const wanted = eligible.filter((c) => onlyKeys === undefined || onlyKeys.includes(c.key));
  const skipped = classification.items.filter((c) => !eligible.includes(c)).map((c) => ({ key: c.key, status: c.status }));
  const http = new HttpClient({ db, logger: log, runId });
  const fresh: DocumentsItem[] = [];
  const failures: string[] = [];

  for (const c of wanted) {
    const item = scrapeItems.get(c.key);
    if (!item) {
      failures.push(`${c.key}: no está en los archivos del scrape`);
      continue;
    }
    const planned = planDocuments(item);
    const fetched = await pool(planned, CONCURRENCY, (d) => fetchDocument(http, c.key, d));
    // Failures are diagnosed (other official domain, official page, request history). The official
    // page is requested at most once per file, and only if some document failed.
    let pageOnce: Promise<OfficialPage | null> | undefined;
    const page = (): Promise<OfficialPage | null> => (pageOnce ??= fetchOfficialPage(http, item.record.link));
    const docs: DocumentResult[] = [];
    for (const d of fetched) docs.push(d.status === 'downloaded' ? d : await diagnoseFailure(http, db, c.key, d, page));
    for (const d of docs) {
      if (d.status !== 'downloaded') db.recordError({ runId, stage: 'download-documents', ref: `${c.key}:${d.id}`, message: d.note ?? d.status });
    }
    fresh.push({ key: c.key, classification_status: c.status, documents: docs });
    const n = (s: DocumentStatus) => docs.filter((d) => d.status === s).length;
    log.info(`${c.key}: ${docs.length} documentos`, { downloaded: n('downloaded'), unavailable: n('unavailable'), error: n('error') });
  }

  // A partial run (--keys) keeps the previous result of every other eligible expediente.
  const outFile = path.join(dir, 'documents.json');
  const previous = onlyKeys !== undefined && existsSync(outFile) ? readJson<{ items: DocumentsItem[] }>(outFile, '').items : [];
  const results = mergeDocumentItems(previous, fresh, eligible.map((c) => c.key));
  const all = results.flatMap((r) => r.documents);
  const count = (pred: (d: DocumentResult) => boolean) => all.filter(pred).length;
  const counts = {
    items: results.length,
    documents: all.length,
    downloaded: count((d) => d.status === 'downloaded'),
    unavailable: count((d) => d.status === 'unavailable'),
    error: count((d) => d.status === 'error'),
    hash_match: count((d) => d.hash_check === 'match'),
    hash_mismatch: count((d) => d.hash_check === 'mismatch'),
    items_without_pcap: results.filter((r) => !r.documents.some((d) => d.type === 'PCAP' && d.status === 'downloaded')).map((r) => r.key),
    items_without_ppt: results.filter((r) => !r.documents.some((d) => d.type === 'PPT' && d.status === 'downloaded')).map((r) => r.key),
  };
  await writeJsonAtomic(outFile, {
    schema: DOCUMENTS_SCHEMA,
    analysis_date: date,
    generated_at: new Date().toISOString(),
    run_id: runId,
    include_pending: includePending,
    counts,
    http: http.stats,
    skipped,
    failures,
    items: results,
  });
  process.stdout.write(
    [
      `download-documents ${date} → ${toRepoRelative(path.join(dir, 'documents.json'))}`,
      `  expedientes ${counts.items} · documentos ${counts.documents}: descargados ${counts.downloaded}, no disponibles ${counts.unavailable}, errores ${counts.error}`,
      `  DocumentHash: coinciden ${counts.hash_match}, NO coinciden ${counts.hash_mismatch}`,
      `  sin PCAP descargado: ${counts.items_without_pcap.length} · sin PPT descargado: ${counts.items_without_ppt.length}`,
      ...failures.map((f) => `  ERROR ${f}`),
      '',
    ].join('\n'),
  );
  return failures.length > 0 ? 1 : 0;
}
