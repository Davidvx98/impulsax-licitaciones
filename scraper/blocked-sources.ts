/**
 * `pnpm run blocked-sources --date=YYYY-MM-DD [--max-budget=N] [--offline]`
 *
 * The tenders of the sources that block automated access (RV-S and RV2, 30/11/2026: an antibot,
 * robots.txt on the API, a catalogue search that answers 403, a platform whose DNS does not
 * resolve…), obtained by the legitimate route each one leaves open, with the link to open every
 * tender by hand and the entry links of each source for a manual check. Nothing is scraped
 * from a blocked portal and no protection is bypassed:
 * - Euskadi (KontratazioA): the official, documented API api.euskadi.eus/procurements (no token).
 *   It filters on the LAST publication date, so it is read ordered by firstPublicationDate.
 * - Portal de la Contratación Pública de la Comunidad de Madrid (antibot): its tenders reach the
 *   Plataforma de Contratación del Sector Público by aggregation (feed 1044).
 * - Castilla y León, Canarias and Aragón: their bodies publish in the Plataforma (feeds 643 and
 *   1143); the community comes from the postal code or NUTS of the official XML, re-read from the
 *   pages kept on disk.
 * - Plataforma de Contratación (robots.txt «Disallow: /»): the documents of the date that the
 *   pipeline could not obtain, with the official page to open them by hand.
 * The PLACSP-based sources use only the local outputs of `scrape` and `export` (no request);
 * Euskadi makes ~1 request per second to its API (cached; `--offline` uses only the cache).
 *
 * Output: data/processed/<date>/blocked-sources.json, data/exports/<date>/blocked-sources.csv
 * and data/exports/<date>/fuentes-bloqueadas.md (clickable links).
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DEFAULT_MAX_BUDGET, PATHS, processedDirFor, toRepoRelative } from './config.ts';
import { assertKnownFlags, getBool, requireDate } from './lib/args.ts';
import { geoOf } from './lib/codes.ts';
import { addDays, toZonedDateTime } from './lib/dates.ts';
import { COMMAND_FLAGS } from './lib/flags.ts';
import { writeFileAtomic, writeJsonAtomic } from './lib/fs.ts';
import { HttpClient } from './lib/http.ts';
import { toCsv } from './export.ts';
import { assessRelevance, hasPositiveSignal, loadRelevanceReference, type RelevanceReference } from './filters/relevance.ts';
import { parseFeedPage } from './parsers/codice.ts';
import { ZipPageStore } from './sources/pages.ts';
import type { CommandContext } from './main.ts';
import type { DiscardedItem, ScrapeItem } from './scrape.ts';
import type { DocumentResult } from './documents.ts';
import type { ScrapedRecord } from './types.ts';
import type { Dataset } from '../src/lib/schema.ts';

export const BLOCKED_SOURCES_SCHEMA = 'impulsax-blocked-sources/1';

export type BlockedSourceId = 'euskadi' | 'madrid' | 'castilla_leon' | 'canarias' | 'aragon' | 'placsp_documentos';

export interface ManualLink {
  label: string;
  url: string;
  /** What was seen when it was checked (date, HTTP, report), or why it does not work. */
  note: string;
}

export interface BlockedSourceDefinition {
  id: BlockedSourceId;
  name: string;
  /** What blocks the automated access (verified). */
  blocked: string;
  /** How this command gets the same tenders. */
  route: string;
  manual_links: ManualLink[];
}

/**
 * The blocked sources and their entry links for a manual check (single place). Every link was
 * opened on 30/11/2026 by the agents of RV2 or by the main session; the note says what answered.
 */
export const BLOCKED_SOURCES: readonly BlockedSourceDefinition[] = [
  {
    id: 'euskadi',
    name: 'Euskadi · KontratazioA (catálogo de datos abiertos)',
    blocked: 'El buscador del catálogo (opendata.euskadi.eus/catalogo/-/busqueda) responde 403 también con Chrome; el catálogo se genera con JavaScript.',
    route: 'API oficial documentada api.euskadi.eus/procurements/contracting-notices (sin token), ordenada por fecha de primera publicación.',
    manual_links: [
      { label: 'KontratazioA: portal de contratación de Euskadi (buscador de anuncios)', url: 'https://www.contratacion.euskadi.eus/inicio/', note: 'HTTP 200 el 30/11/2026 (RV2-H2)' },
      { label: 'Catálogo de datos abiertos de contratación (ábrelo con el navegador)', url: 'https://opendata.euskadi.eus/datu-katalogoa/?r01kQry=tC:euskadi;tT:ds_contrataciones', note: 'HTTP 200; la lista se genera con JavaScript (RV2-H2, Chrome)' },
      { label: 'Contrataciones de los últimos 90 días (JSON, diario)', url: 'https://opendata.euskadi.eus/contenidos/ds_contrataciones/ultimas_contrataciones_admin/opendata/contratos.json', note: 'HTTP 200, 1,4 MB (RV2-H2)' },
      { label: 'Documentación de la API de contrataciones', url: 'https://opendata.euskadi.eus/api-procurements/?api=procurements', note: 'HTTP 200, Swagger (RV2-H2)' },
    ],
  },
  {
    id: 'madrid',
    name: 'Comunidad de Madrid · Portal de la Contratación Pública',
    blocked: 'El formulario de búsqueda por fecha activa un sistema antibot («Submission failed») y rechaza el envío automatizado (RV2-H3, dos intentos).',
    route: 'Los anuncios del portal llegan a la Plataforma de Contratación del Sector Público por agregación (feed 1044): registros cuyo enlace oficial es contratos-publicos.comunidad.madrid.',
    manual_links: [
      { label: 'Buscador de contratos (filtra por «Fecha de publicación en el Portal»)', url: 'https://contratos-publicos.comunidad.madrid/contratos', note: 'HTTP 200; a mano funciona, el envío automatizado lo bloquea el antibot (RV2-H3)' },
      { label: 'Portada del portal', url: 'https://contratos-publicos.comunidad.madrid/', note: 'HTTP 200 (RV2-H3)' },
    ],
  },
  {
    id: 'castilla_leon',
    name: 'Castilla y León · datos abiertos de contratación',
    blocked: 'El robots.txt de analisis.datosabiertos.jcyl.es prohíbe /api/ a los agentes; sus conjuntos de contratación se actualizaron por última vez el 03/11/2026.',
    route: 'Los órganos de Castilla y León publican en la Plataforma de Contratación (feeds 643 y 1143): registros cuyo código postal o NUTS es de Castilla y León.',
    manual_links: [
      { label: 'Portal de datos abiertos: búsqueda «licitación»', url: 'https://analisis.datosabiertos.jcyl.es/explore/?search=licitaci%C3%B3n', note: 'HTTP 200 con navegador; 23 resultados (RV2-H3)' },
      { label: 'Contratación administrativa de la Junta (enlaza a la Plataforma)', url: 'https://contratacion.jcyl.es/web/es/contratacion-administrativa.html', note: 'HTTP 200 (RV2-H3)' },
    ],
  },
  {
    id: 'canarias',
    name: 'Canarias · plataforma y datos abiertos',
    blocked: 'contratacion.gobiernodecanarias.org no resuelve el DNS; el catálogo de datos abiertos solo tiene adjudicaciones, con un mes de retraso.',
    route: 'Los órganos de Canarias publican en la Plataforma de Contratación (feeds 643 y 1143): registros cuyo código postal o NUTS es de Canarias.',
    manual_links: [
      { label: 'Datos abiertos de Canarias: búsqueda «licitaciones» (API CKAN, JSON)', url: 'https://datos.canarias.es/catalogos/general/api/3/action/package_search?q=licitaciones', note: 'HTTP 200; solo adjudicaciones (RV2-H3)' },
      { label: 'Plataforma de contratación del Gobierno de Canarias', url: 'https://contratacion.gobiernodecanarias.org/', note: 'No resolvía el DNS el 30/11/2026 (RV2-H3)' },
    ],
  },
  {
    id: 'aragon',
    name: 'Aragón · datos abiertos de contratación',
    blocked: 'El robots.txt de opendata.aragon.es prohíbe GA_OD_Core; los «Anuncios del perfil del contratante» terminan el 12/02/2021 porque desde entonces se publica en la Plataforma.',
    route: 'Los órganos de Aragón publican en la Plataforma de Contratación (feeds 643 y 1143): registros cuyo código postal o NUTS es de Aragón.',
    manual_links: [
      { label: 'Ficha del conjunto «Anuncios del perfil del contratante» (API CKAN, JSON)', url: 'https://opendata.aragon.es/aod/api/3/action/package_show?id=anuncios-del-perfil-del-contratante-del-gobierno-de-aragon', note: 'HTTP 200; datos hasta el 12/02/2021 (RV2-H3)' },
    ],
  },
  {
    id: 'placsp_documentos',
    name: 'Plataforma de Contratación · documentos que el pipeline no pudo obtener',
    blocked: 'El robots.txt de contrataciondelestado.es es «Disallow: /» (P-008): no se abren sus páginas con navegador automatizado. Algunos enlaces de documentos fallan en el origen (HTTP 500).',
    route: 'documents.json de la fecha: cada documento no descargado, con la página oficial de su expediente para abrirlo a mano.',
    manual_links: [
      { label: 'Plataforma de Contratación del Sector Público (buscadores de licitaciones)', url: 'https://contrataciondelestado.es/wps/portal/plataforma', note: 'Enlazada desde contratacion.jcyl.es (RV2-H3); robots.txt «Disallow: /» para rastreadores' },
    ],
  },
];

const COMMUNITY_OF: Partial<Record<BlockedSourceId, string>> = { castilla_leon: 'Castilla y León', canarias: 'Canarias', aragon: 'Aragón' };
const MADRID_PORTAL_HOST = 'contratos-publicos.comunidad.madrid';
export const EUSKADI_API = 'https://api.euskadi.eus/procurements/contracting-notices';
/** Statuses of the Euskadi API that are a call for tenders (open or with the deadline passed). */
const EUSKADI_TENDER_STATUSES = new Set(['Abierto / Plazo de presentación', 'Plazo cerrado']);

export interface BlockedItem {
  source: BlockedSourceId;
  id: string;
  expediente: string | null;
  title: string;
  contracting_body: string | null;
  /** Initial publication date. */
  published: string | null;
  phase: string;
  budget_without_tax: number | null;
  cpv: string[];
  /** Technology signal: CPV or keyword of the project's reference lists, or none. */
  tic_signal: 'cpv' | 'palabra_clave' | 'ninguna';
  below_limit: boolean | null;
  /** Key of the same record in the Plataforma (null if it is not there). */
  placsp_key: string | null;
  /** What the pipeline did with it. */
  pipeline: string;
  /** Link to open it by hand. */
  url: string;
}

export interface BlockedSourceReport extends BlockedSourceDefinition {
  status: 'ok' | 'failed';
  error?: string;
  consulted_at: string;
  items: BlockedItem[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Pure helpers (tested in tests/scraper/blocked-sources.test.ts)
// ─────────────────────────────────────────────────────────────────────────────

/** Notice id of a KontratazioA link («…/anuncio_contratacion/expjaso767386/…» → expjaso767386). */
export function euskadiNoticeKey(url: string | null | undefined): string | null {
  return /\/anuncio_contratacion\/([a-z0-9_]+)\//i.exec(url ?? '')?.[1]?.toLowerCase() ?? null;
}

/** URL of one page of the Euskadi API: every notice whose last publication is after `date − 1`, newest first. */
export function euskadiPageUrl(date: string, page: number): string {
  return `${EUSKADI_API}?publication-date.gt=${addDays(date, -1)}&itemsOfPage=50&orderBy=firstPublicationDate&orderType=DESC&currentPage=${page}`;
}

/** The record of the Plataforma that matches a Euskadi notice. */
export interface PlacspMatch {
  key: string;
  destination: string;
  cpv: string[];
  tic: BlockedItem['tic_signal'];
}

export interface EuskadiNotice {
  id: number;
  code?: string;
  object?: string;
  firstPublicationDate?: string;
  entity?: { name?: string };
  contractingAuthority?: { name?: string };
  contractProcedureStatus?: { name?: string };
  minorContract?: boolean;
  budgetWithoutVAT?: number | null;
  mainEntityOfPage?: string;
}

/** Notices of the page published first on `date`, and whether a later page can still have some. */
export function euskadiPageSlice(items: readonly EuskadiNotice[], date: string, page: number, totalPages: number): { onDate: EuskadiNotice[]; more: boolean } {
  const onDate = items.filter((n) => n.firstPublicationDate === date);
  const oldest = items.reduce<string | null>((m, n) => (n.firstPublicationDate !== undefined && (m === null || n.firstPublicationDate < m) ? n.firstPublicationDate : m), null);
  return { onDate, more: items.length > 0 && page < totalPages && (oldest === null || oldest >= date) };
}

export function ticSignal(record: Pick<ScrapedRecord, 'title' | 'project' | 'lots'>, ref: RelevanceReference): BlockedItem['tic_signal'] {
  const info = assessRelevance(record as ScrapedRecord, ref);
  if (info.cpv_hits.some((h) => h.tier !== 'exclude_hint')) return 'cpv';
  return hasPositiveSignal(info) ? 'palabra_clave' : 'ninguna';
}

/** What the pipeline did with a record of the Plataforma (selected, review, excluded, discarded). */
export function pipelineDestination(key: string, dataset: Pick<Dataset, 'tenders' | 'review' | 'excluded'> | null, discarded: ReadonlyMap<string, string>): string {
  if (dataset?.tenders.some((t) => t.basic.id === key)) return 'Seleccionada';
  if (dataset?.review.some((t) => t.basic.id === key)) return 'Pendiente de revisión';
  const ex = dataset?.excluded?.find((e) => e.id === key);
  if (ex) return `Excluida: ${ex.reason_label}`;
  const reason = discarded.get(key);
  if (reason !== undefined) return `Descartada por el filtro amplio: ${reason}`;
  return dataset === null ? 'Sin dataset de la fecha (falta export)' : 'En el scrape, sin decisión en el dataset';
}

/** Euskadi notice → item, matched with the records of the Plataforma by the notice id of the link. */
export function euskadiItem(n: EuskadiNotice, ref: RelevanceReference, maxBudget: number, placsp: ReadonlyMap<string, PlacspMatch>): BlockedItem {
  const title = (n.object ?? '').replace(/\s+/g, ' ').trim() || '(sin objeto en la API)';
  const status = n.contractProcedureStatus?.name ?? '(sin estado)';
  const isTender = EUSKADI_TENDER_STATUSES.has(status);
  const match = placsp.get(euskadiNoticeKey(n.mainEntityOfPage) ?? '');
  const budget = typeof n.budgetWithoutVAT === 'number' ? n.budgetWithoutVAT : null;
  return {
    source: 'euskadi',
    id: `euskadi-${n.id}`,
    expediente: n.code ?? null,
    title,
    contracting_body: n.entity?.name ?? n.contractingAuthority?.name ?? null,
    published: n.firstPublicationDate ?? null,
    phase: `${status}${n.minorContract ? ' · contrato menor' : ''}`,
    budget_without_tax: budget,
    // The API has no CPV: when the notice is in the Plataforma, its CPV and signal come from there.
    cpv: match?.cpv ?? [],
    tic_signal: match?.tic ?? ticSignal({ title, project: { name: title, cpv: [] } as unknown as ScrapedRecord['project'], lots: [] }, ref),
    below_limit: budget === null ? null : budget <= maxBudget,
    placsp_key: match?.key ?? null,
    pipeline: match
      ? match.destination
      : isTender
        ? n.minorContract
          ? 'NO está en la Plataforma (contrato menor con plazo de ofertas: el feed 1044 de plataformas autonómicas no incluye menores): revisar a mano'
          : 'NO está en la Plataforma: revisar a mano'
        : 'No es una licitación (adjudicación u otra fase): la Plataforma no la sindica como licitación',
    url: n.mainEntityOfPage ?? `${EUSKADI_API}/${n.id}`,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Records of the Plataforma for the date (local outputs of scrape and export)
// ─────────────────────────────────────────────────────────────────────────────

interface PlacspRecord {
  key: string;
  feed: string;
  folder: string | null;
  title: string;
  body: string | null;
  initial: string | null;
  relation: string;
  budget: number | null;
  cpv: string[];
  url: string | null;
  community: string | null;
  tic: BlockedItem['tic_signal'];
}

function readJson<T>(file: string): T | null {
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : null;
}

/** Postal code and NUTS of discarded records, re-read from the raw pages kept on disk (one parse per page). */
async function communitiesOfDiscarded(items: readonly DiscardedItem[]): Promise<Map<string, string | null>> {
  const out = new Map<string, string | null>();
  const byPage = new Map<string, DiscardedItem[]>();
  for (const it of items) {
    const p = it.provenance;
    const k = `${p.raw_path}|${p.zip_member ?? ''}`;
    byPage.set(k, [...(byPage.get(k) ?? []), it]);
  }
  const stores = new Map<string, ZipPageStore>();
  try {
    for (const group of byPage.values()) {
      const p = (group[0] as DiscardedItem).provenance;
      let xml: string | null = null;
      if (p.origin === 'zip' && p.zip_member) {
        let store = stores.get(p.raw_path);
        if (!store) {
          store = await ZipPageStore.open(path.join(PATHS.root, p.raw_path), { url: p.zip_url ?? '', path: p.raw_path, sha256: '', bytes: 0, fromCache: true });
          stores.set(p.raw_path, store);
        }
        xml = (await store.read(p.zip_member)).toString('utf8');
      } else if (existsSync(path.join(PATHS.root, p.raw_path))) {
        xml = readFileSync(path.join(PATHS.root, p.raw_path), 'utf8');
      }
      const entries = xml === null ? [] : parseFeedPage(xml, (group[0] as DiscardedItem).feed).entries;
      for (const it of group) {
        const e = entries.find((x) => x.entry_id === it.entry_id);
        out.set(it.key, e ? geoOf(e.party.postal_code, e.project.nuts?.code ?? null).autonomous_community : null);
      }
    }
  } finally {
    for (const s of stores.values()) s.close();
  }
  return out;
}

async function placspRecords(dir: string, ref: RelevanceReference): Promise<{ records: PlacspRecord[]; discardedReasons: Map<string, string> }> {
  const kept = [
    ...(readJson<{ items: ScrapeItem[] }>(path.join(dir, 'scrape-candidates.json'))?.items ?? []),
    ...(readJson<{ items: ScrapeItem[] }>(path.join(dir, 'scrape-review.json'))?.items ?? []),
  ];
  const discarded = readJson<{ items: DiscardedItem[] }>(path.join(dir, 'scrape-discarded.json'))?.items ?? [];
  const communities = await communitiesOfDiscarded(discarded);
  const records: PlacspRecord[] = kept.map((it) => ({
    key: it.key,
    feed: it.feed,
    folder: it.record.folder_id,
    title: (it.record.title ?? it.record.project.name ?? '(sin título)').replace(/\s+/g, ' ').trim(),
    body: it.record.party.name,
    initial: it.publication.initial,
    relation: it.relation,
    budget: it.budget.tax_exclusive,
    cpv: it.record.project.cpv,
    url: it.official_url ?? it.record.link,
    community: geoOf(it.record.party.postal_code, it.record.project.nuts?.code ?? null).autonomous_community,
    tic: ticSignal(it.record, ref),
  }));
  for (const d of discarded) {
    records.push({
      key: d.key,
      feed: d.feed,
      folder: d.folder_id,
      title: (d.title ?? '(sin título)').replace(/\s+/g, ' ').trim(),
      body: d.contracting_body,
      initial: d.initial,
      relation: d.relation,
      budget: d.budget_without_tax,
      cpv: d.cpv,
      url: d.official_url,
      community: communities.get(d.key) ?? null,
      tic: d.cpv.some((c) => ref.cpv.get(c.slice(0, 8))?.tier === 'core' || ref.cpv.get(c.slice(0, 8))?.tier === 'related') ? 'cpv' : d.signal_strength === 'none' || d.signal_strength === 'exclude_hint_only' ? 'ninguna' : 'palabra_clave',
    });
  }
  return { records, discardedReasons: new Map(discarded.map((d) => [d.key, d.reason_label])) };
}

function hostOf(url: string | null): string | null {
  try {
    return url ? new URL(url).hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Report (Markdown with clickable links)
// ─────────────────────────────────────────────────────────────────────────────

const euros = (n: number | null): string => (n === null ? '—' : `${new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} €`);
const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ');

export function markdownReport(date: string, maxBudget: number, generatedAt: string, sources: readonly BlockedSourceReport[]): string {
  const lines = [
    `# Fuentes que bloquean el acceso automático · ${date}`,
    '',
    `Generado el ${generatedAt} con \`pnpm run blocked-sources --date=${date}\`. Límite de presupuesto: ${euros(maxBudget)} sin IVA.`,
    'Ninguna fuente se ha rastreado saltándose su protección. Cada una se obtiene por la vía que deja abierta (API oficial o la Plataforma de Contratación, donde esos órganos publican). Para revisar a mano, usa los enlaces de entrada de cada fuente y el enlace de cada licitación.',
    'La lista completa, con todas las columnas, está en `blocked-sources.csv`. Aquí se muestran las licitaciones con señal tecnológica.',
    '',
  ];
  for (const s of sources) {
    const shown = s.items.filter((i) => !i.pipeline.startsWith('No es una licitación'));
    const tic = shown.filter((i) => i.tic_signal !== 'ninguna');
    const missing = s.items.filter((i) => i.pipeline.startsWith('NO está en la Plataforma'));
    const notices = s.items.length - shown.length;
    lines.push(`## ${s.name}`, '');
    lines.push(`- **Por qué está bloqueada:** ${s.blocked}`, `- **Cómo se obtiene aquí:** ${s.route}`);
    lines.push(
      `- **Resultado:** ${s.status === 'ok' ? `${shown.length} ${s.id === 'placsp_documentos' ? 'documentos' : 'licitaciones'}${notices > 0 ? ` (y ${notices} anuncios de adjudicación u otras fases, solo en el CSV)` : ''}, ${tic.length} con señal tecnológica${missing.length > 0 ? `, **${missing.length} que no están en la Plataforma**` : s.id === 'euskadi' ? ', ninguna que falte en la Plataforma' : ''}` : `error: ${s.error ?? 'desconocido'}`} (consultado el ${s.consulted_at}).`,
    );
    lines.push('- **Entrar a mano:**');
    for (const l of s.manual_links) lines.push(`  - [${l.label}](${l.url}) · ${l.note}`);
    lines.push('');
    // Missing from the Plataforma first, then the ones with a technology signal (items come sorted).
    const show = [...missing, ...shown.filter((i) => !missing.includes(i))];
    if (show.length > 0) {
      lines.push('| Licitación | Órgano | Publicación | Sin IVA | < límite | Señal | En el pipeline |', '|---|---|---|---|---|---|---|');
      for (const i of show) {
        lines.push(`| [${cell(i.title.slice(0, 110))}](${i.url})${i.expediente ? ` · ${cell(i.expediente)}` : ''} | ${cell(i.contracting_body ?? '—')} | ${i.published ?? '—'} | ${euros(i.budget_without_tax)} | ${i.below_limit === null ? '—' : i.below_limit ? 'sí' : 'no'} | ${i.tic_signal.replace('_', ' ')} | ${cell(i.pipeline)} |`);
      }
      lines.push('');
    }
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Command
// ─────────────────────────────────────────────────────────────────────────────

export async function run(ctx: CommandContext): Promise<number> {
  const { args, db, log, runId } = ctx;
  assertKnownFlags(args, COMMAND_FLAGS['blocked-sources']);
  const date = requireDate(args);
  const offline = getBool(args, 'offline');
  const dir = processedDirFor(date);
  if (!existsSync(path.join(dir, 'scrape-discarded.json'))) throw new Error(`Falta ${toRepoRelative(path.join(dir, 'scrape-discarded.json'))}: ejecuta antes pnpm run scrape --date=${date}`);
  const maxBudgetArg = args.flags.get('max-budget');
  const maxBudget = Number(maxBudgetArg ?? readJson<{ max_budget: number }>(path.join(dir, 'scrape-candidates.json'))?.max_budget ?? DEFAULT_MAX_BUDGET);
  if (!Number.isFinite(maxBudget) || maxBudget <= 0) throw new Error(`--max-budget no válido: ${String(maxBudgetArg)}`);
  const ref = loadRelevanceReference();
  const dataset = readJson<Dataset>(path.join(dir, 'tenders.json'));
  const { records, discardedReasons } = await placspRecords(dir, ref);
  const destination = (key: string): string => pipelineDestination(key, dataset, discardedReasons);
  const now = (): string => toZonedDateTime(new Date(), 'Europe/Madrid');
  const toItem = (source: BlockedSourceId, r: PlacspRecord): BlockedItem => ({
    source,
    id: r.key,
    expediente: r.folder,
    title: r.title,
    contracting_body: r.body,
    published: r.initial,
    phase: r.relation === 'rectification' ? 'Rectificación publicada ese día' : 'Licitación (publicación inicial)',
    budget_without_tax: r.budget,
    cpv: r.cpv,
    tic_signal: r.tic,
    below_limit: r.budget === null ? null : r.budget <= maxBudget,
    placsp_key: r.key,
    pipeline: destination(r.key),
    url: r.url ?? '',
  });

  const reports: BlockedSourceReport[] = [];
  for (const def of BLOCKED_SOURCES) {
    const consulted_at = now();
    try {
      let items: BlockedItem[];
      if (def.id === 'euskadi') {
        items = await euskadiItems(date, maxBudget, ref, records, destination, { db, log, runId, offline });
      } else if (def.id === 'madrid') {
        items = records.filter((r) => hostOf(r.url) === MADRID_PORTAL_HOST).map((r) => toItem(def.id, r));
      } else if (def.id === 'placsp_documentos') {
        items = failedDocuments(dir, records, destination);
      } else {
        const community = COMMUNITY_OF[def.id];
        items = records.filter((r) => r.community === community).map((r) => toItem(def.id, r));
      }
      items.sort((a, b) => Number(b.tic_signal !== 'ninguna') - Number(a.tic_signal !== 'ninguna') || a.title.localeCompare(b.title, 'es'));
      reports.push({ ...def, status: 'ok', consulted_at, items });
    } catch (err) {
      log.warn(`blocked-sources: ${def.id} falló`, { error: (err as Error).message });
      reports.push({ ...def, status: 'failed', error: (err as Error).message, consulted_at, items: [] });
    }
  }

  const generatedAt = now();
  await writeJsonAtomic(path.join(dir, 'blocked-sources.json'), { schema: BLOCKED_SOURCES_SCHEMA, analysis_date: date, max_budget: maxBudget, generated_at: generatedAt, run_id: runId, sources: reports });
  const exportDir = path.join(PATHS.exports, date);
  const rows = reports.flatMap((s) =>
    s.items.map((i) => ({
      fuente: s.name,
      id: i.id,
      expediente: i.expediente,
      titulo: i.title,
      organo: i.contracting_body,
      publicacion: i.published,
      fase: i.phase,
      presupuesto_sin_iva: i.budget_without_tax,
      bajo_limite: i.below_limit === null ? '' : i.below_limit ? 'sí' : 'no',
      cpv: i.cpv,
      senal_tic: i.tic_signal,
      clave_plataforma: i.placsp_key,
      en_el_pipeline: i.pipeline,
      enlace: i.url,
    })),
  );
  await writeFileAtomic(path.join(exportDir, 'blocked-sources.csv'), toCsv(rows));
  await writeFileAtomic(path.join(exportDir, 'fuentes-bloqueadas.md'), markdownReport(date, maxBudget, generatedAt, reports));

  process.stdout.write(
    [
      `blocked-sources ${date} → ${toRepoRelative(path.join(dir, 'blocked-sources.json'))}`,
      ...reports.map((s) => {
        const tic = s.items.filter((i) => i.tic_signal !== 'ninguna').length;
        const missing = s.items.filter((i) => i.pipeline.startsWith('NO está en la Plataforma')).length;
        return `  ${s.status === 'ok' ? 'OK   ' : 'ERROR'} ${s.name}: ${s.status === 'ok' ? `${s.items.length} registros · ${tic} con señal TIC${missing ? ` · ${missing} NO están en la Plataforma` : ''}` : s.error}`;
      }),
      `  informe con enlaces: ${toRepoRelative(path.join(exportDir, 'fuentes-bloqueadas.md'))} · CSV: ${toRepoRelative(path.join(exportDir, 'blocked-sources.csv'))}`,
      '',
    ].join('\n'),
  );
  return reports.some((s) => s.status === 'failed') ? 1 : 0;
}

/** Euskadi: every notice first published on the date, from the official API (≈1 request/s, cached). */
async function euskadiItems(
  date: string,
  maxBudget: number,
  ref: RelevanceReference,
  records: readonly PlacspRecord[],
  destination: (key: string) => string,
  o: { db: CommandContext['db']; log: CommandContext['log']; runId: number; offline: boolean },
): Promise<BlockedItem[]> {
  const http = new HttpClient({ db: o.db, logger: o.log, runId: o.runId, limits: { perHostConcurrency: 1, minDelayPerHostMs: 1100, retries: 2 } });
  const placsp = new Map<string, PlacspMatch>();
  for (const r of records) {
    const k = euskadiNoticeKey(r.url);
    if (k !== null) placsp.set(k, { key: r.key, destination: destination(r.key), cpv: r.cpv, tic: r.tic });
  }
  const notices = await readEuskadiNotices(date, http, o.offline);
  return notices.map((n) => euskadiItem(n, ref, maxBudget, placsp));
}

export async function readEuskadiNotices(date: string, http: HttpClient, offline: boolean): Promise<EuskadiNotice[]> {
  const notices: EuskadiNotice[] = [];
  const MAX_PAGES = 200;
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await http.get(euskadiPageUrl(date, page), { cache: 'revalidate', maxAgeMs: 6 * 3_600_000, offline, headers: { Accept: 'application/json' }, timeoutMs: 18_000, maxBytes: 4_000_000 });
    const body = JSON.parse(res.body.toString('utf8')) as { totalItems?: unknown; totalPages?: unknown; items?: unknown };
    if (page === 1 && body.totalItems === 0 && body.totalPages === 0 && body.items === undefined) return [];
    if (!Array.isArray(body.items) || typeof body.totalPages !== 'number') throw new Error(`Respuesta inesperada de la API de Euskadi en la página ${page}`);
    const slice = euskadiPageSlice(body.items as EuskadiNotice[], date, page, body.totalPages);
    notices.push(...slice.onDate);
    if (!slice.more) break;
    if (page === MAX_PAGES) throw new Error(`La API de Euskadi tiene más de ${MAX_PAGES} páginas hasta el ${date}: acota la fecha`);
  }
  const seen = new Set<number>();
  return notices.filter((n) => !seen.has(n.id) && seen.add(n.id));
}

/** Documents of the date that could not be obtained, with the official page of their file. */
function failedDocuments(dir: string, records: readonly PlacspRecord[], destination: (key: string) => string): BlockedItem[] {
  const docs = readJson<{ items: { key: string; documents: DocumentResult[] }[] }>(path.join(dir, 'documents.json'))?.items ?? [];
  const byKey = new Map(records.map((r) => [r.key, r]));
  return docs.flatMap(({ key, documents }) =>
    documents
      .filter((d) => d.status !== 'downloaded')
      .map((d) => {
        const r = byKey.get(key);
        return {
          source: 'placsp_documentos' as const,
          id: `${key}:${d.id}`,
          expediente: r?.folder ?? null,
          title: `${d.title} — ${r?.title ?? key}`,
          contracting_body: r?.body ?? null,
          published: r?.initial ?? null,
          phase: `${d.type} · ${d.note ?? d.status}`,
          budget_without_tax: r?.budget ?? null,
          cpv: r?.cpv ?? [],
          tic_signal: r?.tic ?? 'ninguna',
          below_limit: null,
          placsp_key: key,
          pipeline: destination(key),
          url: r?.url ?? d.url_official,
        };
      }),
  );
}
