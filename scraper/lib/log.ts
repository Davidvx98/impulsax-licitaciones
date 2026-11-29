/**
 * Logging: one JSON object per line (JSONL) in logs/ plus readable console output.
 *
 * - File: logs/<name>-<YYYYMMDD-HHMMSS>-<pid>.jsonl, every level ≥ fileLevel (default debug).
 * - Console: levels ≥ consoleLevel (default info, or IMPULSAX_LOG_LEVEL); warn/error go to stderr.
 * Lines are appended synchronously so nothing is lost if the process is killed.
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { PATHS } from '../config.ts';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Readonly<Record<LogLevel, number>> = { debug: 10, info: 20, warn: 30, error: 40 };

export function isLogLevel(value: string): value is LogLevel {
  return value in LEVEL_ORDER;
}

export interface LoggerOptions {
  /** Logger name (usually the command), shown in console and stored in each line. */
  name: string;
  /** Directory for the JSONL file; null disables the file. Default: PATHS.logs. */
  dir?: string | null;
  /** Explicit JSONL file path (overrides dir). */
  file?: string;
  consoleLevel?: LogLevel;
  fileLevel?: LogLevel;
  /** Disable console output entirely (tests). */
  silent?: boolean;
  /** Fields added to every line. */
  context?: Record<string, unknown>;
}

/** Converts Errors (with cause/code) and bigints into JSON-friendly values. */
export function serializeForLog(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[depth]';
  if (value instanceof Error) {
    const out: Record<string, unknown> = { name: value.name, message: value.message };
    const code = (value as NodeJS.ErrnoException).code;
    if (code !== undefined) out['code'] = code;
    if (value.stack) out['stack'] = value.stack;
    if (value.cause !== undefined) out['cause'] = serializeForLog(value.cause, depth + 1);
    return out;
  }
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) return value.map((v) => serializeForLog(v, depth + 1));
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = serializeForLog(v, depth + 1);
    return out;
  }
  return value;
}

function stamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function formatConsoleValue(v: unknown): string {
  if (typeof v === 'string') return /\s/.test(v) ? JSON.stringify(v) : v;
  if (v instanceof Error) return JSON.stringify(v.message);
  try {
    return JSON.stringify(serializeForLog(v));
  } catch {
    return String(v);
  }
}

export class Logger {
  readonly name: string;
  readonly file: string | null;
  private readonly consoleLevel: LogLevel;
  private readonly fileLevel: LogLevel;
  private readonly silent: boolean;
  private readonly context: Record<string, unknown>;

  constructor(options: LoggerOptions) {
    this.name = options.name;
    const envLevel = process.env['IMPULSAX_LOG_LEVEL']?.trim().toLowerCase();
    this.consoleLevel = options.consoleLevel ?? (envLevel !== undefined && isLogLevel(envLevel) ? envLevel : 'info');
    this.fileLevel = options.fileLevel ?? 'debug';
    this.silent = options.silent ?? false;
    this.context = { ...(options.context ?? {}) };
    if (options.file !== undefined) {
      this.file = options.file;
    } else {
      const dir = options.dir === undefined ? PATHS.logs : options.dir;
      this.file = dir === null ? null : path.join(dir, `${options.name}-${stamp(new Date())}-${process.pid}.jsonl`);
    }
    if (this.file !== null) mkdirSync(path.dirname(this.file), { recursive: true });
  }

  /** Logger writing to the same file with extra context fields. */
  child(context: Record<string, unknown>, name?: string): Logger {
    const opts: LoggerOptions = {
      name: name ?? this.name,
      consoleLevel: this.consoleLevel,
      fileLevel: this.fileLevel,
      silent: this.silent,
      context: { ...this.context, ...context },
    };
    if (this.file !== null) opts.file = this.file;
    else opts.dir = null;
    return new Logger(opts);
  }

  debug(msg: string, data?: Record<string, unknown>): void {
    this.write('debug', msg, data);
  }

  info(msg: string, data?: Record<string, unknown>): void {
    this.write('info', msg, data);
  }

  warn(msg: string, data?: Record<string, unknown>): void {
    this.write('warn', msg, data);
  }

  error(msg: string, data?: Record<string, unknown>): void {
    this.write('error', msg, data);
  }

  private write(level: LogLevel, msg: string, data?: Record<string, unknown>): void {
    const now = new Date();
    if (this.file !== null && LEVEL_ORDER[level] >= LEVEL_ORDER[this.fileLevel]) {
      const line: Record<string, unknown> = { ts: now.toISOString(), level, logger: this.name, msg, ...this.context };
      if (data !== undefined) line['data'] = serializeForLog(data);
      let text: string;
      try {
        text = JSON.stringify(line);
      } catch {
        text = JSON.stringify({ ts: line['ts'], level, logger: this.name, msg, data: '[no serializable]' });
      }
      try {
        appendFileSync(this.file, `${text}\n`, 'utf8');
      } catch (err) {
        if (!this.silent) process.stderr.write(`[log] no se pudo escribir en ${this.file}: ${(err as Error).message}\n`);
      }
    }
    if (!this.silent && LEVEL_ORDER[level] >= LEVEL_ORDER[this.consoleLevel]) {
      const time = now.toTimeString().slice(0, 8);
      const fields = { ...this.context, ...(data ?? {}) };
      const extra = Object.entries(fields)
        .map(([k, v]) => `${k}=${formatConsoleValue(v)}`)
        .join(' ');
      const text = `${time} ${level.toUpperCase().padEnd(5)} [${this.name}] ${msg}${extra ? `  ${extra}` : ''}\n`;
      if (level === 'warn' || level === 'error') process.stderr.write(text);
      else process.stdout.write(text);
    }
  }
}

/** Logger for a pipeline command, writing logs/<command>-<stamp>-<pid>.jsonl. */
export function createLogger(name: string, options: Omit<LoggerOptions, 'name'> = {}): Logger {
  return new Logger({ name, ...options });
}
