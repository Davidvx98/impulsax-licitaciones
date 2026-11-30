/**
 * Minimal client of the Gemini API (REST `generateContent`), used by the daily update to
 * write the AI judgments (D-023). No SDK: one `fetch` per request.
 *
 * - The key travels only in the `x-goog-api-key` header, never in the URL, logs or errors.
 * - JSON mode (`responseMimeType: application/json`); the caller validates the answer with Zod.
 * - Retries 429, 5xx, timeouts and network errors with exponential backoff and jitter,
 *   honouring the server's RetryInfo delay. 400/401/403/404 are not retried.
 * - The model has no tools: it only returns text. Whatever it says is checked and written by
 *   the pipeline (scraper/daily/gemini-tasks.ts).
 */

export const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
/**
 * Defaults (stable models listed at https://aistudio.google.com/docs/models on 2026-11-30).
 * Override with GEMINI_DRAFT_MODEL / GEMINI_VERIFY_MODEL (GitHub repository variables).
 */
export const DEFAULT_DRAFT_MODEL = 'gemini-3.5-flash-lite';
export const DEFAULT_VERIFY_MODEL = 'gemini-3.8-flash';

export interface GeminiPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

export interface GeminiRequest {
  model: string;
  system: string;
  /** Parts of the single user turn. */
  parts: GeminiPart[];
  maxOutputTokens: number;
}

export interface GeminiUsage {
  prompt: number;
  output: number;
  thoughts: number;
}

export interface GeminiResult {
  text: string;
  /** Model version reported by the API (falls back to the requested model). */
  model: string;
  usage: GeminiUsage;
}

/** What the tasks need from the client (a fake in the tests). */
export interface GeminiLike {
  generate(req: GeminiRequest, options?: { timeoutMs?: number }): Promise<GeminiResult>;
  checkModel(model: string): Promise<void>;
}

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly status: number | null = null,
    readonly retryable = false,
  ) {
    super(message);
    this.name = 'GeminiError';
  }
}

export function requestBody(req: GeminiRequest): Record<string, unknown> {
  return {
    systemInstruction: { parts: [{ text: req.system }] },
    contents: [{ role: 'user', parts: req.parts }],
    generationConfig: { responseMimeType: 'application/json', maxOutputTokens: req.maxOutputTokens },
  };
}

interface RawResponse {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
  modelVersion?: string;
}

/** Text of the answer (thought parts excluded). Throws when the answer is blocked or cut. */
export function parseResponse(json: unknown, requestedModel: string): GeminiResult {
  const r = (json ?? {}) as RawResponse;
  if (r.promptFeedback?.blockReason) throw new GeminiError(`Gemini bloqueó la petición (${r.promptFeedback.blockReason})`);
  const c = r.candidates?.[0];
  if (!c) throw new GeminiError('Gemini no devolvió ninguna respuesta');
  if (c.finishReason !== undefined && c.finishReason !== 'STOP') {
    const why = c.finishReason === 'MAX_TOKENS' ? 'la respuesta superó el máximo de tokens de salida' : `finishReason ${c.finishReason}`;
    throw new GeminiError(`Gemini no terminó la respuesta: ${why}`);
  }
  const text = (c.content?.parts ?? [])
    .filter((p) => p.thought !== true && typeof p.text === 'string')
    .map((p) => p.text)
    .join('');
  if (text.trim() === '') throw new GeminiError('Gemini devolvió una respuesta vacía');
  const u = r.usageMetadata ?? {};
  return {
    text,
    model: r.modelVersion?.trim() || requestedModel,
    usage: { prompt: u.promptTokenCount ?? 0, output: u.candidatesTokenCount ?? 0, thoughts: u.thoughtsTokenCount ?? 0 },
  };
}

/** JSON of the answer; tolerates a ```json fence around it. */
export function parseJsonText(text: string): unknown {
  const fenced = /^\s*```(?:json)?\s*\n([\s\S]*?)\n\s*```\s*$/.exec(text);
  return JSON.parse(fenced ? fenced[1]! : text) as unknown;
}

/** Server-suggested delay (google.rpc.RetryInfo, e.g. "37s"), in ms. */
export function serverRetryDelayMs(body: string): number | null {
  const m = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(body);
  return m ? Math.round(Number(m[1]) * 1000) : null;
}

export const RETRY_BASE_MS = 2_000;
export const RETRY_CAP_MS = 120_000;

/** Backoff for the n-th retry (1-based): exponential with full jitter, at least the server's delay. */
export function backoffMs(attempt: number, serverDelay: number | null, random: () => number = Math.random): number {
  const exp = Math.min(RETRY_CAP_MS, RETRY_BASE_MS * 2 ** (attempt - 1));
  const jittered = Math.round(exp / 2 + random() * (exp / 2));
  return Math.min(RETRY_CAP_MS, Math.max(jittered, serverDelay ?? 0));
}

export function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

/** Short, key-free description of an HTTP error body. */
function errorDetail(status: number, body: string): string {
  let msg = '';
  try {
    msg = ((JSON.parse(body) as { error?: { message?: string } }).error?.message ?? '').trim();
  } catch {
    msg = body.trim();
  }
  const hint =
    status === 400 && /api key/i.test(msg)
      ? ' (clave GEMINI_API_KEY no válida)'
      : status === 401 || status === 403
        ? ' (revisa la clave GEMINI_API_KEY y que la API esté habilitada en su proyecto)'
        : status === 404
          ? ' (el modelo no existe o no está disponible para esta clave)'
          : status === 429
            ? ' (límite de uso de la API)'
            : '';
  return `HTTP ${status}${hint}${msg ? `: ${msg.slice(0, 300)}` : ''}`;
}

export interface GeminiClientOptions {
  apiKey: string;
  fetchImpl?: typeof fetch;
  maxRetries?: number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  /** Default timeout of one request. */
  timeoutMs?: number;
  /** Called before each retry (for the run log). */
  onRetry?: (info: { attempt: number; waitMs: number; reason: string }) => void;
}

export class GeminiClient implements GeminiLike {
  private readonly fetchImpl: typeof fetch;
  private readonly maxRetries: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly random: () => number;
  private readonly timeoutMs: number;

  constructor(private readonly options: GeminiClientOptions) {
    if (options.apiKey.trim() === '') throw new GeminiError('Falta GEMINI_API_KEY');
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.maxRetries = options.maxRetries ?? 5;
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.random = options.random ?? Math.random;
    this.timeoutMs = options.timeoutMs ?? 15 * 60_000;
  }

  private async call(url: string, init: { method: 'GET' | 'POST'; body?: string }, timeoutMs: number): Promise<unknown> {
    for (let attempt = 0; ; attempt++) {
      let failure: GeminiError;
      let serverDelay: number | null = null;
      try {
        const res = await this.fetchImpl(url, {
          method: init.method,
          headers: { 'x-goog-api-key': this.options.apiKey, ...(init.body !== undefined ? { 'content-type': 'application/json' } : {}) },
          ...(init.body !== undefined ? { body: init.body } : {}),
          signal: AbortSignal.timeout(timeoutMs),
        });
        const body = await res.text();
        if (res.ok) return JSON.parse(body) as unknown;
        failure = new GeminiError(`Gemini: ${errorDetail(res.status, body)}`, res.status, isRetryableStatus(res.status));
        serverDelay = serverRetryDelayMs(body);
      } catch (err) {
        const e = err as Error;
        const timeout = e.name === 'TimeoutError' || e.name === 'AbortError';
        failure = new GeminiError(timeout ? `Gemini no respondió en ${Math.round(timeoutMs / 1000)} s` : `Gemini: error de red (${e.message})`, null, true);
      }
      if (!failure.retryable || attempt >= this.maxRetries) throw failure;
      const waitMs = backoffMs(attempt + 1, serverDelay, this.random);
      this.options.onRetry?.({ attempt: attempt + 1, waitMs, reason: failure.message });
      await this.sleep(waitMs);
    }
  }

  async generate(req: GeminiRequest, options: { timeoutMs?: number } = {}): Promise<GeminiResult> {
    const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(req.model)}:generateContent`;
    const json = await this.call(url, { method: 'POST', body: JSON.stringify(requestBody(req)) }, options.timeoutMs ?? this.timeoutMs);
    return parseResponse(json, req.model);
  }

  /** Fails fast (404, bad key) before any work is done. */
  async checkModel(model: string): Promise<void> {
    const json = (await this.call(`${GEMINI_API_BASE}/models/${encodeURIComponent(model)}`, { method: 'GET' }, 60_000)) as {
      supportedGenerationMethods?: string[];
    };
    if (Array.isArray(json.supportedGenerationMethods) && !json.supportedGenerationMethods.includes('generateContent')) {
      throw new GeminiError(`El modelo ${model} no admite generateContent`);
    }
  }
}
