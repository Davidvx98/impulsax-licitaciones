/**
 * Namespace-aware XML parsing helpers for PLACSP ATOM/CODICE pages.
 *
 * SOURCES.md §4: a parser must resolve namespaces by URI, not by the prefix text. The
 * document's xmlns declarations are read first and every element name is rewritten to a
 * CANONICAL prefix (cbc, cac, cbc-place-ext, cac-place-ext, at; Atom without prefix), so the
 * rest of the code can use fixed names whatever prefixes the publisher chose.
 *
 * Values are kept as literal strings (`parseTagValue: false`): file numbers such as "0123"
 * or amounts such as "45927.12" must never be reinterpreted.
 */
import { XMLParser } from 'fast-xml-parser';

export const NS = Object.freeze({
  atom: 'http://www.w3.org/2005/Atom',
  cbc: 'urn:dgpe:names:draft:codice:schema:xsd:CommonBasicComponents-2',
  cac: 'urn:dgpe:names:draft:codice:schema:xsd:CommonAggregateComponents-2',
  cbcExt: 'urn:dgpe:names:draft:codice-place-ext:schema:xsd:CommonBasicComponents-2',
  cacExt: 'urn:dgpe:names:draft:codice-place-ext:schema:xsd:CommonAggregateComponents-2',
  tombstones: 'http://purl.org/atompub/tombstones/1.0',
});

/** Canonical prefix for each known namespace URI ('' = no prefix). */
const CANONICAL_PREFIX: ReadonlyMap<string, string> = new Map([
  [NS.atom, ''],
  [NS.cbc, 'cbc'],
  [NS.cac, 'cac'],
  [NS.cbcExt, 'cbc-place-ext'],
  [NS.cacExt, 'cac-place-ext'],
  [NS.tombstones, 'at'],
]);

export class XmlNamespaceError extends Error {
  override name = 'XmlNamespaceError';
}

const DECL_RE = /\sxmlns(?::([A-Za-z_][\w.-]*))?\s*=\s*(["'])(.*?)\2/g;

/**
 * Reads every xmlns declaration of the document and returns prefix → URI ('' = default).
 * The rewrite below is global, so a prefix bound to two different URIs (or a default
 * namespace other than Atom) is rejected instead of being misread.
 */
export function readNamespaceDeclarations(xml: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const m of xml.matchAll(DECL_RE)) {
    const prefix = m[1] ?? '';
    const uri = m[3] ?? '';
    const prev = map.get(prefix);
    if (prev !== undefined && prev !== uri) {
      throw new XmlNamespaceError(`El prefijo "${prefix || '(por defecto)'}" se declara con dos URI distintas: ${prev} y ${uri}`);
    }
    map.set(prefix, uri);
  }
  const def = map.get('');
  if (def !== undefined && def !== NS.atom) {
    throw new XmlNamespaceError(`Espacio de nombres por defecto inesperado: ${def}`);
  }
  return map;
}

/** Builds the tag-name rewrite (prefix:local → canonical:local) for the declarations found. */
export function canonicalTagNamer(declarations: ReadonlyMap<string, string>): (tag: string) => string {
  const rename = new Map<string, string>();
  for (const [prefix, uri] of declarations) {
    if (prefix === '') continue;
    const canonical = CANONICAL_PREFIX.get(uri);
    if (canonical === undefined) continue; // unknown namespace: keep the original prefix
    rename.set(prefix, canonical);
  }
  return (tag: string): string => {
    const colon = tag.indexOf(':');
    if (colon < 0) return tag;
    const prefix = tag.slice(0, colon);
    const canonical = rename.get(prefix);
    if (canonical === undefined) return tag;
    const local = tag.slice(colon + 1);
    return canonical === '' ? local : `${canonical}:${local}`;
  };
}

/** Parses an XML document with canonical element names. Attributes are under `@_name`. */
export function parseXmlCanonical(xml: string): Record<string, unknown> {
  const declarations = readNamespaceDeclarations(xml);
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    textNodeName: '#text',
    parseTagValue: false,
    parseAttributeValue: false,
    trimValues: true,
    processEntities: true,
    htmlEntities: false,
    ignoreDeclaration: true,
    ignorePiTags: true,
    transformTagName: canonicalTagNamer(declarations),
  });
  return parser.parse(xml) as Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Accessors over the parsed tree (tolerant: CODICE elements are almost all optional)
// ─────────────────────────────────────────────────────────────────────────────

export type XNode = Record<string, unknown>;

function isNode(v: unknown): v is XNode {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/** Always an array (repeatable elements may come as a single value). */
export function arr(v: unknown): unknown[] {
  if (v === undefined || v === null) return [];
  return Array.isArray(v) ? v : [v];
}

/** Child elements with that name, as nodes (text-only children become `{ '#text': value }`). */
export function children(node: unknown, name: string): XNode[] {
  if (!isNode(node)) return [];
  return arr(node[name]).map((c) => (isNode(c) ? c : { '#text': c }));
}

/** First child element with that name, or undefined. */
export function child(node: unknown, name: string): XNode | undefined {
  return children(node, name)[0];
}

/** Follows a path of element names, taking the first match at each step. */
export function at(node: unknown, ...path: string[]): XNode | undefined {
  let cur: unknown = node;
  for (const name of path) {
    cur = child(cur, name);
    if (cur === undefined) return undefined;
  }
  return cur as XNode;
}

/** Text content of a node (null when absent or empty). */
export function textOf(node: unknown): string | null {
  if (node === undefined || node === null) return null;
  if (typeof node === 'string') return node.trim() === '' ? null : node.trim();
  if (typeof node === 'number' || typeof node === 'boolean') return String(node);
  if (isNode(node)) {
    const t = node['#text'];
    if (t === undefined || t === null) return null;
    const s = String(t).trim();
    return s === '' ? null : s;
  }
  return null;
}

/** Text at a path (first match at each step). */
export function textAt(node: unknown, ...path: string[]): string | null {
  return textOf(at(node, ...path));
}

/** Texts of every child with that name (empty ones skipped). */
export function texts(node: unknown, name: string): string[] {
  return children(node, name)
    .map((c) => textOf(c))
    .filter((s): s is string => s !== null);
}

/** Attribute value (null when absent or empty). */
export function attr(node: unknown, name: string): string | null {
  if (!isNode(node)) return null;
  const v = node[`@_${name}`];
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s === '' ? null : s;
}
