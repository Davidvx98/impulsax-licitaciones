/**
 * Pipeline entry point: `tsx scraper/main.ts <command> [--key=value ...]`
 * (package scripts: `pnpm run scrape --date=2026-12-14 --max-budget=15000`).
 *
 * Exit codes: 0 ok · 1 failure · 2 command not implemented yet · 64 usage error · 130 interrupted.
 * A command that is not implemented NEVER pretends to succeed: it prints
 * "No implementado todavía (Fase N)" and exits with 2.
 *
 * To connect a command, give its spec a `load` function returning its `run(ctx)`, e.g.
 *   load: async () => (await import('./scrape.ts')).run,
 * `run` receives { args, db, log, runId } and returns the exit code. It should validate its
 * own flags with assertKnownFlags/requireDate/requireMaxBudget from ./lib/args.ts.
 */
import { pathToFileURL } from 'node:url';
import { ArgError, getDate, getMaxBudget, parseArgs, type ParsedArgs } from './lib/args.ts';
import { argsForStep, flagsUnknownToSteps, isCommandName } from './lib/flags.ts';
import type { Db, RunStatus } from './lib/db.ts';
import type { Logger } from './lib/log.ts';

export const EXIT_OK = 0;
export const EXIT_FAILURE = 1;
export const EXIT_NOT_IMPLEMENTED = 2;
export const EXIT_USAGE = 64;
export const EXIT_INTERRUPTED = 130;

export interface CommandContext {
  args: ParsedArgs;
  db: Db;
  log: Logger;
  runId: number;
}

export type CommandRun = (ctx: CommandContext) => Promise<number>;

export interface CommandSpec {
  name: string;
  /** Phase of PROGRESS.md / SPEC §18 that implements it. */
  phase: number;
  summary: string;
  usage: string;
  /** undefined → not implemented yet. */
  load?: () => Promise<CommandRun>;
}

export const COMMANDS: readonly CommandSpec[] = [
  {
    name: 'scrape',
    phase: 2,
    summary:
      'Descarga los feeds oficiales (PLACSP), consolida los expedientes y aplica el filtro amplio: fecha de publicación inicial, presupuesto sin IVA y relevancia por CPV y palabras clave. --rescope aplica un límite igual o menor a la extracción ya guardada, sin peticiones.',
    usage: '--date=AAAA-MM-DD --max-budget=N [--source=auto|http|zip] [--feeds=643,1044,1143] [--max-pages=N] [--offline | --rescope]',
    load: async () => (await import('./scrape.ts')).run,
  },
  {
    name: 'classify',
    phase: 4,
    summary: 'Clasificación semántica (categorías y subcategorías), deduplicación y apartado de revisión.',
    usage: '--date=AAAA-MM-DD [--accept-drafts]',
    load: async () => (await import('../analyzer/classification/classify.ts')).run,
  },
  {
    name: 'download-documents',
    phase: 5,
    summary: 'Descarga los pliegos (PCAP, PPT, anexos, rectificaciones) y guarda los originales con su sha256.',
    usage: '--date=AAAA-MM-DD [--include-pending] [--keys=k1,k2]',
    load: async () => (await import('./documents.ts')).run,
  },
  {
    name: 'analyze',
    phase: 6,
    summary: 'Extrae el texto de los PDF y los bloques de cada expediente; valora la dificultad (Fase 7).',
    usage: '--date=AAAA-MM-DD [--accept-drafts] [--keys=k1,k2]',
    load: async () => (await import('../analyzer/analysis/analyze.ts')).run,
  },
  {
    name: 'audit',
    phase: 10,
    summary: 'Comprobaciones de calidad del dataset final contra el contrato y las fuentes originales (relectura del XML, enlaces, credenciales, falsos negativos).',
    usage: '--date=AAAA-MM-DD [--no-links]',
    load: async () => (await import('./audit.ts')).run,
  },
  {
    name: 'export',
    phase: 9,
    summary: 'Genera data/processed/tenders.json (validado con src/lib/schema.ts) y las exportaciones JSON y CSV.',
    usage: '--date=AAAA-MM-DD',
    load: async () => (await import('./export.ts')).run,
  },
  {
    name: 'merge',
    phase: 9,
    summary:
      'Publica en data/processed/tenders.json (lo que lee la web) todas las fechas cuyo audit no tiene errores, acumuladas. Sin cambios, no reescribe nada.',
    usage: '',
    load: async () => (await import('./daily/run.ts')).runMerge,
  },
  {
    name: 'daily',
    phase: 11,
    summary:
      'Actualización diaria, a mano: procesa ayer y los días que falten, pide los juicios de IA (Gemini por defecto; Claude Code con --ai-provider=claude) solo si hay candidatas, publica con merge y escribe data/processed/daily-status.json.',
    usage: '--max-budget=N [--date=AAAA-MM-DD] [--max-dates=N] [--no-ai] [--ai-provider=gemini|claude] [--trigger=schedule|manual|local]',
    load: async () => (await import('./daily/run.ts')).run,
  },
  {
    name: 'blocked-sources',
    phase: 1,
    summary:
      'Licitaciones de las fuentes que bloquean el acceso automático (Euskadi por su API oficial; Comunidad de Madrid, Castilla y León, Canarias y Aragón desde la Plataforma de Contratación; documentos no obtenidos), con el enlace de cada una y los enlaces para revisarlas a mano.',
    usage: '--date=AAAA-MM-DD [--max-budget=N] [--offline]',
    load: async () => (await import('./blocked-sources.ts')).run,
  },
  {
    name: 'review-capture',
    phase: 1,
    summary: 'Coteja el JSON de una captura manual con los expedientes del scrape local de una fecha.',
    usage: '--date=AAAA-MM-DD --file=ruta-del-JSON',
    load: async () => (await import('./manual-captures.ts')).run,
  },
  {
    name: 'source-check',
    phase: 1,
    summary: 'Cruza las publicaciones directas de Galicia, Euskadi y Andalucía con los datos locales de PLACSP.',
    usage: '--date=AAAA-MM-DD [--max-budget=N]',
    load: async () => (await import('./source-check.ts')).run,
  },
];

/** Order of `pipeline` (SPEC §15). */
// export builds the dataset of the date, audit checks it against the contract and the original
// sources (D-008) and merge publishes the accepted dates in data/processed/tenders.json (D-022).
export const PIPELINE_ORDER: readonly string[] = ['scrape', 'classify', 'download-documents', 'analyze', 'export', 'audit', 'merge'];

export function notImplementedMessage(spec: Pick<CommandSpec, 'phase'>): string {
  return `No implementado todavía (Fase ${spec.phase})`;
}

function findCommand(name: string): CommandSpec | undefined {
  return COMMANDS.find((c) => c.name === name);
}

export function helpText(): string {
  const lines = [
    'Explorador de licitaciones públicas · pipeline',
    '',
    'Uso:  pnpm run <comando> [--clave=valor ...]',
    '      tsx scraper/main.ts <comando> [--clave=valor ...]',
    '',
    'Comandos:',
  ];
  for (const c of COMMANDS) {
    const state = c.load ? '' : `  [${notImplementedMessage(c)}]`;
    lines.push(`  ${c.name.padEnd(20)} ${c.usage}${state}`);
    lines.push(`  ${' '.repeat(20)} ${c.summary}`);
  }
  lines.push(`  ${'pipeline'.padEnd(20)} --date=AAAA-MM-DD --max-budget=N [opciones de cualquier paso]`);
  lines.push(`  ${' '.repeat(20)} Ejecuta en orden: ${PIPELINE_ORDER.join(' → ')}. Cada paso recibe solo sus opciones (p. ej. --offline va a scrape). Se detiene en el primer paso que falle o no esté implementado.`);
  lines.push(
    '',
    'Opciones comunes:',
    '  --date=AAAA-MM-DD     fecha de publicación inicial a analizar (Europe/Madrid)',
    '  --max-budget=N        límite del presupuesto base SIN IVA (igual o inferior), en euros; el habitual es 15000',
    '  --help                muestra esta ayuda (o la de un comando: pnpm run scrape --help)',
    '',
    'Códigos de salida: 0 correcto · 1 error · 2 no implementado · 64 uso incorrecto · 130 interrumpido.',
    'Ejemplo: pnpm run pipeline --date=2026-12-14 --max-budget=15000',
  );
  return lines.join('\n');
}

function commandHelp(spec: CommandSpec): string {
  const state = spec.load ? 'Implementado.' : `${notImplementedMessage(spec)}.`;
  return [`pnpm run ${spec.name} ${spec.usage}`, '', spec.summary, '', state].join('\n');
}

function statusForExit(code: number): Exclude<RunStatus, 'running'> {
  if (code === EXIT_OK) return 'ok';
  if (code === EXIT_NOT_IMPLEMENTED) return 'not_implemented';
  if (code === EXIT_INTERRUPTED) return 'interrupted';
  return 'failed';
}

interface Session {
  db: Db;
  log: Logger;
}

async function openSession(name: string): Promise<Session> {
  const [{ Db }, { createLogger }] = await Promise.all([import('./lib/db.ts'), import('./lib/log.ts')]);
  return { db: Db.open(), log: createLogger(name) };
}

/** Runs one implemented command inside a `runs` row. */
async function runCommand(spec: CommandSpec, run: CommandRun, args: ParsedArgs, session: Session): Promise<number> {
  const { db } = session;
  const runId = db.startRun(spec.name, args.raw);
  const log = session.log.child({ run_id: runId }, spec.name);
  const onSigint = (): void => {
    try {
      db.finishRun(runId, 'interrupted', EXIT_INTERRUPTED);
    } finally {
      process.exit(EXIT_INTERRUPTED);
    }
  };
  process.once('SIGINT', onSigint);
  let code: number;
  try {
    code = await run({ args, db, log, runId });
  } catch (err) {
    if (err instanceof ArgError) {
      process.stderr.write(`Error de uso: ${err.message}\nAyuda: pnpm run ${spec.name} --help\n`);
      code = EXIT_USAGE;
    } else {
      log.error(`El comando ${spec.name} ha fallado`, { error: err });
      db.recordError({ runId, stage: spec.name, message: (err as Error).message ?? String(err), detail: { stack: (err as Error).stack } });
      code = EXIT_FAILURE;
    }
  } finally {
    process.removeListener('SIGINT', onSigint);
  }
  db.finishRun(runId, statusForExit(code), code);
  log.info(`Fin de ${spec.name}`, { exit_code: code, log_file: session.log.file });
  return code;
}

async function runPipeline(args: ParsedArgs): Promise<number> {
  // Check every step first: never start a pipeline that is known to be unable to finish.
  for (const name of PIPELINE_ORDER) {
    const spec = findCommand(name);
    if (!spec) throw new Error(`Paso desconocido en PIPELINE_ORDER: ${name}`);
    if (!spec.load) {
      process.stderr.write(`pipeline: el paso "${name}" no está implementado. ${notImplementedMessage(spec)}\n`);
      return EXIT_NOT_IMPLEMENTED;
    }
  }
  // Each step only receives the flags it accepts (e.g. --offline goes to scrape only); a flag that
  // no step accepts is a usage error before anything runs.
  const steps = PIPELINE_ORDER.filter(isCommandName);
  const unknown = flagsUnknownToSteps(args, steps);
  if (unknown.length > 0) {
    process.stderr.write(`Error de uso: ningún paso del pipeline acepta ${unknown.map((k) => `--${k}`).join(', ')}\n\n${helpText()}\n`);
    return EXIT_USAGE;
  }
  const session = await openSession('pipeline');
  const pipelineRun = session.db.startRun('pipeline', args.raw);
  let code = EXIT_OK;
  try {
    for (const name of PIPELINE_ORDER) {
      const spec = findCommand(name) as CommandSpec;
      const run = await (spec.load as () => Promise<CommandRun>)();
      session.log.info(`pipeline → ${name}`);
      code = await runCommand(spec, run, isCommandName(name) ? argsForStep(args, name) : args, session);
      if (code !== EXIT_OK) {
        session.log.error(`pipeline detenido en "${name}"`, { exit_code: code });
        break;
      }
    }
  } finally {
    session.db.finishRun(pipelineRun, statusForExit(code), code);
    session.db.close();
  }
  return code;
}

/** Entry point (exported for tests). Returns the process exit code. */
export async function main(argv: readonly string[]): Promise<number> {
  let args: ParsedArgs;
  try {
    args = parseArgs(argv);
    // Common options are validated up front for every command (clear usage errors first).
    getDate(args);
    getMaxBudget(args);
  } catch (err) {
    if (err instanceof ArgError) {
      process.stderr.write(`Error de uso: ${err.message}\n\n${helpText()}\n`);
      return EXIT_USAGE;
    }
    throw err;
  }

  const wantsHelp = args.flags.get('help') === true;
  if (args.command === null || args.command === 'help') {
    process.stdout.write(`${helpText()}\n`);
    return args.command === 'help' || wantsHelp ? EXIT_OK : EXIT_USAGE;
  }

  if (args.command === 'pipeline') {
    if (wantsHelp) {
      process.stdout.write(`${helpText()}\n`);
      return EXIT_OK;
    }
    return runPipeline(args);
  }

  const spec = findCommand(args.command);
  if (!spec) {
    process.stderr.write(`Comando desconocido: "${args.command}"\n\n${helpText()}\n`);
    return EXIT_USAGE;
  }
  if (wantsHelp) {
    process.stdout.write(`${commandHelp(spec)}\n`);
    return EXIT_OK;
  }
  if (!spec.load) {
    process.stderr.write(`${spec.name}: ${notImplementedMessage(spec)}\n`);
    return EXIT_NOT_IMPLEMENTED;
  }

  const run = await spec.load();
  const session = await openSession(spec.name);
  try {
    return await runCommand(spec, run, args, session);
  } finally {
    session.db.close();
  }
}

const invokedDirectly = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (err: unknown) => {
      process.stderr.write(`Error inesperado: ${(err as Error).stack ?? String(err)}\n`);
      process.exitCode = EXIT_FAILURE;
    },
  );
}
