import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { pipelineDestination } from './blocked-sources.ts';
import { PATHS, processedDirFor, toRepoRelative } from './config.ts';
import { ArgError, assertKnownFlags, getString, requireDate } from './lib/args.ts';
import { COMMAND_FLAGS } from './lib/flags.ts';
import { writeJsonAtomic } from './lib/fs.ts';
import type { CommandContext } from './main.ts';
import type { DiscardedItem, ScrapeItem } from './scrape.ts';
import type { Dataset } from '../src/lib/schema.ts';

const HTTPS = z.url({ protocol: /^https$/ }).refine((value) => {
  const url = new URL(value);
  return !url.username && !url.password;
});
const text = z.string().trim().min(1);
const itemSchema = z.strictObject({
  title: text.nullable(),
  url: HTTPS,
  expediente: text.nullable(),
  organo: text.nullable(),
  fields: z.array(z.strictObject({ label: text, value: text })),
  documents: z.array(z.strictObject({ label: text.nullable(), url: HTTPS })),
});
const captureSchema = z.strictObject({
  schema: z.literal('impulsax-captura-manual/1'),
  portal: z.enum(['madrid', 'placsp', 'seleccion']),
  captured_at: z.iso.datetime(),
  page_url: HTTPS,
  page_title: text.nullable(),
  items: z.array(itemSchema),
  selected_text: text.nullable(),
}).refine(({ items, selected_text }) => items.length > 0 || selected_text !== null, 'Captura vacía.');

interface LocalTender {
  key: string;
  expediente: string | null;
  title: string | null;
  organo: string | null;
  url: string | null;
  initial: string | null;
}

function normalize(value: string | null): string | null {
  return value?.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim() || null;
}

function urlKey(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '');
    if (/^contrataciondel(?:estado\.es|sectorpublico\.gob\.es)$/.test(host)) {
      const id = url.searchParams.get('idEvl');
      return url.searchParams.get('uri') === 'deeplink:detalle_licitacion' && id ? `placsp:${id}` : null;
    }
    if (host === 'contratos-publicos.comunidad.madrid' && /^\/contrato-publico\/[^/]+\/?$/.test(url.pathname)) {
      return host + url.pathname.replace(/\/$/, '');
    }
    // For other portals, a query parameter may be the only identifier of the tender.
    return null;
  } catch {
    return null;
  }
}

export function findManualMatches(item: z.infer<typeof itemSchema>, records: readonly LocalTender[]) {
  const url = urlKey(item.url);
  const exactUrl = url ? records.filter((record) => urlKey(record.url) === url) : [];
  if (exactUrl.length) return { method: 'url', matches: exactUrl };
  const expediente = normalize(item.expediente);
  if (!expediente) return { method: null, matches: [] };
  const title = normalize(item.title);
  const organo = normalize(item.organo);
  const sameNumber = records.filter((record) => normalize(record.expediente) === expediente);
  const corroborated = sameNumber.filter((record) =>
    (title !== null && normalize(record.title) === title) || (organo !== null && normalize(record.organo) === organo));
  if (corroborated.length) return { method: 'expediente_y_titulo_u_organo', matches: corroborated };
  return { method: sameNumber.length ? 'solo_expediente' : null, matches: sameNumber };
}

function readItems<T>(dir: string, file: string, date: string): T[] {
  const filename = path.join(dir, file);
  if (!existsSync(filename)) throw new Error(`Falta ${toRepoRelative(filename)}. Ejecuta antes el scrape del ${date}.`);
  const data = JSON.parse(readFileSync(filename, 'utf8')) as { analysis_date?: string; items?: T[] };
  if (data?.analysis_date !== date || !Array.isArray(data.items)) throw new Error(`Extracción local inválida: ${file}`);
  return data.items;
}

export async function run({ args, log }: CommandContext): Promise<number> {
  assertKnownFlags(args, COMMAND_FLAGS['review-capture']);
  const date = requireDate(args);
  const file = getString(args, 'file');
  if (!file) throw new ArgError('Falta --file con la ruta del JSON descargado en el navegador.');
  const stat = statSync(file);
  if (!stat.isFile() || stat.size > 2_000_000) throw new ArgError('La captura debe ser un archivo JSON de hasta 2 MB.');
  const bytes = readFileSync(file);
  const capture = captureSchema.parse(JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')));
  const dir = processedDirFor(date);
  const kept = [
    ...readItems<ScrapeItem>(dir, 'scrape-candidates.json', date),
    ...readItems<ScrapeItem>(dir, 'scrape-review.json', date),
  ];
  const discarded = readItems<DiscardedItem>(dir, 'scrape-discarded.json', date);
  const records = new Map<string, LocalTender>();
  for (const item of kept) {
    records.set(item.key, { key: item.key, expediente: item.record.folder_id, title: item.record.title ?? item.record.project.name,
      organo: item.record.party.name, url: item.official_url ?? item.record.link, initial: item.publication.initial });
  }
  for (const item of discarded) {
    records.set(item.key, { key: item.key, expediente: item.folder_id, title: item.title,
      organo: item.contracting_body, url: item.official_url, initial: item.initial });
  }
  const exported = path.join(dir, 'tenders.json');
  const dataset = existsSync(exported)
    ? JSON.parse(readFileSync(exported, 'utf8')) as Pick<Dataset, 'tenders' | 'review' | 'excluded'> : null;
  const discardedReasons = new Map(discarded.map(({ key, reason_label }) => [key, reason_label]));
  const index = [...records.values()];
  const items = capture.items.map((item) => {
    const { method, matches } = findManualMatches(item, index);
    const status = matches.length === 0 ? 'sin_coincidencia_local'
      : matches.length === 1 && method !== 'solo_expediente' ? 'coincidencia_local' : 'revision_manual';
    return { item, status, method, matches: matches.map((match) => ({
      ...match, pipeline: pipelineDestination(match.key, dataset, discardedReasons),
    })) };
  });
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const report = path.join(PATHS.raw, 'capturas-manuales', date, `${sha256}.json`);
  await writeJsonAtomic(report, {
    schema: 'impulsax-revision-captura/1', fecha_del_scrape: date, registros_locales: records.size,
    captura_sha256: sha256, portal: capture.portal, capturada_en: capture.captured_at, pagina: capture.page_url,
    titulo_pagina: capture.page_title, texto_para_revision: capture.selected_text, items,
  });
  log.info(`Captura cotejada con ${records.size} registros locales del ${date}. Informe: ${toRepoRelative(report)}`);
  return 0;
}
