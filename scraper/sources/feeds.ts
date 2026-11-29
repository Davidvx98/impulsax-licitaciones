/**
 * PLACSP syndication feeds used by the extractor (verified in SOURCES.md §3.1 and §3.3).
 * 1383 and 1403 are not tenders (SOURCES.md §12.6) and are deliberately not listed.
 */
import type { Platform } from '../../src/lib/schema.ts';
import type { FeedId } from '../types.ts';

export interface FeedDefinition {
  id: FeedId;
  /** File base name of the live page and of the archived pages / monthly ZIPs. */
  base: string;
  /** Live page (entry point of the rel="next" chain). */
  headUrl: string;
  /** Monthly ZIP URL template: replace {YYYYMM}. */
  zipUrlTemplate: string;
  platform: Platform;
  /** Spanish label for audit outputs. */
  label: string;
}

const PLACSP = 'https://contrataciondelestado.es/sindicacion';
const ZIP_HOST = 'https://contrataciondelsectorpublico.gob.es/sindicacion';

export const FEEDS: Readonly<Record<FeedId, FeedDefinition>> = Object.freeze({
  '643': {
    id: '643',
    base: 'licitacionesPerfilesContratanteCompleto3',
    headUrl: `${PLACSP}/sindicacion_643/licitacionesPerfilesContratanteCompleto3.atom`,
    zipUrlTemplate: `${ZIP_HOST}/sindicacion_643/licitacionesPerfilesContratanteCompleto3_{YYYYMM}.zip`,
    platform: 'PLACSP',
    label: 'PLACSP · licitaciones de perfiles del contratante (sindicación 643)',
  },
  '1044': {
    id: '1044',
    base: 'PlataformasAgregadasSinMenores',
    headUrl: `${PLACSP}/sindicacion_1044/PlataformasAgregadasSinMenores.atom`,
    zipUrlTemplate: `${ZIP_HOST}/sindicacion_1044/PlataformasAgregadasSinMenores_{YYYYMM}.zip`,
    platform: 'PLACSP_AGREGADA',
    label: 'PLACSP · plataformas autonómicas agregadas, sin menores (sindicación 1044)',
  },
  '1143': {
    id: '1143',
    base: 'contratosMenoresPerfilesContratantes',
    headUrl: `${PLACSP}/sindicacion_1143/contratosMenoresPerfilesContratantes.atom`,
    zipUrlTemplate: `${ZIP_HOST}/sindicacion_1143/contratosMenoresPerfilesContratantes_{YYYYMM}.zip`,
    platform: 'PLACSP_MENORES',
    label: 'PLACSP · contratos menores (sindicación 1143)',
  },
});

export const FEED_IDS: readonly FeedId[] = ['643', '1044', '1143'];

export function isFeedId(value: string): value is FeedId {
  return (FEED_IDS as readonly string[]).includes(value);
}

export function zipUrlFor(feed: FeedDefinition, yyyymm: string): string {
  if (!/^\d{6}$/.test(yyyymm)) throw new Error(`Mes no válido para el ZIP: ${yyyymm}`);
  return feed.zipUrlTemplate.replace('{YYYYMM}', yyyymm);
}

/** Last path segment of a page URL (the file name used inside the monthly ZIPs). */
export function pageFileName(url: string): string {
  const pathname = new URL(url).pathname;
  const name = pathname.slice(pathname.lastIndexOf('/') + 1);
  if (!name.endsWith('.atom')) throw new Error(`No es una página ATOM: ${url}`);
  return decodeURIComponent(name);
}
