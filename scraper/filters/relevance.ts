/**
 * Broad relevance filter (SPEC §6): official CPV list + multilingual keywords
 * (data/reference/cpv.json and keywords.json, built and supervised in Phase 1).
 *
 * It is deliberately wide to minimise false negatives. It never decides on its own that a
 * tender fits: it produces SIGNALS that the semantic review (Phase 4, AI) confirms or rejects.
 * Negative keywords never discard by themselves; they are recorded so the reason is visible.
 *
 * Matching rules (docs/research/keywords.md §4): text normalised with NFD, diacritics
 * removed, lower case, anything outside [a-z0-9] → space, padded with spaces. `phrase` and
 * `word` terms match as space-delimited substrings; `regex` terms run on the normalised text.
 */
import { readFileSync } from 'node:fs';
import { PATHS } from '../config.ts';
import type { ScrapedRecord } from '../types.ts';

export type CpvTier = 'core' | 'related' | 'exclude_hint';

export interface CpvReferenceEntry {
  code: string;
  label_es: string;
  tier: CpvTier;
  categories: string[];
}

export interface KeywordEntry {
  term: string;
  lang: string;
  match: 'phrase' | 'word' | 'regex';
  categories: string[];
  subcategories: string[];
  weight: number;
}

export interface NegativeKeywordEntry {
  term: string;
  lang: string;
  match: 'phrase' | 'word' | 'regex';
  reason: string;
  weight: number;
}

interface CompiledTerm<T> {
  entry: T;
  test: (normalizedPadded: string) => boolean;
}

export interface RelevanceReference {
  cpv: ReadonlyMap<string, CpvReferenceEntry>;
  positive: CompiledTerm<KeywordEntry>[];
  negative: CompiledTerm<NegativeKeywordEntry>[];
  /** Provenance of the reference files (path + version) for the audit. */
  sources: { cpv: string; keywords: string };
}

/** Normalises a text for keyword matching; the result is padded with one space on each side. */
export function normalizeText(text: string): string {
  const core = text
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return ` ${core} `;
}

function compile<T extends { term: string; match: string }>(entry: T): CompiledTerm<T> {
  if (entry.match === 'regex') {
    const re = new RegExp(entry.term);
    return { entry, test: (s) => re.test(s) };
  }
  if (entry.match === 'phrase' || entry.match === 'word') {
    const needle = normalizeText(entry.term);
    if (needle.trim() === '') throw new Error(`Término vacío tras normalizar: "${entry.term}"`);
    return { entry, test: (s) => s.includes(needle) };
  }
  throw new Error(`Tipo de coincidencia desconocido "${entry.match}" en "${entry.term}"`);
}

function asArray(value: unknown, what: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${what}: se esperaba una lista`);
  return value;
}

/** Loads and compiles the reference files (throws on malformed content: never ignored). */
export function loadRelevanceReference(cpvPath: string = PATHS.cpvJson, keywordsPath: string = PATHS.keywordsJson): RelevanceReference {
  const cpvJson = JSON.parse(readFileSync(cpvPath, 'utf8')) as { version?: unknown; codes?: unknown };
  const kwJson = JSON.parse(readFileSync(keywordsPath, 'utf8')) as { version?: unknown; positive?: unknown; negative?: unknown };
  const cpv = new Map<string, CpvReferenceEntry>();
  for (const raw of asArray(cpvJson.codes, 'cpv.json codes')) {
    const e = raw as CpvReferenceEntry;
    if (!/^\d{8}$/.test(e.code) || !['core', 'related', 'exclude_hint'].includes(e.tier)) {
      throw new Error(`cpv.json: entrada no válida ${JSON.stringify(raw)}`);
    }
    cpv.set(e.code, { code: e.code, label_es: e.label_es, tier: e.tier, categories: [...(e.categories ?? [])] });
  }
  const positive = asArray(kwJson.positive, 'keywords.json positive').map((e) => compile(e as KeywordEntry));
  const negative = asArray(kwJson.negative, 'keywords.json negative').map((e) => compile(e as NegativeKeywordEntry));
  return {
    cpv,
    positive,
    negative,
    sources: {
      cpv: `data/reference/cpv.json (version ${String(cpvJson.version)}, ${cpv.size} códigos)`,
      keywords: `data/reference/keywords.json (version ${String(kwJson.version)}, ${positive.length} positivos, ${negative.length} negativos)`,
    },
  };
}

export interface CpvHit {
  code: string;
  tier: CpvTier;
  label: string;
  /** 'project' or 'lot:<id>'. */
  where: string;
}

export interface KeywordHit {
  term: string;
  lang: string;
  weight: number;
  /** Field where it matched: 'title', 'project', 'lot:<id>'. */
  field: string;
  categories: string[];
  subcategories: string[];
}

export interface NegativeHit {
  term: string;
  lang: string;
  reason: string;
  weight: number;
  field: string;
}

/**
 * strong: CPV core or keyword of weight 3 · medium: CPV related or keyword of weight 2 ·
 * weak: only keywords of weight 1 · exclude_hint_only: no positive signal, only hardware /
 * telecom CPV · none: nothing.
 */
export type SignalStrength = 'strong' | 'medium' | 'weak' | 'exclude_hint_only' | 'none';

export interface RelevanceInfo {
  strength: SignalStrength;
  cpv_hits: CpvHit[];
  keyword_hits: KeywordHit[];
  negative_hits: NegativeHit[];
  /** Highest positive keyword weight per category (S2: take the max, do not add languages up). */
  category_scores: Record<string, number>;
  /** Rule-based hints for the semantic classification (NOT a final classification). */
  categories_hint: string[];
  subcategories_hint: string[];
}

/** Texts used for matching. The organ name and the summary are excluded (false positives). */
export function relevanceTexts(record: ScrapedRecord): { field: string; text: string }[] {
  const out: { field: string; text: string }[] = [];
  const seen = new Set<string>();
  const add = (field: string, text: string | null): void => {
    if (text === null) return;
    const norm = normalizeText(text);
    if (norm.trim() === '' || seen.has(norm)) return;
    seen.add(norm);
    out.push({ field, text: norm });
  };
  add('title', record.title);
  add('project', record.project.name);
  for (const lot of record.lots) add(`lot:${lot.id}`, lot.name);
  return out;
}

export function assessRelevance(record: ScrapedRecord, ref: RelevanceReference): RelevanceInfo {
  const cpvHits: CpvHit[] = [];
  const addCpv = (codes: string[], where: string): void => {
    for (const code of codes) {
      const e = ref.cpv.get(code.slice(0, 8));
      if (e) cpvHits.push({ code, tier: e.tier, label: e.label_es, where });
    }
  };
  addCpv(record.project.cpv, 'project');
  for (const lot of record.lots) addCpv(lot.cpv, `lot:${lot.id}`);

  const keywordHits: KeywordHit[] = [];
  const negativeHits: NegativeHit[] = [];
  for (const { field, text } of relevanceTexts(record)) {
    for (const t of ref.positive) {
      if (t.test(text)) {
        const e = t.entry;
        keywordHits.push({ term: e.term, lang: e.lang, weight: e.weight, field, categories: [...e.categories], subcategories: [...e.subcategories] });
      }
    }
    for (const t of ref.negative) {
      if (t.test(text)) {
        const e = t.entry;
        negativeHits.push({ term: e.term, lang: e.lang, reason: e.reason, weight: e.weight, field });
      }
    }
  }

  const categoryScores: Record<string, number> = {};
  const subcategories = new Set<string>();
  for (const h of keywordHits) {
    for (const c of h.categories) categoryScores[c] = Math.max(categoryScores[c] ?? 0, h.weight);
    for (const s of h.subcategories) subcategories.add(s);
  }
  const categories = new Set(Object.keys(categoryScores));
  for (const h of cpvHits) {
    if (h.tier === 'exclude_hint') continue;
    for (const c of ref.cpv.get(h.code.slice(0, 8))?.categories ?? []) categories.add(c);
  }

  const maxKw = keywordHits.reduce((m, h) => Math.max(m, h.weight), 0);
  const hasCore = cpvHits.some((h) => h.tier === 'core');
  const hasRelated = cpvHits.some((h) => h.tier === 'related');
  const hasExclude = cpvHits.some((h) => h.tier === 'exclude_hint');
  let strength: SignalStrength;
  if (hasCore || maxKw >= 3) strength = 'strong';
  else if (hasRelated || maxKw === 2) strength = 'medium';
  else if (maxKw === 1) strength = 'weak';
  else if (hasExclude) strength = 'exclude_hint_only';
  else strength = 'none';

  return {
    strength,
    cpv_hits: cpvHits,
    keyword_hits: keywordHits,
    negative_hits: negativeHits,
    category_scores: categoryScores,
    categories_hint: [...categories].sort(),
    subcategories_hint: [...subcategories].sort(),
  };
}

export function hasPositiveSignal(info: RelevanceInfo): boolean {
  return info.strength === 'strong' || info.strength === 'medium' || info.strength === 'weak';
}
