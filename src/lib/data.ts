/**
 * Dataset loader used by the web at build time (Astro frontmatter runs in Node).
 *
 * - Path: process.env.IMPULSAX_DATA (relative paths resolve against the current working
 *   directory, i.e. the project root when running the package scripts) or data/processed/tenders.json.
 * - File missing → returns null, so the page can show an honest empty state.
 * - File present but unreadable, not JSON or not matching the contract → throws
 *   DatasetValidationError, which makes `astro build` fail with a clear message.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatasetSchema, formatSchemaError, type Dataset } from './schema.ts';

/** Default dataset location, relative to the project root. */
export const DEFAULT_DATASET_PATH = path.join('data', 'processed', 'tenders.json');

export class DatasetValidationError extends Error {
  readonly datasetPath: string;

  constructor(datasetPath: string, message: string) {
    super(message);
    this.name = 'DatasetValidationError';
    this.datasetPath = datasetPath;
  }
}

export interface LoadDatasetOptions {
  /** Explicit path (overrides IMPULSAX_DATA). */
  path?: string;
  /** Environment to read IMPULSAX_DATA from (defaults to process.env). */
  env?: Record<string, string | undefined>;
  /** Base directory for relative paths (defaults to process.cwd()). */
  cwd?: string;
}

/** Absolute path of the dataset that loadDataset() would read. */
export function resolveDatasetPath(options: LoadDatasetOptions = {}): string {
  const env = options.env ?? process.env;
  const fromEnv = env['IMPULSAX_DATA']?.trim();
  const chosen = options.path ?? (fromEnv !== undefined && fromEnv !== '' ? fromEnv : DEFAULT_DATASET_PATH);
  return path.resolve(options.cwd ?? process.cwd(), chosen);
}

/**
 * Reads and validates the dataset. Returns null if the file does not exist.
 * @throws DatasetValidationError if the file exists but cannot be read, parsed or validated.
 */
export function loadDataset(options: LoadDatasetOptions = {}): Dataset | null {
  const file = resolveDatasetPath(options);
  if (!existsSync(file)) {
    const env = options.env ?? process.env;
    if (options.path === undefined && (env['IMPULSAX_DATA']?.trim() ?? '') !== '') {
      console.warn(`[impulsax] IMPULSAX_DATA apunta a un archivo que no existe: ${file}. Se mostrará el estado vacío.`);
    }
    return null;
  }

  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (err) {
    throw new DatasetValidationError(file, `No se pudo leer el dataset ${file}: ${(err as Error).message}`);
  }

  let json: unknown;
  try {
    // Strip a UTF-8 BOM if an editor added one.
    json = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (err) {
    throw new DatasetValidationError(file, `El dataset ${file} no es JSON válido: ${(err as Error).message}`);
  }

  const result = DatasetSchema.safeParse(json);
  if (!result.success) {
    throw new DatasetValidationError(
      file,
      `El dataset ${file} no cumple el contrato de datos (src/lib/schema.ts):\n${formatSchemaError(result.error)}`,
    );
  }
  return result.data;
}
