/**
 * `pnpm run daily --max-budget=N [--date=AAAA-MM-DD] [--max-dates=N] [--no-ai] [--ai-provider=gemini|claude] [--trigger=schedule|manual|local]`
 * `pnpm run merge`
 *
 * Daily update, run by the GitHub Actions cron at 08:00 Europe/Madrid
 * (.github/workflows/daily-update.yml), also runnable by hand:
 *  1. Plans the dates: yesterday plus any missed day (core.ts › planDates). Nothing pending →
 *     nothing is downloaded and the run ends as `up_to_date`.
 *  2. For each date runs the pipeline steps in their own processes: scrape → classify →
 *     download-documents → analyze → export → audit. When classify or analyze stop because
 *     AI judgments are missing (D-009), the AI writes them and the step is run again; it must
 *     then finish with code 0. Providers (--ai-provider):
 *       - gemini (default, D-023): the Gemini API, called in-process (gemini-tasks.ts): a draft
 *         model and a verification model, answers validated before anything is written;
 *       - claude: a headless Claude Code session (prompts/classify.md, prompts/analyze.md:
 *         Sonnet supervises, Haiku drafts) with restricted tools.
 *     A date with no candidate never calls the AI ("descansa").
 *  3. `merge` rebuilds data/processed/tenders.json from the accepted dates (datasets.ts).
 *  4. Writes data/processed/daily-status.json (header of the web) and, in GitHub Actions,
 *     the job summary and the step outputs.
 * Exit 1 if any date failed (it is retried in the next run); its data is never published.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DailyStatusSchema, formatSchemaError, type DailyDateResult, type DailyStatus } from '../../src/lib/schema.ts';
import { PATHS, ROOT_DIR, toRepoRelative } from '../config.ts';
import { assertKnownFlags, getBool, getDate, getEnum, getInt, requireMaxBudget } from '../lib/args.ts';
import { addDays, todayMadrid, toZonedDateTime } from '../lib/dates.ts';
import { COMMAND_FLAGS } from '../lib/flags.ts';
import { writeJsonAtomic } from '../lib/fs.ts';
import type { Logger } from '../lib/log.ts';
import type { CommandContext } from '../main.ts';
import { dateResult, nextStatus, planDates, publicationResults, shortDate, summaryMarkdown } from './core.ts';
import { acceptanceProblem, acceptedDates, loadDatedDataset, rebuildMainDataset } from './datasets.ts';
import { DEFAULT_DRAFT_MODEL, DEFAULT_VERIFY_MODEL, GeminiClient, type GeminiLike } from './gemini.ts';
import { geminiAnalyze, geminiClassify, type TaskOutcome } from './gemini-tasks.ts';

export const DAILY_STATUS_PATH = path.join(PATHS.processed, 'daily-status.json');
const MAIN_SCRIPT = path.join(ROOT_DIR, 'scraper', 'main.ts');
const PROMPTS_DIR = path.join(ROOT_DIR, 'scraper', 'daily', 'prompts');
/** Model of the headless session (supervisor); the drafts go to Haiku subagents (CLAUDE.md §2). */
export const AGENT_MODEL = 'claude-sonnet-5-5';
const MINUTE_MS = 60_000;
/** Longest a single AI session (Claude) or task (Gemini) may run. */
const AGENT_TIMEOUT_MS = 120 * MINUTE_MS;
/**
 * Time budget of a whole run (the workflow job allows 330 min): no new date starts in its last
 * 45 minutes and no Claude session outlives it, so there is always time to merge, write the
 * status and publish. Override with DAILY_TIME_BUDGET_MIN.
 */
const DEFAULT_TIME_BUDGET_MIN = 280;
const LAST_DATE_MARGIN_MS = 45 * MINUTE_MS;
const SECRET_ENV = ['CLAUDE_CODE_OAUTH_TOKEN', 'ANTHROPIC_API_KEY', 'GEMINI_API_KEY'] as const;
const TRIGGERS = ['schedule', 'manual', 'local'] as const;
export const AI_PROVIDERS = ['gemini', 'claude'] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];

export type AgentKind = 'classify' | 'analyze';

/** Python of the project venv (PyMuPDF), as the agents must type it. */
export function venvPython(platform: NodeJS.Platform = process.platform): string {
  return platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python';
}

/**
 * CLI arguments of the headless Claude session. The prompt goes through stdin. Tools are
 * restricted: read anywhere in the project, write only the AI files of the date and its
 * report, run only the validation command of the step (and the page renderer for analyze).
 * No network tools. Anything else is denied (`dontAsk`), and the workflow also rejects any
 * change outside the expected paths before committing.
 */
export function agentArgs(kind: AgentKind, date: string, maxBudget: number, options: { python?: string; maxUsd?: string } = {}): string[] {
  const dir = `data/processed/${date}`;
  const writable =
    kind === 'classify'
      ? [`${dir}/ai/classification-draft/**`, `${dir}/ai/classification/**`]
      : [`${dir}/ai/analysis-draft/**`, `${dir}/ai/analysis/**`];
  writable.push(`docs/agent-reports/daily/${date}-${kind}.md`);
  const python = options.python ?? venvPython();
  // Prefix rules: Claude Code does not extend them to chained commands (`&&`, `;`, `|`).
  const bash =
    kind === 'classify'
      ? [`Bash(pnpm run classify --date=${date} --max-budget=${maxBudget}:*)`]
      : [`Bash(pnpm run analyze --date=${date} --max-budget=${maxBudget}:*)`, `Bash(${python} -I analyzer/pdf/extract_text.py render:*)`];
  // Edit(path) rules cover every file-editing tool (Write included); checked with the CLI 2.1.332.
  const allowed = ['Read', 'Glob', 'Grep', 'Agent', ...writable.map((p) => `Edit(./${p})`), ...bash];
  return [
    '-p',
    '--model',
    AGENT_MODEL,
    '--effort',
    'high',
    '--permission-mode',
    'dontAsk',
    '--no-session-persistence',
    '--output-format',
    'text',
    ...(options.maxUsd !== undefined && options.maxUsd !== '' ? ['--max-budget-usd', options.maxUsd] : []),
    '--disallowedTools',
    'WebFetch',
    'WebSearch',
    '--allowedTools',
    ...allowed,
  ];
}

/** Prompt of a step, with its placeholders filled. */
export function agentPrompt(kind: AgentKind, date: string, maxBudget: number, python: string = venvPython()): string {
  const template = readFileSync(path.join(PROMPTS_DIR, `${kind}.md`), 'utf8');
  return template.replaceAll('{{DATE}}', date).replaceAll('{{MAX_BUDGET}}', String(maxBudget)).replaceAll('{{PYTHON}}', python);
}

/** Environment of the pipeline steps: the same, without the AI credentials (they do not need them). */
function stepEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const k of SECRET_ENV) delete env[k];
  return env;
}

function runStep(step: string, date: string, maxBudget: number): number {
  const flags = [`--date=${date}`, `--max-budget=${maxBudget}`];
  process.stdout.write(`\n▶ ${step} ${flags.join(' ')}\n`);
  const r = spawnSync(process.execPath, ['--import', 'tsx', MAIN_SCRIPT, step, ...flags], { cwd: ROOT_DIR, stdio: 'inherit', env: stepEnv() });
  if (r.error) throw r.error;
  return r.status ?? 1;
}

export interface AiConfig {
  provider: AiProvider;
  enabled: boolean;
  /** Why it is disabled (shown in the status). */
  reason: string;
  /** Claude: CLI binary and optional spend cap per session. */
  bin: string;
  maxUsd?: string | undefined;
  /** Gemini: client and models (draft, verification). */
  gemini?: { client: GeminiLike; models: { draft: string; verify: string } };
  /** Gemini: models checked once, lazily (no request at all on a date without candidates). */
  ready?: Promise<string | null>;
  /** Epoch ms after which no AI session or request may still be running. */
  deadline: number;
}

function runAgent(kind: AgentKind, date: string, maxBudget: number, ai: AiConfig, log: Logger): number {
  const timeout = Math.min(AGENT_TIMEOUT_MS, ai.deadline - Date.now());
  if (timeout < 5 * MINUTE_MS) {
    log.error(`Claude (${kind}) no se lanza: no queda tiempo en esta ejecución`);
    return -1;
  }
  process.stdout.write(`\n▶ Claude (${kind}, ${date}): ${AGENT_MODEL} supervisa y los Haiku hacen los borradores\n`);
  const r = spawnSync(ai.bin, agentArgs(kind, date, maxBudget, { maxUsd: ai.maxUsd }), {
    cwd: ROOT_DIR,
    input: agentPrompt(kind, date, maxBudget),
    stdio: ['pipe', 'inherit', 'inherit'],
    timeout,
    env: process.env,
  });
  if (r.error) {
    log.error(`Claude (${kind}) no se pudo ejecutar`, { error: r.error });
    return -1;
  }
  return r.status ?? -1;
}

/** Checks once that the key works and both models exist; the error message, or null. */
export function geminiReady(ai: AiConfig): Promise<string | null> {
  const g = ai.gemini;
  if (g === undefined) return Promise.resolve('Gemini no está configurado');
  ai.ready ??= (async () => {
    try {
      for (const m of new Set([g.models.draft, g.models.verify])) await g.client.checkModel(m);
      return null;
    } catch (err) {
      return (err as Error).message;
    }
  })();
  return ai.ready;
}

/** Short Spanish description of a Gemini task that did not complete everything. */
export function geminiOutcomeText(o: TaskOutcome): string {
  if (o.stopped !== null) return `Gemini se detuvo: ${o.stopped}`;
  const first = o.failed[0];
  return `Gemini: ${o.verified}/${o.pending} verificados${first ? `; ${first.key}: ${first.problems[0] ?? 'sin detalle'}` : ''}`;
}

async function runGemini(kind: AgentKind, date: string, ai: AiConfig, log: Logger): Promise<string> {
  const notReady = await geminiReady(ai);
  if (notReady !== null) return `Gemini no disponible: ${notReady}`;
  const g = ai.gemini!;
  const options = { date, client: g.client, models: g.models, deadline: Math.min(ai.deadline, Date.now() + AGENT_TIMEOUT_MS), log };
  try {
    const outcome = kind === 'classify' ? await geminiClassify(options) : await geminiAnalyze(options);
    return geminiOutcomeText(outcome);
  } catch (err) {
    log.error(`Gemini (${kind}) falló`, { error: err });
    return `Gemini falló: ${(err as Error).message}`;
  }
}

/** Runs a step that may need AI judgments: on exit 1, the AI writes them and the step is run again. */
async function stepWithAgent(kind: AgentKind, date: string, maxBudget: number, ai: AiConfig, log: Logger): Promise<string | null> {
  const label = kind === 'classify' ? 'La revisión semántica' : 'El análisis de los pliegos';
  let code = runStep(kind, date, maxBudget);
  if (code === 0) return null;
  if (code !== 1) return `${kind} terminó con código ${code}`;
  if (!ai.enabled) return `${label} necesita los juicios de IA y la IA no está disponible (${ai.reason})`;
  let detail: string;
  if (ai.provider === 'gemini') {
    detail = await runGemini(kind, date, ai, log);
  } else {
    const agent = runAgent(kind, date, maxBudget, ai, log);
    detail = `Claude: ${agent === -1 ? 'no se pudo ejecutar o se agotó el tiempo' : `código ${agent}`}`;
  }
  code = runStep(kind, date, maxBudget);
  if (code === 0) return null;
  return `${label} con IA no quedó completa (${detail}; ${kind}: código ${code})`;
}

async function processDate(date: string, maxBudget: number, ai: AiConfig, log: Logger): Promise<DailyDateResult> {
  const fail = (message: string): DailyDateResult => {
    log.error(`daily ${date}: ${message}`);
    return dateResult(date, null, message);
  };
  try {
    let code = runStep('scrape', date, maxBudget);
    checkSupplemental(date, maxBudget, log);
    if (code !== 0) return fail(`scrape terminó con código ${code} (alguna fuente oficial falló)`);
    const classify = await stepWithAgent('classify', date, maxBudget, ai, log);
    if (classify !== null) return fail(classify);
    code = runStep('download-documents', date, maxBudget);
    if (code !== 0) return fail(`download-documents terminó con código ${code}`);
    const analyze = await stepWithAgent('analyze', date, maxBudget, ai, log);
    if (analyze !== null) return fail(analyze);
    code = runStep('export', date, maxBudget);
    if (code !== 0) return fail(`export terminó con código ${code}`);
    code = runStep('audit', date, maxBudget);
    if (code !== 0) return fail(`audit encontró comprobaciones de nivel error sin superar (ver data/processed/${date}/quality-checks.json)`);
    const problem = acceptanceProblem(date);
    if (problem !== null) return fail(problem);
    return dateResult(date, loadDatedDataset(date));
  } catch (err) {
    return fail(`error inesperado: ${(err as Error).message}`);
  }
}

function checkSupplemental(date: string, maxBudget: number, log: Logger): void {
  try {
    const code = runStep('source-check', date, maxBudget);
    if (code !== 0) log.warn(`Fuentes complementarias de ${date}: consulta parcial. Ver source-check.json`);
  } catch (error) {
    log.warn(`Fuentes complementarias de ${date}: no se pudo ejecutar la consulta`, { error });
  }
}

export function readDailyStatus(file: string = DAILY_STATUS_PATH): DailyStatus | null {
  if (!existsSync(file)) return null;
  const parsed = DailyStatusSchema.safeParse(JSON.parse(readFileSync(file, 'utf8')) as unknown);
  if (!parsed.success) throw new Error(`${toRepoRelative(file)} no cumple el contrato:\n${formatSchemaError(parsed.error)}`);
  return parsed.data;
}

/** Gemini models of the run: GEMINI_DRAFT_MODEL / GEMINI_VERIFY_MODEL, or the defaults. */
export function geminiModels(env: NodeJS.ProcessEnv): { draft: string; verify: string } {
  return { draft: env['GEMINI_DRAFT_MODEL']?.trim() || DEFAULT_DRAFT_MODEL, verify: env['GEMINI_VERIFY_MODEL']?.trim() || DEFAULT_VERIFY_MODEL };
}

export function aiConfig(provider: AiProvider, enabledFlag: boolean, env: NodeJS.ProcessEnv, deadline: number, log?: Logger): AiConfig {
  const bin = env['CLAUDE_BIN']?.trim() || 'claude';
  const maxUsd = env['DAILY_AI_MAX_USD']?.trim() || undefined;
  const inCi = env['GITHUB_ACTIONS'] === 'true';
  const base = { provider, bin, maxUsd, deadline };
  if (!enabledFlag) {
    const reason = inCi ? 'falta el secreto GEMINI_API_KEY en GitHub' : 'desactivada con --no-ai';
    return { ...base, enabled: false, reason };
  }
  if (provider === 'gemini') {
    const apiKey = env['GEMINI_API_KEY']?.trim() ?? '';
    if (apiKey === '') return { ...base, enabled: false, reason: inCi ? 'falta el secreto GEMINI_API_KEY en GitHub' : 'falta la variable de entorno GEMINI_API_KEY' };
    const client = new GeminiClient({
      apiKey,
      onRetry: ({ attempt, waitMs, reason }) => {
        process.stdout.write(`  Gemini: reintento ${attempt} en ${Math.round(waitMs / 1000)} s (${reason})\n`);
        log?.warn('gemini: reintento', { attempt, waitMs, reason });
      },
    });
    return { ...base, enabled: true, reason: '', gemini: { client, models: geminiModels(env) } };
  }
  return { ...base, enabled: true, reason: '' };
}

function timeBudgetMs(env: NodeJS.ProcessEnv): number {
  const raw = Number(env['DAILY_TIME_BUDGET_MIN']);
  return (Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_TIME_BUDGET_MIN) * MINUTE_MS;
}

function triggerFrom(env: NodeJS.ProcessEnv): (typeof TRIGGERS)[number] {
  if (env['GITHUB_EVENT_NAME'] === 'schedule') return 'schedule';
  if (env['GITHUB_EVENT_NAME'] === 'workflow_dispatch') return 'manual';
  return 'local';
}

function githubOutputs(status: DailyStatus, attemptedDates: readonly string[]): void {
  const run = status.last_run;
  if (run === null) return;
  const summaryFile = process.env['GITHUB_STEP_SUMMARY'];
  if (summaryFile) appendFileSync(summaryFile, summaryMarkdown(status));
  const outputFile = process.env['GITHUB_OUTPUT'];
  if (outputFile) {
    const dates = run.dates.map((r) => shortDate(r.date)).join(', ');
    const found = run.dates.reduce((a, r) => a + r.selected + r.review, 0);
    const title =
      run.outcome === 'new'
        ? `Actualización diaria: ${found} licitación(es) nueva(s) (${dates})`
        : run.outcome === 'none'
          ? `Actualización diaria: sin licitaciones nuevas (${dates})`
          : run.outcome === 'up_to_date'
            ? 'Actualización diaria: sin fechas pendientes'
            : `Actualización diaria con incidencias (${dates})`;
    // `dates` (ISO, space-separated) bounds what the workflow lets change before committing.
    appendFileSync(outputFile, `outcome=${run.outcome}\ndates=${attemptedDates.join(' ')}\ncommit_title=${title}\n`);
  }
}

/** `pnpm run daily` */
export async function run(ctx: CommandContext): Promise<number> {
  const { args, log } = ctx;
  assertKnownFlags(args, COMMAND_FLAGS.daily);
  const maxBudget = requireMaxBudget(args);
  const explicit = getDate(args);
  const maxDates = getInt(args, 'max-dates', { min: 1, max: 10 });
  const trigger = getEnum(args, 'trigger', TRIGGERS) ?? triggerFrom(process.env);
  const start = Date.now();
  const deadline = start + timeBudgetMs(process.env);
  const provider = getEnum(args, 'ai-provider', AI_PROVIDERS) ?? 'gemini';
  const ai = aiConfig(provider, getBool(args, 'ai', true), process.env, deadline, log);

  const startedAt = toZonedDateTime(new Date(start));
  const today = todayMadrid();
  const dates = planDates({ today, processed: acceptedDates(), maxDates, explicit });
  const aiText = !ai.enabled ? ` · IA no disponible (${ai.reason})` : ai.gemini ? ` · IA: Gemini (${ai.gemini.models.draft} → ${ai.gemini.models.verify})` : ' · IA: Claude Code';
  process.stdout.write(`daily ${today}: ${dates.length === 0 ? 'no hay fechas pendientes' : `fechas a procesar ${dates.join(', ')}`}${aiText}\n`);
  log.info('daily: plan', { today, dates, ai: ai.enabled, provider: ai.provider, models: ai.gemini?.models, trigger });

  const results: DailyDateResult[] = [];
  const supplementalDate = explicit ?? addDays(today, -1);
  const attemptedDates = new Set([supplementalDate]);
  checkSupplemental(supplementalDate, maxBudget, log);
  for (const date of dates) {
    // A date not started stays pending and is planned again in the next run.
    if (Date.now() > deadline - LAST_DATE_MARGIN_MS) {
      process.stdout.write(`\nSin tiempo para empezar ${date} en esta ejecución: queda pendiente para la siguiente\n`);
      log.info('daily: fecha aplazada por tiempo', { date });
      results.push(dateResult(date, null, 'Fecha aplazada por falta de tiempo en esta ejecución'));
      continue;
    }
    attemptedDates.add(date);
    results.push(await processDate(date, maxBudget, ai, log));
  }

  const merge = await rebuildMainDataset();
  process.stdout.write(
    `\nmerge → ${toRepoRelative(PATHS.tendersJson)}: ${merge.dates.length} fecha(s) publicadas (${merge.dates.join(', ')}), ${merge.tenders} seleccionadas y ${merge.review} en revisión${merge.changed ? '' : ' (sin cambios)'}\n` +
      merge.skipped.map((s) => `  sin publicar ${s.date}: ${s.reason}\n`).join(''),
  );

  const publishedResults = publicationResults(results, merge.blocked);
  const status = nextStatus(readDailyStatus(), { startedAt, finishedAt: toZonedDateTime(new Date()), trigger, results: publishedResults });
  const parsed = DailyStatusSchema.parse(status);
  await writeJsonAtomic(DAILY_STATUS_PATH, parsed);
  githubOutputs(parsed, [...attemptedDates]);
  process.stdout.write(summaryMarkdown(parsed));
  log.info('daily: fin', { outcome: parsed.last_run?.outcome, results: publishedResults });
  const outcome = parsed.last_run?.outcome;
  return outcome === 'partial' || outcome === 'failed' ? 1 : 0;
}

/** `pnpm run merge` (also the last step of `pipeline`). */
export async function runMerge(ctx: CommandContext): Promise<number> {
  assertKnownFlags(ctx.args, COMMAND_FLAGS.merge);
  const merge = await rebuildMainDataset();
  for (const s of merge.skipped) process.stdout.write(`  sin publicar ${s.date}: ${s.reason}\n`);
  if (merge.blocked.length > 0) {
    process.stderr.write(`merge: se conserva el acumulado anterior. Revisa ${merge.blocked.map((b) => b.date + ' (' + b.reason + ')').join(', ')}\n`);
    return 1;
  }
  if (merge.dates.length === 0) {
    process.stderr.write(`merge: ninguna fecha tiene una auditoría superada; ${toRepoRelative(PATHS.tendersJson)} no se toca\n`);
    return 1;
  }
  process.stdout.write(
    `merge → ${toRepoRelative(PATHS.tendersJson)}: fechas ${merge.dates.join(', ')} · ${merge.tenders} seleccionadas · ${merge.review} en revisión${merge.changed ? '' : ' (sin cambios)'}\n`,
  );
  return 0;
}
