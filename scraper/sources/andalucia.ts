import { madridLocalToInstant, toZonedDateTime } from '../lib/dates.ts';

export const ANDALUCIA_PORTAL = 'https://www.juntadeandalucia.es/haciendayadministracionpublica/apl/pdc-front-publico';
const SEARCH_URL = `${ANDALUCIA_PORTAL}/elastic/sirec_pdc_expedientes/_search?pretty`;
const PAGE_SIZE = 100;

export interface AndaluciaRecord {
  idExpediente: number;
  numeroExpediente: string;
  titulo: string;
  codigoProcedimiento: string;
  perfilContratante?: { descripcion?: string };
  importeLicitacion?: number;
  fechaLimitePresentacion?: string;
  estado?: { nombre?: string };
  codigosCpv?: string[];
  anuncios: { codigoTipoAnuncio?: string; fechaPublicacion?: string; correccion?: boolean; anulacion?: boolean }[];
}

export function andaluciaPublication(row: AndaluciaRecord): string | null {
  return row.anuncios
    .filter((notice) => notice.codigoTipoAnuncio === 'CONTNOT' && !notice.correccion && !notice.anulacion)
    .map((notice) => notice.fechaPublicacion?.slice(0, 10) ?? '')
    .filter((date) => /^\d{4}-\d\d-\d\d$/.test(date)).sort()[0] ?? null;
}

/** Read-only search used by the public portal for notices. Limit to minor contracts inviting offers. */
export async function readAndalucia(date: string, read: typeof fetch = fetch): Promise<AndaluciaRecord[]> {
  const from = toZonedDateTime(madridLocalToInstant(date));
  const rows = new Map<number, AndaluciaRecord>();
  for (let offset = 0; offset < 1_000; offset += PAGE_SIZE) {
    const response = await read(SEARCH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        from: offset, size: PAGE_SIZE, sort: [{ fechaPublicacion: { order: 'desc' } }, { idExpediente: { order: 'asc' } }],
        _source: ['idExpediente', 'numeroExpediente', 'titulo', 'codigoProcedimiento', 'perfilContratante.descripcion',
          'importeLicitacion', 'fechaLimitePresentacion', 'estado.nombre', 'codigosCpv', 'anuncios'],
        query: { bool: { must: [
          { match: { 'estado.codigo': 'PUB' } },
          { match: { codigoProcedimiento: '9' } },
          { range: { fechaLimitePresentacion: { gte: from } } },
        ] } },
      }),
    });
    if (!response.ok) throw new Error(`El buscador público de Andalucía respondió HTTP ${response.status}`);
    const obj = await response.json() as { timed_out?: boolean; hits?: { total?: { value?: number; relation?: string }; hits?: { _source?: AndaluciaRecord }[] } };
    const hits = obj.hits?.hits;
    const total = obj.hits?.total?.value;
    if (obj.timed_out || obj.hits?.total?.relation !== 'eq' || !Array.isArray(hits)
      || typeof total !== 'number' || hits.length !== Math.max(0, Math.min(PAGE_SIZE, total - offset))) {
      throw new Error('Búsqueda incompleta en el portal público de Andalucía');
    }
    for (const { _source: row } of hits) {
      if (!row || !Number.isSafeInteger(row.idExpediente) || typeof row.titulo !== 'string'
        || row.codigoProcedimiento !== '9' || !row.fechaLimitePresentacion || row.fechaLimitePresentacion.slice(0, 10) < date
        || !Array.isArray(row.anuncios)
        || rows.has(row.idExpediente)) throw new Error('El portal de Andalucía devolvió una fila fuera del filtro de búsqueda');
      rows.set(row.idExpediente, row);
    }
    if (offset + hits.length >= total) return [...rows.values()].filter((row) => andaluciaPublication(row) === date);
  }
  throw new Error('El portal de Andalucía supera 1.000 resultados para un solo día');
}
