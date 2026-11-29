/**
 * Command-line arguments: `<command> [--key=value] [--flag] [--no-flag]`.
 *
 * Only the `--key=value` form takes values (`--date 2026-11-24` with a space is rejected,
 * to avoid ambiguity with boolean flags). pnpm forwards every argument after the script name (a literal `--` is skipped):
 *   pnpm run scrape --date=2026-11-24 --max-budget=70000
 */
import { isValidIsoDate } from './dates.ts';

/** Usage error: main.ts prints it with the help hint and exits with EXIT_USAGE. */
export class ArgError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ArgError';
  }
}

export interface ParsedArgs {
  command: string | null;
  /** Flag values: string for `--k=v`, true for `--k`, false for `--no-k`. Keys are kebab-case. */
  flags: Map<string, string | boolean>;
  /** The raw argv received (for logging / the runs table). */
  raw: string[];
}

const FLAG_NAME_RE = /^[a-z][a-z0-9-]*$/;

/** Parses argv (without node and the script path). */
export function parseArgs(argv: readonly string[]): ParsedArgs {
  const flags = new Map<string, string | boolean>();
  let command: string | null = null;
  for (const token of argv) {
    if (token === '--') continue;
    if (token.startsWith('--')) {
      const body = token.slice(2);
      const eq = body.indexOf('=');
      const name = eq === -1 ? body : body.slice(0, eq);
      if (!FLAG_NAME_RE.test(name)) throw new ArgError(`Opción no válida: "${token}"`);
      let key = name;
      let value: string | boolean;
      if (eq !== -1) {
        value = body.slice(eq + 1);
      } else if (name.startsWith('no-') && name.length > 3) {
        key = name.slice(3);
        value = false;
      } else {
        value = true;
      }
      if (flags.has(key)) throw new ArgError(`Opción repetida: --${key}`);
      flags.set(key, value);
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      if (token === '-h') {
        flags.set('help', true);
        continue;
      }
      throw new ArgError(`Opción no válida: "${token}" (usa --clave=valor)`);
    }
    if (command === null) {
      command = token;
      continue;
    }
    throw new ArgError(`Argumento inesperado: "${token}". Las opciones van como --clave=valor.`);
  }
  return { command, flags, raw: [...argv] };
}

/** Throws if a flag outside `allowed` was given (catches typos such as --max-budjet). */
export function assertKnownFlags(args: ParsedArgs, allowed: readonly string[]): void {
  const ok = new Set([...allowed, 'help']);
  const unknown = [...args.flags.keys()].filter((k) => !ok.has(k));
  if (unknown.length > 0) {
    throw new ArgError(
      `Opción desconocida: ${unknown.map((k) => `--${k}`).join(', ')}. Opciones válidas: ${allowed.map((k) => `--${k}`).join(', ') || '(ninguna)'}`,
    );
  }
}

function stringFlag(args: ParsedArgs, name: string): string | undefined {
  const v = args.flags.get(name);
  if (v === undefined) return undefined;
  if (typeof v === 'boolean') throw new ArgError(`--${name} necesita un valor: --${name}=...`);
  const trimmed = v.trim();
  if (trimmed === '') throw new ArgError(`--${name} no puede estar vacío`);
  return trimmed;
}

export function getString(args: ParsedArgs, name: string): string | undefined {
  return stringFlag(args, name);
}

/** `--date=YYYY-MM-DD` (real calendar date). */
export function getDate(args: ParsedArgs, name = 'date'): string | undefined {
  const v = stringFlag(args, name);
  if (v === undefined) return undefined;
  if (!isValidIsoDate(v)) throw new ArgError(`--${name}=${v} no es una fecha válida (formato AAAA-MM-DD, p. ej. 2026-11-24)`);
  return v;
}

export function requireDate(args: ParsedArgs, name = 'date'): string {
  const v = getDate(args, name);
  if (v === undefined) throw new ArgError(`Falta --${name}=AAAA-MM-DD`);
  return v;
}

const PLAIN_NUMBER_RE = /^\d+(\.\d+)?$/;

/**
 * `--max-budget=N`: positive amount in euros WITHOUT VAT. Only plain digits with an optional
 * dot for decimals are accepted (`70000`, `69999.99`); thousand separators such as `70.000`
 * or `70,000` are rejected because they are ambiguous.
 */
export function getMaxBudget(args: ParsedArgs, name = 'max-budget'): number | undefined {
  const v = stringFlag(args, name);
  if (v === undefined) return undefined;
  if (!PLAIN_NUMBER_RE.test(v) || (v.includes('.') && /^\d{1,3}\.\d{3}$/.test(v))) {
    throw new ArgError(`--${name}=${v} no es válido: usa solo cifras, sin separador de miles (p. ej. --${name}=70000)`);
  }
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0 || n > 1e12) throw new ArgError(`--${name}=${v} fuera de rango (debe ser > 0)`);
  return n;
}

export function requireMaxBudget(args: ParsedArgs, name = 'max-budget'): number {
  const v = getMaxBudget(args, name);
  if (v === undefined) throw new ArgError(`Falta --${name}=N (importe sin IVA, p. ej. 70000)`);
  return v;
}

export interface IntOptions {
  min?: number;
  max?: number;
}

export function getInt(args: ParsedArgs, name: string, options: IntOptions = {}): number | undefined {
  const v = stringFlag(args, name);
  if (v === undefined) return undefined;
  if (!/^-?\d+$/.test(v)) throw new ArgError(`--${name}=${v} debe ser un número entero`);
  const n = Number(v);
  if (options.min !== undefined && n < options.min) throw new ArgError(`--${name} debe ser ≥ ${options.min}`);
  if (options.max !== undefined && n > options.max) throw new ArgError(`--${name} debe ser ≤ ${options.max}`);
  return n;
}

/** Boolean flag: `--x` → true, `--no-x` → false, `--x=true|false|1|0|yes|no|si|sí`. */
export function getBool(args: ParsedArgs, name: string, defaultValue = false): boolean {
  const v = args.flags.get(name);
  if (v === undefined) return defaultValue;
  if (typeof v === 'boolean') return v;
  const s = v.trim().toLowerCase();
  if (['true', '1', 'yes', 'si', 'sí'].includes(s)) return true;
  if (['false', '0', 'no'].includes(s)) return false;
  throw new ArgError(`--${name}=${v} debe ser true o false`);
}

/** Comma-separated list: `--sources=643,1044` → ['643', '1044'] (empty items removed). */
export function getList(args: ParsedArgs, name: string): string[] | undefined {
  const v = stringFlag(args, name);
  if (v === undefined) return undefined;
  const items = v.split(',').map((s) => s.trim()).filter((s) => s !== '');
  if (items.length === 0) throw new ArgError(`--${name} no contiene ningún valor`);
  return items;
}

/** One value out of a fixed set. */
export function getEnum<const T extends string>(args: ParsedArgs, name: string, values: readonly T[]): T | undefined {
  const v = stringFlag(args, name);
  if (v === undefined) return undefined;
  if (!(values as readonly string[]).includes(v)) {
    throw new ArgError(`--${name}=${v} no es válido. Valores posibles: ${values.join(', ')}`);
  }
  return v as T;
}
