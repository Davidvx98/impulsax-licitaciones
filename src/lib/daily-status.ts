/**
 * Status of the daily update (data/processed/daily-status.json, written by `pnpm run daily`
 * in the GitHub Actions cron), read by the header at build time.
 * - File missing → null (the header says nothing about it).
 * - File present but invalid → throws, so `astro build` fails instead of showing wrong data.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DailyStatusSchema, formatSchemaError, type DailyStatus } from './schema.ts';

export const DEFAULT_DAILY_STATUS_PATH = path.join('data', 'processed', 'daily-status.json');

export function loadDailyStatus(file: string = path.resolve(process.cwd(), DEFAULT_DAILY_STATUS_PATH)): DailyStatus | null {
  if (!existsSync(file)) return null;
  const parsed = DailyStatusSchema.safeParse(JSON.parse(readFileSync(file, 'utf8')) as unknown);
  if (!parsed.success) throw new Error(`${file} no cumple el contrato (src/lib/schema.ts › DailyStatusSchema):\n${formatSchemaError(parsed.error)}`);
  return parsed.data;
}
