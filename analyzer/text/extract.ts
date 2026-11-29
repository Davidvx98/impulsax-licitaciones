/**
 * Text extraction of downloaded documents (Phase 6, SPEC §7).
 *
 * - PDF: analyzer/pdf/extract_text.py (PyMuPDF) run with the project venv in isolated mode
 *   (`-I`, CLAUDE.md §3). OCR is not attempted here: a PDF without text is flagged needs_ocr.
 * - DOCX: text of word/document.xml (paragraphs), read with yauzl; nothing is executed.
 * - ZIP archives: inner PDF/DOCX members are copied out (flat, sanitised names, size limits)
 *   next to the archive and processed as derived documents of the same official URL.
 *
 * Every output is data/processed/<date>/text/<key>/<docId>.json with the same shape
 * ({ ok, pages, has_text, needs_ocr, page_texts[{page, chars, images, text, tables}] })
 * plus the sha256 of the source, so a document is only re-extracted when it changes.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Readable } from 'node:stream';
import yauzl from 'yauzl';
import { PATHS, ROOT_DIR, toRepoRelative } from '../../scraper/config.ts';
import { sha256, writeJsonAtomic } from '../../scraper/lib/fs.ts';

export interface PageText {
  page: number;
  chars: number;
  images: number;
  text: string;
  tables: string[][][];
}

export interface TextFile {
  ok: boolean;
  error?: string;
  pages?: number;
  has_text?: boolean;
  needs_ocr?: boolean;
  pages_without_text?: number[];
  page_texts?: PageText[];
  source?: string;
  source_sha256?: string;
  extractor?: string;
}

export interface TextJob {
  key: string;
  docId: string;
  /** Absolute path of the document to read. */
  file: string;
  format: 'pdf' | 'docx';
  /** Absolute output path. */
  out: string;
  sha256: string;
}

const MAX_MEMBER_BYTES = 150 * 1024 * 1024;
const MAX_MEMBERS = 60;

export function pythonPath(): string {
  const exe = process.platform === 'win32' ? path.join(ROOT_DIR, '.venv', 'Scripts', 'python.exe') : path.join(ROOT_DIR, '.venv', 'bin', 'python');
  if (!existsSync(exe)) {
    throw new Error(`No existe ${toRepoRelative(exe)}. Instala PyMuPDF: python -m venv .venv && .venv\\Scripts\\python.exe -m pip install -r requirements.txt`);
  }
  return exe;
}

/** True when the output exists, is readable and was produced from the same source bytes. */
export function isUpToDate(out: string, sourceSha: string): boolean {
  if (!existsSync(out)) return false;
  try {
    const t = JSON.parse(readFileSync(out, 'utf8')) as TextFile;
    return t.source_sha256 === sourceSha;
  } catch {
    return false;
  }
}

/** Runs the PyMuPDF extractor on a batch of PDFs (one Python process for the whole batch). */
export function extractPdfs(jobs: TextJob[]): void {
  const pdfs = jobs.filter((j) => j.format === 'pdf');
  if (pdfs.length === 0) return;
  const jobFile = path.join(PATHS.processed, '.tmp-text-jobs.json');
  writeFileSyncAtomic(jobFile, JSON.stringify(pdfs.map((j) => ({ in: j.file, out: j.out, source_rel: toRepoRelative(j.file) }))));
  let r: ReturnType<typeof spawnSync>;
  try {
    r = spawnSync(pythonPath(), ['-I', path.join(ROOT_DIR, 'analyzer', 'pdf', 'extract_text.py'), 'extract', jobFile], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      timeout: 30 * 60_000,
    });
  } finally {
    // The job list is only an input for the Python process: never leave it behind.
    rmSync(jobFile, { force: true });
  }
  if (r.status !== 0) throw new Error(`extract_text.py terminó con código ${r.status}: ${(r.stderr || r.error?.message || '').slice(0, 2000)}`);
  // Stamp each output with the sha256 of its source (idempotency).
  for (const j of pdfs) {
    if (!existsSync(j.out)) throw new Error(`extract_text.py no escribió ${toRepoRelative(j.out)}`);
    const t = JSON.parse(readFileSync(j.out, 'utf8')) as TextFile;
    t.source_sha256 = j.sha256;
    writeFileSyncAtomic(j.out, JSON.stringify(t));
  }
}

function writeFileSyncAtomic(file: string, data: string): void {
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, data, 'utf8');
  renameSync(tmp, file);
}

async function readZipMembers(file: string): Promise<{ zip: yauzl.ZipFile; entries: yauzl.Entry[] }> {
  const zip = await yauzl.openPromise(file, { lazyEntries: true, autoClose: false, validateEntrySizes: true, strictFileNames: false });
  const entries: yauzl.Entry[] = [];
  for await (const e of zip.eachEntry()) entries.push(e);
  return { zip, entries };
}

async function readMember(zip: yauzl.ZipFile, entry: yauzl.Entry): Promise<Buffer> {
  if (entry.uncompressedSize > MAX_MEMBER_BYTES) throw new Error(`${entry.fileName}: demasiado grande (${entry.uncompressedSize} B)`);
  const stream: Readable = await zip.openReadStreamPromise(entry);
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(c as Buffer);
  return Buffer.concat(chunks);
}

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** Plain text of a DOCX (word/document.xml), paragraphs separated by new lines. */
export function docxXmlToText(xml: string): string {
  const body = xml
    .replace(/<w:tab\/>/g, '\t')
    .replace(/<w:br[^>]*\/>/g, '\n')
    .replace(/<\/w:p>/g, '\n')
    .replace(/<\/w:tr>/g, '\n')
    .replace(/<\/w:tc>/g, ' | ')
    .replace(/<[^>]+>/g, '');
  return decodeXmlEntities(body).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export async function extractDocx(job: TextJob): Promise<void> {
  const { zip, entries } = await readZipMembers(job.file);
  try {
    const doc = entries.find((e) => e.fileName === 'word/document.xml');
    if (!doc) throw new Error('No es un DOCX (falta word/document.xml)');
    const text = docxXmlToText((await readMember(zip, doc)).toString('utf8'));
    const out: TextFile = {
      ok: true,
      pages: 1,
      has_text: text.length > 25,
      needs_ocr: false,
      pages_without_text: [],
      page_texts: [{ page: 1, chars: text.length, images: 0, text, tables: [] }],
      source: toRepoRelative(job.file),
      source_sha256: job.sha256,
      extractor: 'docx word/document.xml (sin paginación: todo el texto es la «página» 1)',
    };
    await writeJsonAtomic(job.out, out);
  } finally {
    zip.close();
  }
}

export interface ZipInspection {
  kind: 'docx' | 'xlsx' | 'odf' | 'archive' | 'unknown';
  /** Inner documents copied out of an archive (absolute paths). */
  members: { name: string; file: string; format: 'pdf' | 'docx'; sha256: string; bytes: number }[];
  skipped: string[];
}

function safeName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? 'documento';
  return base.normalize('NFC').replace(/[^\w.\- ]+/g, '_').replace(/\s+/g, '_').slice(0, 120) || 'documento';
}

/** Classifies a PK file and, for archives, copies inner PDF/DOCX members out (flat names). */
export async function inspectZip(file: string, outDir: string, prefix: string): Promise<ZipInspection> {
  const { zip, entries } = await readZipMembers(file);
  try {
    const names = entries.map((e) => e.fileName);
    if (names.includes('word/document.xml')) return { kind: 'docx', members: [], skipped: [] };
    if (names.some((n) => n.startsWith('xl/'))) return { kind: 'xlsx', members: [], skipped: [] };
    if (names.includes('mimetype') && names.includes('content.xml')) return { kind: 'odf', members: [], skipped: [] };
    const members: ZipInspection['members'] = [];
    const skipped: string[] = [];
    for (const [i, e] of entries.entries()) {
      if (e.fileName.endsWith('/')) continue;
      const lower = e.fileName.toLowerCase();
      const format = lower.endsWith('.pdf') ? 'pdf' : lower.endsWith('.docx') ? 'docx' : null;
      if (format === null || members.length >= MAX_MEMBERS) {
        skipped.push(e.fileName);
        continue;
      }
      const data = await readMember(zip, e);
      if (format === 'pdf' && !data.subarray(0, 1024).toString('latin1').includes('%PDF-')) {
        skipped.push(`${e.fileName} (sin firma PDF)`);
        continue;
      }
      const target = path.join(outDir, `${prefix}__${String(i).padStart(2, '0')}_${safeName(e.fileName)}`);
      if (!existsSync(target)) {
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, data, { flag: 'wx' });
      }
      members.push({ name: e.fileName, file: target, format, sha256: sha256(data), bytes: data.length });
    }
    return { kind: members.length > 0 || skipped.length > 0 ? 'archive' : 'unknown', members, skipped };
  } finally {
    zip.close();
  }
}
