/**
 * `pnpm run audit --date=YYYY-MM-DD [--no-links]`  (Phase 10, SPEC §17)
 *
 * Automatic quality checks of the dataset of the date (data/processed/<date>/tenders.json,
 * written by export) against the contract and against the ORIGINAL sources kept on disk:
 *  1. Contract (DatasetSchema) and selection rule (D-004) of every selected tender.
 *  2. Unique ids; no duplicated (file number, body) pairs between sections.
 *  3. Independent re-read of the raw XML (the stored page or ZIP member of each record):
 *     file number, title, budget without VAT, deadline and initial publication date.
 *     «Excluidas»: each one traces back to its classification, analysis or review decision.
 *  4. Award criteria: points sum vs declared total, price formula, abnormally low offers.
 *  5. Deadlines: present, with offset, after the initial publication.
 *  6. Links: GET of every official URL and document URL of the selected and review records
 *     (no HEAD: the server cuts it), and of the review decisions of «Excluidas».
 *  7. No credentials in the repository text files.
 *  8. False negatives: the independent baseline of the 24/11 (docs/agent-reports/
 *     CODEX-LUNA-baseline-<date>.json), if present, must be fully accounted for.
 * Output: data/processed/<date>/quality-checks.json. Exit 1 if any check of level "error" fails.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { DatasetSchema, formatSchemaError, selectionIssues, type Dataset, type Tender } from '../src/lib/schema.ts';
import { PATHS, processedDirFor, toRepoRelative } from './config.ts';
import { assertKnownFlags, getBool, requireDate } from './lib/args.ts';
import { COMMAND_FLAGS } from './lib/flags.ts';
import { writeJsonAtomic } from './lib/fs.ts';
import { datasetSha256 } from './daily/datasets.ts';
import { HttpClient, HttpError } from './lib/http.ts';
import type { CommandContext } from './main.ts';
import { parseFeedPage } from './parsers/codice.ts';
import { publicationInfo } from './filters/publication.ts';
import type { DiscardedItem, ScrapeItem } from './scrape.ts';
import type { AnalysisCheck } from '../analyzer/analysis/analyze.ts';
import type { ClassifiedItem } from '../analyzer/classification/classify.ts';
import { loadReviewDecisions } from './review-decisions.ts';
import { ZipPageStore } from './sources/pages.ts';

export type CheckLevel = 'error' | 'warning';

export interface QualityCheck {
  id: string;
  level: CheckLevel;
  passed: boolean;
  detail: string;
  items?: string[];
}

const SECRET_PATTERNS: [string, RegExp][] = [
  ['Clave de API de Anthropic', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['Clave de API genérica (sk-)', /\bsk-[A-Za-z0-9]{32,}\b/],
  ['Token de GitHub', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ['Clave de acceso de AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['Clave privada', /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/],
];
const SCAN_DIRS = ['scraper', 'analyzer', 'src', 'tests', 'scripts', 'docs', 'public'];
const SCAN_ROOT_FILES = ['package.json', '.env.example', 'README.md', 'CLAUDE.md', 'PROGRESS.md', 'SOURCES.md', 'astro.config.mjs', 'tsconfig.json'];

function walkFiles(dir: string, out: string[]): void {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (name !== 'node_modules' && !name.startsWith('.')) walkFiles(full, out);
    } else if (st.size < 5_000_000 && /\.(ts|mjs|js|json|md|astro|css|py|ps1|txt|ya?ml|html)$/.test(name)) out.push(full);
  }
}

export function scanSecrets(root: string): string[] {
  const files: string[] = [];
  for (const d of SCAN_DIRS) walkFiles(path.join(root, d), files);
  for (const f of SCAN_ROOT_FILES) if (existsSync(path.join(root, f))) files.push(path.join(root, f));
  if (existsSync(path.join(root, '.env'))) files.push(path.join(root, '.env'));
  const hits: string[] = [];
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    for (const [label, re] of SECRET_PATTERNS) if (re.test(text)) hits.push(`${toRepoRelative(f)}: ${label}`);
  }
  if (existsSync(path.join(root, '.env'))) hits.push('.env existe en el directorio de trabajo (comprobar que está en .gitignore y no se publica)');
  return hits;
}

const norm = (s: string | null | undefined): string => (s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

/** Re-reads the record from the raw page kept on disk (independent of the scrape outputs). */
async function rereadRaw(it: ScrapeItem, stores: Map<string, ZipPageStore>): Promise<ReturnType<typeof parseFeedPage>['entries'][number] | null> {
  const p = it.provenance;
  let xml: string;
  if (p.origin === 'zip' && p.zip_member) {
    let store = stores.get(p.raw_path);
    if (!store) {
      store = await ZipPageStore.open(path.join(PATHS.root, p.raw_path), { url: p.zip_url ?? '', path: p.raw_path, sha256: '', bytes: 0, fromCache: true });
      stores.set(p.raw_path, store);
    }
    xml = (await store.read(p.zip_member)).toString('utf8');
  } else {
    const file = path.join(PATHS.root, p.raw_path);
    if (!existsSync(file)) return null;
    xml = readFileSync(file, 'utf8');
  }
  return parseFeedPage(xml, it.feed).entries.find((e) => e.entry_id === it.entry_id && e.updated === it.updated) ?? null;
}

function sectionOf(d: Dataset, id: string): 'tenders' | 'review' | null {
  if (d.tenders.some((t) => t.basic.id === id)) return 'tenders';
  if (d.review.some((t) => t.basic.id === id)) return 'review';
  return null;
}

interface BaselineRow {
  feed: string;
  ContractFolderID: string;
  organo: string;
  referencia?: string;
  bajo_umbral: boolean;
}

interface BaselineDestination {
  feed: string;
  folder: string | null;
  body: string | null;
  entryId: string;
  destination: string | null;
  filterReason?: DiscardedItem['reason'];
}

/** A broad-filter discard needs to agree with the independent positive signal and budget. */
export function baselineIssues(rows: BaselineRow[], destinations: BaselineDestination[], sameLimit: boolean): string[] {
  const index = new Map<string, BaselineDestination[]>();
  const folderKey = (feed: string, folder: string | null, body: string | null) => JSON.stringify([feed, norm(folder), norm(body)]);
  for (const item of destinations) {
    for (const key of [JSON.stringify([item.feed, item.entryId]), folderKey(item.feed, item.folder, item.body)]) {
      const group = index.get(key);
      if (group) group.push(item);
      else index.set(key, [item]);
    }
  }
  const issues: string[] = [];
  for (const row of rows) {
    const label = `${row.feed} ${row.ContractFolderID} (${row.organo})`;
    const key = row.referencia ? JSON.stringify([row.feed, row.referencia]) : folderKey(row.feed, row.ContractFolderID, row.organo);
    const matches = index.get(key) ?? [];
    const item = matches[0];
    if (!item) issues.push(`no encontrado: ${label}`);
    else if (matches.length > 1) issues.push(`identidad ambigua: ${label}`);
    else if (!item.destination) issues.push(`sin destino: ${label}`);
    else if (item.filterReason === 'sin_senal_tic' || item.filterReason === 'solo_cpv_exclusion'
      || (item.filterReason === 'presupuesto_superior' && sameLimit && row.bajo_umbral)) {
      issues.push(`revisar descarte ${item.filterReason}: ${label}`);
    }
  }
  return issues;
}

export async function run(ctx: CommandContext): Promise<number> {
  const { args, db, log, runId } = ctx;
  assertKnownFlags(args, COMMAND_FLAGS.audit);
  const date = requireDate(args);
  const checkLinks = getBool(args, 'links', true);
  const dir = processedDirFor(date);
  const checks: QualityCheck[] = [];
  const add = (c: QualityCheck): void => {
    checks.push(c);
  };

  // 1. Contract (the per-date dataset; `merge` publishes it in data/processed/tenders.json
  // only if this audit passes on exactly these bytes, see scraper/daily/datasets.ts).
  const datasetFile = path.join(dir, 'tenders.json');
  if (!existsSync(datasetFile)) throw new Error(`Falta ${toRepoRelative(datasetFile)}: ejecuta antes pnpm run export --date=${date}`);
  const datasetText = readFileSync(datasetFile, 'utf8');
  const auditedSha256 = datasetSha256(datasetText);
  const raw = JSON.parse(datasetText) as unknown;
  const parsed = DatasetSchema.safeParse(raw);
  add({ id: 'contrato', level: 'error', passed: parsed.success, detail: parsed.success ? 'tenders.json cumple src/lib/schema.ts' : formatSchemaError(parsed.error, 20) });
  if (!parsed.success) return finish();
  const d = parsed.data;
  add({ id: 'fecha_analizada', level: 'error', passed: d.meta.analysis_date === date, detail: `meta.analysis_date = ${d.meta.analysis_date}` });
  const all: Tender[] = [...d.tenders, ...d.review];
  const selBad = d.tenders.flatMap((t) => selectionIssues(t, d.meta.analysis_date, d.meta.max_budget).map((i) => `${t.basic.id}: ${i.message}`));
  add({ id: 'regla_seleccion', level: 'error', passed: selBad.length === 0, detail: `${d.tenders.length} seleccionadas: publicación inicial = ${date} y presupuesto sin IVA verificado < ${d.meta.max_budget}`, items: selBad });

  // 2. Uniqueness
  const pairs = new Map<string, string[]>();
  for (const t of all) {
    const k = `${norm(t.basic.expediente).toLowerCase()}|${norm(t.basic.contracting_body.name).toLowerCase()}`;
    pairs.set(k, [...(pairs.get(k) ?? []), t.basic.id]);
  }
  const dupPairs = [...pairs.values()].filter((v) => v.length > 1).map((v) => v.join(' = '));
  add({ id: 'duplicados', level: 'error', passed: dupPairs.length === 0, detail: 'Ningún par (expediente, órgano) repetido entre secciones', items: dupPairs });

  // 3. Independent re-read of the raw XML
  const scrape = new Map<string, ScrapeItem>();
  for (const f of ['scrape-candidates.json', 'scrape-review.json']) {
    const file = path.join(dir, f);
    if (existsSync(file)) for (const it of (JSON.parse(readFileSync(file, 'utf8')) as { items: ScrapeItem[] }).items) scrape.set(it.key, it);
  }
  const stores = new Map<string, ZipPageStore>();
  const mismatches: string[] = [];
  let reread = 0;
  try {
    for (const t of all) {
      const it = scrape.get(t.basic.id);
      if (!it) {
        mismatches.push(`${t.basic.id}: no está en los archivos del scrape`);
        continue;
      }
      const r = await rereadRaw(it, stores);
      if (r === null) {
        mismatches.push(`${t.basic.id}: no se encuentra la entrada en la página original ${it.provenance.raw_path}`);
        continue;
      }
      reread++;
      const pub = publicationInfo(r);
      const cmp: [string, unknown, unknown][] = [
        ['expediente', norm(r.folder_id ?? r.entry_num), norm(t.basic.expediente)],
        ['título', norm(r.title), norm(t.basic.title_full)],
        ['órgano', norm(r.party.name), norm(t.basic.contracting_body.name)],
        ['publicación inicial', pub.initial, t.basic.publication_date_initial],
        ['fecha de cierre', r.process.deadline_date?.slice(0, 10) ?? null, t.deadline.date.value],
      ];
      const xmlBudget = r.project.budget.tax_exclusive?.value ?? null;
      if (t.money.budget_without_tax.status !== 'contradictory') cmp.push(['presupuesto sin IVA', xmlBudget, t.money.budget_without_tax.value === 0 && xmlBudget === 0 ? 0 : t.money.budget_without_tax.value]);
      for (const [field, a, b] of cmp) if (a !== b) mismatches.push(`${t.basic.id}: ${field} en el XML original «${String(a)}» ≠ dataset «${String(b)}»`);
    }
  } finally {
    for (const s of stores.values()) s.close();
  }
  add({ id: 'contraste_xml_original', level: 'error', passed: mismatches.length === 0, detail: `${reread} de ${all.length} expedientes releídos de la página original guardada en disco y comparados campo a campo`, items: mismatches });

  // 3b. «Excluidas»: every exclusion traces back to the step that decided it, with the same reason.
  const classified = new Map(
    (existsSync(path.join(dir, 'classification.json')) ? (JSON.parse(readFileSync(path.join(dir, 'classification.json'), 'utf8')) as { items: ClassifiedItem[] }).items : []).map((c) => [c.key, c]),
  );
  const analysisChecks = new Map(
    (existsSync(path.join(dir, 'analysis.json')) ? (JSON.parse(readFileSync(path.join(dir, 'analysis.json'), 'utf8')) as { items: AnalysisCheck[] }).items : []).map((a) => [a.key, a]),
  );
  const decisions = new Map((loadReviewDecisions(dir)?.items ?? []).map((x) => [x.key, x]));
  const untraced: string[] = [];
  for (const e of d.excluded) {
    if (!scrape.has(e.id)) untraced.push(`${e.id}: no está en los archivos del scrape`);
    const why =
      e.stage === 'review_decision' ? decisions.get(e.id)?.exclusion_reason
      : e.stage === 'analyze' ? (analysisChecks.get(e.id)?.status === 'valid' && analysisChecks.get(e.id)?.analysis?.fits_confirmed === 'no' ? analysisChecks.get(e.id)?.analysis?.exclusion_reason : undefined)
      : classified.get(e.id)?.judgment?.fits === 'no' ? classified.get(e.id)?.judgment?.exclusion_reason : undefined;
    if (why !== e.reason) untraced.push(`${e.id}: excluida en «${e.stage}» con motivo ${e.reason}, pero ese paso dice ${why ?? 'otra cosa'}`);
  }
  add({ id: 'trazabilidad_excluidas', level: 'error', passed: untraced.length === 0, detail: `${d.excluded.length} excluidas con motivo, paso y pruebas: cada una coincide con su clasificación, su análisis o su decisión de revisión`, items: untraced });

  // 4. Criteria
  const pointsBad = all.filter((t) => t.criteria.points_check.matches === false).map((t) => `${t.basic.id}: suma ${t.criteria.points_check.computed_sum} ≠ total ${t.criteria.points_check.declared_total}`);
  add({ id: 'suma_puntos', level: 'warning', passed: pointsBad.length === 0, detail: 'La suma de los criterios coincide con el total declarado en el pliego', items: pointsBad });
  const analysed = all.filter((t) => t.criteria.items.length > 0);
  const noFormula = analysed.filter((t) => t.criteria.items.some((i) => i.kind === 'price') && t.criteria.price_formula.status !== 'verified').map((t) => `${t.basic.id}: criterio de precio sin fórmula verificada (${t.criteria.price_formula.status})`);
  add({ id: 'formula_precio', level: 'warning', passed: noFormula.length === 0, detail: `${analysed.length} expedientes con baremo; los que tienen criterio de precio llevan la fórmula literal`, items: noFormula });
  const noAbnormal = analysed.filter((t) => t.criteria.abnormal_low.status === 'not_available').map((t) => t.basic.id);
  add({ id: 'baja_temeraria', level: 'warning', passed: noAbnormal.length === 0, detail: 'Criterio de anormalidad buscado en los pliegos (verificado o no especificado)', items: noAbnormal });
  const withoutCriteria = d.tenders.filter((t) => t.criteria.items.length === 0).map((t) => t.basic.id);
  add({ id: 'baremo_seleccionadas', level: 'warning', passed: withoutCriteria.length === 0, detail: 'Todas las seleccionadas tienen baremo extraído de los pliegos', items: withoutCriteria });

  // 5. Deadlines
  const dlBad: string[] = [];
  for (const t of d.tenders) {
    const iso = t.deadline.deadline_iso.value;
    if (iso === null) dlBad.push(`${t.basic.id}: sin fecha y hora de cierre`);
    else if (iso.slice(0, 10) < t.basic.publication_date_initial) dlBad.push(`${t.basic.id}: cierre ${iso} anterior a la publicación`);
  }
  add({ id: 'cierres', level: 'warning', passed: dlBad.length === 0, detail: 'Cada seleccionada tiene cierre con fecha, hora y zona, posterior a la publicación', items: dlBad });

  // 6. Links
  if (checkLinks) {
    // Gentle: the WAF of the platform rejects bursts. One request at a time per host, only the
    // first bytes (the server ignores Range, the client stops reading). The links of the selected
    // and review records come first (rejected ones: one retry after a 60 s pause). The links of
    // «Excluidas» go after them, slower, and stop at the second WAF rejection in a row instead of
    // insisting: the rest are reported as not checked.
    const critical = new Map<string, string>();
    for (const t of all) {
      critical.set(t.basic.official_url, `${t.basic.id} (enlace oficial)`);
      for (const doc of t.documents) if (doc.status === 'downloaded') critical.set(doc.url_official, `${t.basic.id} · ${doc.type}`);
    }
    // Of «Excluidas», only the review decisions: their links were written by hand. The automatic
    // exclusions use the link of the XML, like everything else, and checking ~40 more pages per
    // run would only add load on a portal whose robots.txt asks crawlers to stay away.
    const secondary = new Map<string, string>();
    for (const e of d.excluded.filter((x) => x.stage === 'review_decision')) {
      if (!critical.has(e.official_url)) secondary.set(e.official_url, `${e.id} (enlace oficial)`);
      for (const ev of e.evidence) {
        if (ev.kind === 'external_document' && !critical.has(ev.url) && !secondary.has(ev.url)) secondary.set(ev.url, `${e.id} (prueba: ${ev.document})`);
      }
    }
    const probe = async (entries: [string, string][], client: HttpClient, stopAfterWaf = Infinity) => {
      const r = { ok: 0, broken: [] as string[], rejected: [] as [string, string][], skipped: [] as [string, string][] };
      let wafInARow = 0;
      for (const [i, [url, label]] of entries.entries()) {
        if (wafInARow >= stopAfterWaf) {
          r.skipped.push(...entries.slice(i));
          break;
        }
        try {
          const res = await client.get(url, { cache: 'no-store', timeoutMs: 60_000, range: { start: 0, end: 2047 } });
          wafInARow = 0;
          if (res.status === 200 || res.status === 206) r.ok++;
          else r.broken.push(`${label}: HTTP ${res.status} ${url}`);
        } catch (err) {
          const e = err as HttpError;
          if (e instanceof HttpError && e.kind === 'waf') {
            wafInARow++;
            r.rejected.push([url, label]);
          } else {
            wafInARow = 0;
            r.broken.push(`${label}: ${e.message} ${url}`);
          }
        }
      }
      return r;
    };
    const first = await probe([...critical.entries()], new HttpClient({ db, logger: log, runId, limits: { retries: 1, perHostConcurrency: 1, minDelayPerHostMs: 2000 } }));
    let { ok } = first;
    let rejected = first.rejected;
    if (rejected.length > 0) {
      log.info(`audit: el WAF rechazó ${rejected.length} enlace(s); pausa de 60 s y segundo intento más lento`);
      await new Promise((r) => setTimeout(r, 60_000));
      const again = await probe(rejected, new HttpClient({ db, logger: log, runId, limits: { retries: 0, perHostConcurrency: 1, minDelayPerHostMs: 6000 } }));
      ok += again.ok;
      first.broken.push(...again.broken);
      rejected = again.rejected;
    }
    const blocked = rejected.map(([url, label]) => `${label}: no comprobado (el WAF rechazó la petición) ${url}`);
    add({
      id: 'enlaces',
      level: 'warning',
      passed: first.broken.length === 0 && blocked.length === 0,
      detail: `${ok} de ${critical.size} enlaces de seleccionadas y pendientes de revisión responden (GET de los primeros bytes); ${first.broken.length} rotos; ${blocked.length} sin comprobar por el WAF`,
      items: [...first.broken, ...blocked],
    });
    if (secondary.size > 0) {
      const ex = await probe([...secondary.entries()], new HttpClient({ db, logger: log, runId, limits: { retries: 0, perHostConcurrency: 1, minDelayPerHostMs: 5000 } }), 2);
      const notChecked = [...ex.rejected, ...ex.skipped];
      add({
        id: 'enlaces_excluidas',
        level: 'warning',
        passed: ex.broken.length === 0 && notChecked.length === 0,
        detail: `${ex.ok} de ${secondary.size} enlaces de las excluidas por decisión de revisión responden; ${ex.broken.length} rotos; ${notChecked.length} sin comprobar (${ex.skipped.length > 0 ? 'se paró tras dos rechazos seguidos del WAF para no insistir' : 'rechazados por el WAF'})`,
        items: [...ex.broken, ...notChecked.map(([url, label]) => `${label}: no comprobado ${url}`)],
      });
    }
  } else {
    add({ id: 'enlaces', level: 'warning', passed: false, detail: 'No comprobados (--no-links)' });
  }

  // 7. Credentials
  const secrets = scanSecrets(PATHS.root);
  add({ id: 'credenciales', level: 'error', passed: secrets.length === 0, detail: 'Sin claves, tokens ni .env en los archivos del repositorio', items: secrets });

  // 8. False negatives against the independent baseline
  const baselineFile = path.join(PATHS.root, 'docs', 'agent-reports', `CODEX-LUNA-baseline-${date}.json`);
  if (existsSync(baselineFile)) {
    const baseline = JSON.parse(readFileSync(baselineFile, 'utf8')) as { universe: BaselineRow[]; max_budget_eur_ex_vat?: number };
    const discarded = existsSync(path.join(dir, 'discarded.json')) ? (JSON.parse(readFileSync(path.join(dir, 'discarded.json'), 'utf8')) as { filter_discards: DiscardedItem[]; semantic_exclusions: { key: string }[] }) : { filter_discards: [], semantic_exclusions: [] };
    const excluded = new Set(discarded.semantic_exclusions.map((e) => e.key));
    const destinations: BaselineDestination[] = Array.from(scrape.values(), (it) => ({
      feed: it.feed, folder: it.record.folder_id, body: it.record.party.name, entryId: it.entry_id,
      destination: sectionOf(d, it.key) ?? (excluded.has(it.key) ? 'exclusión semántica' : null),
    }));
    for (const x of discarded.filter_discards) destinations.push({
      feed: x.feed, folder: x.folder_id, body: x.contracting_body, entryId: x.entry_id, destination: 'descarte del filtro', filterReason: x.reason,
    });
    const issues = baselineIssues(baseline.universe, destinations, baseline.max_budget_eur_ex_vat === d.meta.max_budget);
    add({
      id: 'falsos_negativos',
      level: 'error',
      passed: issues.length === 0,
      detail: `Línea base independiente: ${baseline.universe.length} expedientes TIC del día (${baseline.universe.filter((u) => u.bajo_umbral).length} bajo el umbral); todos deben estar en el dataset, en revisión o en el registro de descartes con motivo`,
      items: issues,
    });
  } else {
    add({ id: 'falsos_negativos', level: 'warning', passed: false, detail: 'No hay línea base independiente para esta fecha' });
  }
  return finish();

  async function finish(): Promise<number> {
    const failedErrors = checks.filter((c) => !c.passed && c.level === 'error');
    const failedWarnings = checks.filter((c) => !c.passed && c.level === 'warning');
    await writeJsonAtomic(path.join(dir, 'quality-checks.json'), {
      analysis_date: date,
      generated_at: new Date().toISOString(),
      run_id: runId,
      dataset: toRepoRelative(datasetFile),
      /** sha256 of the dataset these checks were run on (scraper/daily/datasets.ts › acceptanceProblem). */
      dataset_sha256: auditedSha256,
      summary: { checks: checks.length, passed: checks.filter((c) => c.passed).length, failed_errors: failedErrors.length, failed_warnings: failedWarnings.length },
      checks,
    });
    process.stdout.write(
      [
        `audit ${date} → ${toRepoRelative(path.join(dir, 'quality-checks.json'))}`,
        ...checks.map((c) => `  [${c.passed ? 'OK' : c.level === 'error' ? 'ERROR' : 'AVISO'}] ${c.id}: ${c.detail.split('\n')[0]}${c.items?.length ? ` (${c.items.length})` : ''}`),
        '',
      ].join('\n'),
    );
    return failedErrors.length > 0 ? 1 : 0;
  }
}
