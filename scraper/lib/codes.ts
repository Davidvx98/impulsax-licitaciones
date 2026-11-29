/**
 * Labels of official codes used when building the dataset.
 * - CODICE code lists: data/raw/samples/codelists/ (SOURCES.md §4.1, TABLAS-CODIGOS.md).
 * - Provinces: INE province codes = first two digits of the Spanish postal code.
 * - Autonomous communities: NUTS-2021 level 2 codes for Spain.
 * Unknown codes are returned without label (never guessed).
 */

export const STATUS_LABELS: Readonly<Record<string, string>> = {
  PRE: 'Anuncio previo',
  PUB: 'En plazo',
  EV: 'Pendiente de adjudicación',
  ADJ: 'Adjudicada',
  RES: 'Resuelta',
  ANUL: 'Anulada',
};

export const PROCEDURE_LABELS: Readonly<Record<string, string>> = {
  '1': 'Abierto',
  '2': 'Restringido',
  '3': 'Negociado sin publicidad',
  '4': 'Negociado con publicidad',
  '5': 'Diálogo competitivo',
  '6': 'Contrato menor',
  '7': 'Derivado de acuerdo marco',
  '8': 'Concurso de proyectos',
  '9': 'Abierto simplificado',
  '10': 'Asociación para la innovación',
  '11': 'Derivado de asociación para la innovación',
  '12': 'Basado en sistema dinámico de adquisición',
  '13': 'Licitación con negociación',
  // Not in the code list but present in the feed; label verified in the PLACSP HTML (SOURCES.md §4.1).
  '14': 'Abierto simplificado abreviado',
  '100': 'Normas internas',
  '999': 'Otros',
};

export const CONTRACT_TYPE_LABELS: Readonly<Record<string, string>> = {
  '1': 'Suministros',
  '2': 'Servicios',
  '3': 'Obras',
  '7': 'Administrativo especial',
  '8': 'Privado',
  '21': 'Gestión de servicios públicos',
  '22': 'Concesión de servicios',
  '31': 'Concesión de obras públicas',
  '32': 'Concesión de obras',
  '40': 'Colaboración público-privada',
  '50': 'Patrimonial',
};

/** GuaranteeTypeCode-1.04. */
export const GUARANTEE_LABELS: Readonly<Record<string, string>> = { '1': 'Provisional', '2': 'Definitiva', '3': 'Especial' };

/** TenderDeliveryCode-1.04. */
export const SUBMISSION_METHOD_LABELS: Readonly<Record<string, string>> = { '1': 'Electrónica', '2': 'Manual', '3': 'Manual y/o electrónica' };

export const CCAA_BY_NUTS2: Readonly<Record<string, string>> = {
  ES11: 'Galicia',
  ES12: 'Principado de Asturias',
  ES13: 'Cantabria',
  ES21: 'País Vasco',
  ES22: 'Comunidad Foral de Navarra',
  ES23: 'La Rioja',
  ES24: 'Aragón',
  ES30: 'Comunidad de Madrid',
  ES41: 'Castilla y León',
  ES42: 'Castilla-La Mancha',
  ES43: 'Extremadura',
  ES51: 'Cataluña',
  ES52: 'Comunitat Valenciana',
  ES53: 'Illes Balears',
  ES61: 'Andalucía',
  ES62: 'Región de Murcia',
  ES63: 'Ciudad Autónoma de Ceuta',
  ES64: 'Ciudad Autónoma de Melilla',
  ES70: 'Canarias',
};

/** INE province code → [province name, NUTS-2 code of its autonomous community]. */
export const PROVINCES: Readonly<Record<string, readonly [string, string]>> = {
  '01': ['Araba/Álava', 'ES21'],
  '02': ['Albacete', 'ES42'],
  '03': ['Alicante/Alacant', 'ES52'],
  '04': ['Almería', 'ES61'],
  '05': ['Ávila', 'ES41'],
  '06': ['Badajoz', 'ES43'],
  '07': ['Illes Balears', 'ES53'],
  '08': ['Barcelona', 'ES51'],
  '09': ['Burgos', 'ES41'],
  '10': ['Cáceres', 'ES43'],
  '11': ['Cádiz', 'ES61'],
  '12': ['Castellón/Castelló', 'ES52'],
  '13': ['Ciudad Real', 'ES42'],
  '14': ['Córdoba', 'ES61'],
  '15': ['A Coruña', 'ES11'],
  '16': ['Cuenca', 'ES42'],
  '17': ['Girona', 'ES51'],
  '18': ['Granada', 'ES61'],
  '19': ['Guadalajara', 'ES42'],
  '20': ['Gipuzkoa', 'ES21'],
  '21': ['Huelva', 'ES61'],
  '22': ['Huesca', 'ES24'],
  '23': ['Jaén', 'ES61'],
  '24': ['León', 'ES41'],
  '25': ['Lleida', 'ES51'],
  '26': ['La Rioja', 'ES23'],
  '27': ['Lugo', 'ES11'],
  '28': ['Madrid', 'ES30'],
  '29': ['Málaga', 'ES61'],
  '30': ['Murcia', 'ES62'],
  '31': ['Navarra', 'ES22'],
  '32': ['Ourense', 'ES11'],
  '33': ['Asturias', 'ES12'],
  '34': ['Palencia', 'ES41'],
  '35': ['Las Palmas', 'ES70'],
  '36': ['Pontevedra', 'ES11'],
  '37': ['Salamanca', 'ES41'],
  '38': ['Santa Cruz de Tenerife', 'ES70'],
  '39': ['Cantabria', 'ES13'],
  '40': ['Segovia', 'ES41'],
  '41': ['Sevilla', 'ES61'],
  '42': ['Soria', 'ES41'],
  '43': ['Tarragona', 'ES51'],
  '44': ['Teruel', 'ES24'],
  '45': ['Toledo', 'ES42'],
  '46': ['Valencia/València', 'ES52'],
  '47': ['Valladolid', 'ES41'],
  '48': ['Bizkaia', 'ES21'],
  '49': ['Zamora', 'ES41'],
  '50': ['Zaragoza', 'ES24'],
  '51': ['Ceuta', 'ES63'],
  '52': ['Melilla', 'ES64'],
};

export interface Geo {
  province: string | null;
  autonomous_community: string | null;
  /** How it was derived, for traceability. */
  basis: 'postal_code' | 'nuts' | null;
}

/**
 * Province and autonomous community of the CONTRACTING BODY: from its postal code (INE
 * province) when valid, otherwise from the NUTS code of the place of execution.
 */
export function geoOf(postalCode: string | null, nuts: string | null): Geo {
  const pc = (postalCode ?? '').trim();
  if (/^\d{5}$/.test(pc)) {
    const p = PROVINCES[pc.slice(0, 2)];
    if (p) return { province: p[0], autonomous_community: CCAA_BY_NUTS2[p[1]] ?? null, basis: 'postal_code' };
  }
  const n = (nuts ?? '').trim().toUpperCase();
  if (/^ES\d{2}/.test(n)) {
    const ccaa = CCAA_BY_NUTS2[n.slice(0, 4)] ?? null;
    return { province: null, autonomous_community: ccaa, basis: ccaa === null ? null : 'nuts' };
  }
  return { province: null, autonomous_community: null, basis: null };
}

/** Code + label object for the contract (label omitted when the code is unknown). */
export function codeLabel(code: string | null, labels: Readonly<Record<string, string>>): { code?: string; label?: string } {
  if (code === null) return {};
  const label = labels[code];
  return label === undefined ? { code } : { code, label };
}
