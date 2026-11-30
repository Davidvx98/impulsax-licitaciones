import { appendFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { euskadiItem, euskadiNoticeKey, readEuskadiNotices, ticSignal } from './blocked-sources.ts';
import { PATHS, processedDirFor, toRepoRelative } from './config.ts';
import { loadRelevanceReference } from './filters/relevance.ts';
import { assertKnownFlags, getMaxBudget, requireDate } from './lib/args.ts';
import { toZonedDateTime } from './lib/dates.ts';
import { COMMAND_FLAGS } from './lib/flags.ts';
import { writeJsonAtomic } from './lib/fs.ts';
import { HttpClient } from './lib/http.ts';
import type { CommandContext } from './main.ts';
import { at, children, parseXmlCanonical, textAt } from './parsers/xml.ts';
import type { DiscardedItem, ScrapeItem } from './scrape.ts';
import { ANDALUCIA_PORTAL, readAndalucia } from './sources/andalucia.ts';
import type { ScrapedRecord } from './types.ts';

const GALICIA_RSS = 'https://www.contratosdegalicia.gal/rss/ultimas-publicacions.rss';
const EUSKADI_PORTAL = 'https://opendata.euskadi.eus/api-procurements/?api=procurements';
const ANDALUCIA_LIST = `${ANDALUCIA_PORTAL}/perfiles-licitaciones/licitaciones-publicadas`;

interface Notice {
  source: 'galicia' | 'euskadi' | 'andalucia';
  id: string;
  expediente: string | null;
  title: string;
  body: string | null;
  url: string;
  publication: string;
  date_kind: 'initial' | 'portal_publication';
  phase: string;
  deadline: string | null;
  budget_without_tax: number | null;
  reported_amount: string | null;
  cpv: string[];
}

export function galiciaKey(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password
      || !/^(www\.)?contratosdegalicia\.(gal|es)$/.test(url.hostname)) return null;
    const key = url.searchParams.get('N') ?? /^\/(\d+)\/?$/.exec(url.pathname)?.[1];
    return key && /^\d+$/.test(key) ? key : null;
  } catch {
    return null;
  }
}

/** RSS dates refer to publications in the portal, which can include changes to an existing tender. */
export function galiciaNotices(body: Buffer, date: string): { notices: Notice[]; oldest: string | null; newest: string | null } {
  const xml = body.subarray(0, 180).toString('ascii').match(/encoding=["']ISO-8859-1["']/i)
    ? body.toString('latin1') : body.toString('utf8');
  const channel = at(parseXmlCanonical(xml), 'rss', 'channel');
  if (!channel) throw new Error('La respuesta de Galicia no contiene un canal RSS válido');
  const days: string[] = [];
  const notices = new Map<string, Notice>();
  for (const item of children(channel, 'item')) {
    const id = galiciaKey(textAt(item, 'link'));
    const desc = textAt(item, 'description') ?? '';
    const field = (label: string): string | null =>
      new RegExp(`<b>${label}:</b>\\s*([^<]+)`, 'i').exec(desc)?.[1]?.replaceAll('&nbsp;', ' ').replaceAll('&euro;', '€').trim() || null;
    const day = /^(\d{2})-(\d{2})-(\d{4})/.exec(field('Data de publicación na plataforma') ?? '');
    const title = textAt(item, 'title');
    if (!id || !day || !title) throw new Error('El RSS de Galicia contiene un elemento sin identificación o fecha');
    const publication = `${day[3]}-${day[2]}-${day[1]}`;
    days.push(publication);
    if (publication !== date || !/^En curso$/i.test(field('Estado') ?? '')) continue;
    notices.set(id, { source: 'galicia', id, expediente: null, title: title.replace(/\s+- ID: \d+$/, ''), body: field('Órgano de contratación'),
      url: `https://www.contratosdegalicia.gal/licitacion?N=${id}`, publication, date_kind: 'portal_publication',
      phase: field('Tipo de procedemento') ?? 'En curso', deadline: field('Data e hora límite de presentación de ofertas'),
      budget_without_tax: null, reported_amount: field('Importe'), cpv: [] });
  }
  days.sort();
  return { notices: [...notices.values()], oldest: days[0] ?? null, newest: days.at(-1) ?? null };
}

function andaluciaKey(folder: string | null): string | null {
  const match = /^CONTR[\s/.-]+(\d{4})[\s/.-]+0*(\d+)$/i.exec(folder?.trim() ?? '');
  return match ? `${match[1]}-${match[2]}` : null;
}

function authorityOf(record: ScrapeItem | DiscardedItem) {
  return 'record' in record
    ? { folder: record.record.folder_id, url: record.official_url ?? record.record.link }
    : { folder: record.folder_id, url: record.official_url };
}

function localIndex() {
  const matches = new Map<string, string>();
  for (const dir of readdirSync(PATHS.processed, { withFileTypes: true })) {
    if (!dir.isDirectory() || !/^\d{4}-\d\d-\d\d$/.test(dir.name)) continue;
    for (const name of ['scrape-candidates', 'scrape-review', 'scrape-discarded']) {
      const file = path.join(PATHS.processed, dir.name, `${name}.json`);
      if (!existsSync(file)) continue;
      const { items } = JSON.parse(readFileSync(file, 'utf8')) as { items: (ScrapeItem | DiscardedItem)[] };
      for (const item of items) {
        const { folder, url } = authorityOf(item);
        const keys = [
          ['galicia', galiciaKey(url) ?? /^PcPG\/\d{4}\/(\d+)$/i.exec(folder ?? '')?.[1]],
          ['euskadi', euskadiNoticeKey(url)],
          ['andalucia', andaluciaKey(folder)],
        ];
        for (const [source, key] of keys) if (key) matches.set(`${source}:${key}`, item.key);
      }
    }
  }
  return matches;
}

export async function run({ args, db, log, runId }: CommandContext): Promise<number> {
  assertKnownFlags(args, COMMAND_FLAGS['source-check']);
  const date = requireDate(args);
  const maxBudget = getMaxBudget(args) ?? 70000;
  const ref = loadRelevanceReference();
  const index = localIndex();
  const http = new HttpClient({ db, logger: log, runId, limits: { perHostConcurrency: 1, minDelayPerHostMs: 1100, retries: 1 } });
  const sources: { id: Notice['source']; url: string; read: () => Promise<{ notices: Notice[]; note: string }> }[] = [
    { id: 'galicia', url: GALICIA_RSS, async read() {
      const rss = await http.get(GALICIA_RSS, { cache: 'revalidate', maxAgeMs: 900_000, timeoutMs: 20_000, maxBytes: 2_000_000 });
      const result = galiciaNotices(rss.body, date);
      if (result.oldest && date < result.oldest) throw new Error(`La ventana del RSS empieza en ${result.oldest}`);
      return { notices: result.notices, note: `Ventana observada: ${result.oldest ?? 'sin publicaciones'} a ${result.newest ?? 'sin publicaciones'}. Fecha del RSS, a cotejar como anuncio inicial.` };
    } },
    { id: 'euskadi', url: EUSKADI_PORTAL, async read() {
      const input = await readEuskadiNotices(date, http, false);
      const notices = input.map((n) => euskadiItem(n, ref, maxBudget, new Map()))
        .filter((n) => !n.pipeline.startsWith('No es una licitación') && n.published === date)
        .map((n): Notice => ({ source: 'euskadi', id: euskadiNoticeKey(n.url) ?? n.id, expediente: n.expediente,
          title: n.title, body: n.contracting_body, url: n.url, publication: date, date_kind: 'initial',
          phase: n.phase, deadline: null, budget_without_tax: n.budget_without_tax, reported_amount: null, cpv: [] }));
      return { notices, note: 'Anuncios clasificados por la fecha de primera publicación de la API. El CPV requiere comprobar la ficha.' };
    } },
    { id: 'andalucia', url: ANDALUCIA_LIST, async read() {
      const input = await readAndalucia(date);
      const notices = input.map((n): Notice => ({ source: 'andalucia', id: String(n.idExpediente), expediente: n.numeroExpediente,
        title: n.titulo, body: n.perfilContratante?.descripcion?.trim() ?? null,
        url: `${ANDALUCIA_PORTAL}/perfiles-licitaciones/detalle-licitacion?idExpediente=${n.idExpediente}`,
        publication: date, date_kind: 'initial', phase: `Contrato menor · ${n.estado?.nombre ?? 'estado sin indicar'}`,
        deadline: n.fechaLimitePresentacion ?? null, budget_without_tax: n.importeLicitacion ?? null, reported_amount: null,
        cpv: (n.codigosCpv ?? []).map((cpv) => cpv.slice(0, 8)).filter((cpv) => /^\d{8}$/.test(cpv)),
      }));
      return { notices, note: 'Contratos menores que el portal sigue mostrando como publicados, con anuncio inicial y plazo de ofertas. La consulta histórica puede omitir expedientes ya resueltos.' };
    } },
  ];

  const results = await Promise.all(sources.map(async ({ id, url, read }) => {
    try {
      const { notices, note } = await read();
      const items = notices.map((notice) => {
        const matchKey = id === 'andalucia' ? andaluciaKey(notice.expediente) : notice.id;
        const placsp_key = matchKey ? index.get(`${id}:${matchKey}`) ?? null : null;
        const signal = ticSignal({ title: notice.title, project: { name: notice.title, cpv: notice.cpv } as ScrapedRecord['project'], lots: [] }, ref);
        const review = placsp_key === null && signal !== 'ninguna'
          && (notice.budget_without_tax === null || notice.budget_without_tax < maxBudget);
        return { ...notice, placsp_key, signal, review };
      });
      return { id, url, status: 'ok' as const, note, items };
    } catch (error) {
      const note = (error as Error).message;
      log.warn(`source-check: ${id}`, { error: note });
      return { id, url, status: 'failed' as const, note, items: [] };
    }
  }));
  const file = path.join(processedDirFor(date), 'source-check.json');
  await writeJsonAtomic(file, { schema: 'impulsax-source-check/1', date, generated_at: toZonedDateTime(new Date()), max_budget: maxBudget,
    limitation: 'Cruce con extracciones locales disponibles. Una fila sin coincidencia requiere verificar expediente, fecha, objeto y presupuesto antes de incorporarla.', sources: results });
  const lines = [`### Fuentes complementarias · ${date}`, '', ...results.map((s) =>
    `- ${s.id}: ${s.status === 'ok' ? `${s.items.length} anuncios, ${s.items.filter((i) => i.placsp_key === null).length} sin coincidencia local, ${s.items.filter((i) => i.review).length} con señal TIC para revisar.` : s.note}`),
    '', `Informe: ${toRepoRelative(file)}`, ''];
  process.stdout.write(`${lines.join('\n')}\n`);
  const summary = process.env['GITHUB_STEP_SUMMARY'];
  if (summary) appendFileSync(summary, `${lines.join('\n')}\n`);
  return results.some((result) => result.status === 'failed') ? 1 : 0;
}
