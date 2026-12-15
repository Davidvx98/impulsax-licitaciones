/**
 * Generator of tests/fixtures/sample-dataset.json — a FICTITIOUS dataset for developing and
 * testing the web. NEVER use it as real data: every text says "FICTICIO — solo pruebas",
 * every URL uses the reserved example.org domain and every hash is the sha256 of a
 * fictitious string. Deterministic (no clock, no randomness).
 *
 * Regenerate:  pnpm exec tsx tests/fixtures/make-sample-dataset.ts
 * Use in a build (PowerShell):  $env:IMPULSAX_DATA='tests/fixtures/sample-dataset.json'; pnpm run build
 *
 * tests/web/fixture.test.ts checks that the JSON validates against the contract and that it
 * is identical to what this generator produces.
 */
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_DIFFICULTY_DISCLAIMER,
  DIFFICULTY_FACTOR_KEYS,
  DIFFICULTY_WEIGHTS,
  SCHEMA_VERSION,
  aiGenerated,
  computeDimensionDifficulty,
  computeGlobalDifficulty,
  computePointsCheck,
  computed,
  contradictory,
  createTenderSkeleton,
  notSpecified,
  pendingReview,
  verified,
  type AbnormalLow,
  type Basic,
  type Criteria,
  type Criterion,
  type Dataset,
  type Difficulty,
  type DifficultyFactorKey,
  type PriceFormula,
  type Provenance,
  type Tender,
  type TenderDocument,
} from '../../src/lib/schema.ts';
import { EXCLUSION_REASON_LABELS } from '../../src/lib/taxonomy.ts';

export const FAKE = 'FICTICIO — solo pruebas';
export const SAMPLE_DATASET_PATH = path.join('tests', 'fixtures', 'sample-dataset.json');

const BASE = 'https://example.org/ficticio';
const ANALYSIS_DATE = '2026-11-24';

/** Marks a free text as fictitious. */
const f = (text: string): string => `${text} (${FAKE})`;
const sha = (text: string): string => createHash('sha256').update(text).digest('hex');

function downloadedDoc(tid: string, id: string, type: TenderDocument['type'], title: string, pages: number): TenderDocument {
  return {
    id,
    type,
    title: f(title),
    url_official: `${BASE}/${tid}/${id}.pdf`,
    local_path: `data/documents/ficticio-${tid}/${id}.pdf`,
    sha256: sha(`${FAKE}: ${tid}/${id}`),
    pages,
    has_text: true,
    ocr: false,
    status: 'downloaded',
    analyzed: true,
  };
}

function basic(tid: string, overrides: Partial<Basic> & Pick<Basic, 'title_full' | 'title_short'>): Basic {
  return {
    id: `ficticio-${tid}`,
    expediente: `FICT-2026/${tid.toUpperCase()}`,
    contracting_body: { name: f('Órgano de contratación de ejemplo') },
    location: {},
    publication_date_initial: ANALYSIS_DATE,
    status: { code: 'PUB', label: 'En plazo' },
    procedure: { code: '1', label: 'Abierto' },
    contract_type: { code: '2', label: 'Servicios' },
    cpv: [{ code: '72212000' }],
    categories: [],
    subcategories: [],
    official_url: `${BASE}/expediente/${tid}`,
    platform: 'PLACSP',
    source_feed: `${BASE}/sindicacion_643.atom`,
    lots: [],
    ...overrides,
  };
}

function difficulty(
  scores: Partial<Record<DifficultyFactorKey, number>>,
  refs: Provenance[],
): Difficulty {
  const factors = DIFFICULTY_FACTOR_KEYS.map((key) => {
    const score = scores[key] ?? null;
    return {
      key,
      weight: DIFFICULTY_WEIGHTS[key],
      score,
      justification:
        score === null
          ? f('Sin información suficiente en los documentos para puntuar este factor')
          : f(`Justificación de ejemplo del factor con puntuación ${score}`),
      references: score === null ? [] : refs,
    };
  });
  const global = computeGlobalDifficulty(factors);
  const technical = computeDimensionDifficulty(factors, 'technical');
  const administrative = computeDimensionDifficulty(factors, 'administrative');
  return {
    status: global.status,
    technical: { score: technical.score, label: technical.label },
    administrative: { score: administrative.score, label: administrative.label },
    global: { score: global.score, label: global.label },
    factors,
    origin: 'ai_generated',
    disclaimer: DEFAULT_DIFFICULTY_DISCLAIMER,
  };
}

function criteria(
  declaredTotal: number | null,
  items: Criterion[],
  src: Provenance[],
  formula?: PriceFormula,
  abnormal?: AbnormalLow,
): Criteria {
  return {
    declared_total: declaredTotal === null ? notSpecified(src) : verified(declaredTotal, src),
    items,
    points_check: computePointsCheck(items, declaredTotal),
    price_formula: formula !== undefined ? verified(formula, src) : notSpecified(src),
    abnormal_low: abnormal !== undefined ? verified(abnormal, src) : notSpecified(src),
  };
}

function crit(
  name: string,
  max_points: number | null,
  kind: Criterion['kind'],
  how: string,
  sources: Provenance[],
  subcriteria: Criterion[] = [],
  min_threshold?: Criterion['min_threshold'],
): Criterion {
  const c: Criterion = { name: f(name), max_points, kind, how_calculated: f(how), subcriteria, sources };
  if (min_threshold !== undefined) c.min_threshold = min_threshold;
  return c;
}

// ─────────────────────────────────────────────────────────────────────────────
// T1 · complete record, final difficulty (low), fully verified
// ─────────────────────────────────────────────────────────────────────────────
function t1(): Tender {
  const tid = 't1';
  const t = createTenderSkeleton(
    basic(tid, {
      title_full: f('Servicio de desarrollo y mantenimiento del portal web municipal accesible'),
      title_short: f('Portal web municipal accesible'),
      contracting_body: { name: f('Ayuntamiento de Villaejemplo'), nif: 'P0000000X', profile_url: `${BASE}/perfil/villaejemplo` },
      administration_type: 'Administración local',
      autonomous_community: 'Comunidad de Madrid',
      province: 'Madrid',
      location: { city: 'Villaejemplo (FICTICIO)', postal_code: '28000' },
      publication_datetime_initial: '2026-11-24T09:15:00+01:00',
      cpv: [{ code: '72413000' }, { code: '72212000' }],
      categories: ['desarrollo_web', 'mantenimiento'],
      subcategories: ['wordpress', 'cms', 'accesibilidad'],
    }),
  );
  t.documents = [
    downloadedDoc(tid, 'pcap', 'PCAP', 'Pliego de cláusulas administrativas particulares', 42),
    downloadedDoc(tid, 'ppt', 'PPT', 'Pliego de prescripciones técnicas', 18),
    {
      id: 'anuncio',
      type: 'ANUNCIO',
      title: f('Anuncio de licitación'),
      url_official: `${BASE}/${tid}/anuncio.html`,
      status: 'unavailable',
      analyzed: false,
      note: f('El documento no se pudo descargar'),
    },
  ];
  const pcap = (page: number, section: string): Provenance => ({ doc_id: 'pcap', doc_type: 'PCAP', page, section });
  const ppt = (page: number, section: string): Provenance => ({ doc_id: 'ppt', doc_type: 'PPT', page, section });
  const xml: Provenance = { doc_type: 'XML_PLACSP', url: `${BASE}/sindicacion_643.atom` };

  t.what = {
    summary: aiGenerated(
      f('Rediseño, desarrollo y mantenimiento durante 12 meses del portal web municipal sobre un CMS de código abierto, con cumplimiento de accesibilidad WCAG 2.1 AA, migración de contenidos y formación al personal'),
      [ppt(3, '2. Objeto')],
      'verified',
    ),
    main_tasks: verified([f('Rediseño del portal'), f('Migración de contenidos'), f('Mantenimiento correctivo y evolutivo')], [ppt(4, '3. Alcance')]),
    functionalities: verified([f('Buscador interno'), f('Agenda de eventos'), f('Sede de trámites enlazada')], [ppt(6, '4. Funcionalidades')]),
    mandatory_technologies: verified([f('CMS de código abierto (WordPress)'), f('PHP 8')], [ppt(7, '5. Tecnología')]),
    deliverables: verified([f('Portal en producción'), f('Manual de usuario'), f('Informe de accesibilidad')], [ppt(9, '7. Entregables')]),
    integrations: notSpecified([ppt(7, '5. Tecnología')]),
    maintenance: verified([f('12 meses de mantenimiento correctivo y evolutivo')], [ppt(10, '8. Mantenimiento')]),
    training: verified([f('Dos sesiones de formación para editores')], [ppt(11, '9. Formación')]),
    accessibility: verified([f('WCAG 2.1 nivel AA'), f('Declaración de accesibilidad')], [ppt(8, '6. Accesibilidad')]),
    security: pendingReview([f('Copias de seguridad diarias')], [ppt(12, '10. Seguridad')], f('Pendiente de contrastar con el anexo de seguridad')),
    staffing: verified([f('Jefe de proyecto'), f('Desarrollador web'), f('Especialista en accesibilidad')], [ppt(13, '11. Equipo')]),
  };
  t.money = {
    budget_without_tax: verified(45000, [pcap(2, 'Cuadro resumen, apartado C'), xml]),
    vat_amount: verified(9450, [pcap(2, 'Cuadro resumen, apartado C')]),
    vat_rate: verified(21, [pcap(2, 'Cuadro resumen, apartado C')]),
    budget_with_tax: verified(54450, [pcap(2, 'Cuadro resumen, apartado C'), xml]),
    estimated_value: verified(54000, [pcap(2, 'Cuadro resumen, apartado D')], f('Incluye una posible modificación del 20 %')),
    duration: verified({ text: f('Doce meses desde la formalización'), months: 12 }, [pcap(3, 'Cuadro resumen, apartado F')]),
    execution_period: verified({ text: f('Doce meses desde la formalización del contrato') }, [pcap(3, 'Cuadro resumen, apartado F')]),
    extensions: verified({ text: f('No se prevén prórrogas'), allowed: false }, [pcap(3, 'Cuadro resumen, apartado G')]),
    payment_method: verified(f('Pago mensual previa presentación de factura electrónica'), [pcap(14, 'Cláusula 19')]),
    partial_payments: verified({ text: f('Pagos mensuales a mes vencido'), allowed: true }, [pcap(14, 'Cláusula 19')]),
    billing_milestones: verified([f('Puesta en producción: 40 %'), f('Mantenimiento: 60 % en mensualidades')], [pcap(14, 'Cláusula 19')]),
    guarantees: verified({ text: f('Garantía definitiva del 5 % del importe de adjudicación'), definitive: f('5 % del precio final ofertado, IVA excluido') }, [pcap(9, 'Cláusula 12')]),
  };
  t.criteria = criteria(
    100,
    [
      crit('Oferta económica', 60, 'price', 'Fórmula proporcional inversa descrita en el apartado de fórmula económica', [pcap(20, 'Anexo II, criterio 1')]),
      crit(
        'Propuesta técnica',
        30,
        'judgment',
        'Valoración de la memoria técnica por la mesa de contratación',
        [pcap(21, 'Anexo II, criterio 2')],
        [
          crit('Metodología y plan de trabajo', 15, 'judgment', 'Claridad, coherencia y realismo del plan', [pcap(21, 'Anexo II, 2.a')]),
          crit('Plan de accesibilidad', 15, 'judgment', 'Grado de detalle del plan de accesibilidad', [pcap(21, 'Anexo II, 2.b')]),
        ],
        { points: 15, text: f('Las ofertas que no alcancen 15 puntos en la propuesta técnica quedarán excluidas') },
      ),
      crit('Horas adicionales de mantenimiento', 10, 'improvements', '1 punto por cada 10 horas adicionales, hasta 10 puntos', [pcap(22, 'Anexo II, criterio 3')]),
    ],
    [pcap(20, 'Anexo II')],
    {
      formula_original: 'P = 60 × (Of_min / Of_i)',
      formula_normalized: 'P = 60 * (Of_min / Of_i)',
      variables: [
        { symbol: 'P', meaning: f('Puntuación obtenida por la oferta') },
        { symbol: 'Of_min', meaning: f('Importe de la oferta más baja admitida') },
        { symbol: 'Of_i', meaning: f('Importe de la oferta que se valora') },
      ],
      rounding: f('Se redondea a dos decimales'),
    },
    {
      pliego_text: f('Se considerarán ofertas anormalmente bajas las que se encuentren en los supuestos del artículo 85 del RGLCAP'),
      legal_reference: 'art. 85 RGLCAP',
      normative_explanation: {
        text: f('Texto de ejemplo generado por IA que resumiría la norma citada; no es una interpretación real'),
        origin: 'ai_generated',
      },
      procedure: f('Se dará audiencia al licitador para que justifique su oferta antes de excluirla'),
    },
  );
  t.deadline = {
    deadline_iso: verified('2026-12-15T14:00:00+01:00', [pcap(4, 'Cuadro resumen, apartado K')]),
    date: verified('2026-12-15', [pcap(4, 'Cuadro resumen, apartado K')]),
    time: verified('14:00', [pcap(4, 'Cuadro resumen, apartado K')]),
    timezone: verified('Europe/Madrid', [pcap(4, 'Cuadro resumen, apartado K')]),
    submission_platform: verified(f('Plataforma de Contratación del Sector Público'), [pcap(5, 'Cláusula 8')]),
    submission_url: verified(`${BASE}/presentacion/${tid}`, [pcap(5, 'Cláusula 8')]),
    submission_procedure: verified(f('Presentación electrónica en tres sobres'), [pcap(5, 'Cláusula 8')]),
    required_documentation: verified([f('Sobre 1: DEUC'), f('Sobre 2: memoria técnica'), f('Sobre 3: oferta económica')], [pcap(6, 'Cláusula 9')]),
    rectifications: [],
  };
  t.solvency = {
    economic: verified(f('Volumen anual de negocios de al menos 45.000 € en uno de los tres últimos años'), [pcap(7, 'Cláusula 10.1')]),
    technical: verified([f('Al menos dos trabajos similares en los últimos tres años')], [pcap(7, 'Cláusula 10.2')]),
    prior_experience: verified(f('Dos portales web públicos desarrollados en los últimos tres años'), [pcap(7, 'Cláusula 10.2')]),
    certifications: notSpecified([pcap(7, 'Cláusula 10')]),
    min_staff: verified([f('Un jefe de proyecto'), f('Un desarrollador')], [ppt(13, '11. Equipo')]),
    qualifications: notSpecified([pcap(7, 'Cláusula 10')]),
    registries: notSpecified([pcap(7, 'Cláusula 10')]),
    security_ens: notSpecified([ppt(12, '10. Seguridad')]),
    guarantees: verified(f('Garantía definitiva del 5 %'), [pcap(9, 'Cláusula 12')]),
    exclusion_risks: [],
    solo_bidder: {
      level: 'viable',
      origin: 'ai_generated',
      summary: f('El equipo son dos perfiles que puede cubrir una sola persona y la solvencia económica es baja'),
      obstacles: [],
    },
  };
  t.difficulty = difficulty(
    { technical_complexity: 3, solvency_admin: 2, integrations: 3, workload: 4, timeline: 3, bid_preparation: 3 },
    [ppt(4, '3. Alcance'), pcap(7, 'Cláusula 10')],
  );
  t.verification = {
    level: 'fully_verified',
    checks: [
      { name: f('Importes contrastados con el PCAP'), passed: true, detail: f('Coinciden XML y PCAP') },
      { name: f('Suma del baremo'), passed: true, detail: f('100 de 100 puntos') },
      { name: f('Plazo de presentación'), passed: true, detail: f('Sin rectificaciones') },
    ],
    audited_at: '2026-11-29T11:30:00+01:00',
    auditor: f('Auditoría de ejemplo'),
  };
  return t;
}

// ─────────────────────────────────────────────────────────────────────────────
// T2 · provisional difficulty, lots, minimum threshold, exclusion risk
// ─────────────────────────────────────────────────────────────────────────────
function t2(): Tender {
  const tid = 't2';
  const t = createTenderSkeleton(
    basic(tid, {
      title_full: f('Plataforma de gestión de expedientes con API REST e integración con la sede electrónica'),
      title_short: f('Gestión de expedientes con API REST'),
      contracting_body: { name: f('Consejería de Ejemplo y Transformación Digital') },
      administration_type: 'Comunidad autónoma',
      autonomous_community: 'Andalucía',
      province: 'Sevilla',
      cpv: [{ code: '72212000' }],
      categories: ['software', 'saas_integraciones'],
      subcategories: ['api', 'aplicaciones_web', 'bases_datos'],
      lots: [
        { id: '1', title: f('Lote 1: desarrollo de la plataforma'), budget_without_tax: 47000, budget_with_tax: 56870 },
        { id: '2', title: f('Lote 2: integración con la sede'), budget_without_tax: 15000, budget_with_tax: 18150 },
      ],
    }),
  );
  t.documents = [downloadedDoc(tid, 'pcap', 'PCAP', 'Pliego de cláusulas administrativas particulares', 58)];
  const pcap = (page: number, section: string): Provenance => ({ doc_id: 'pcap', doc_type: 'PCAP', page, section });

  t.what.summary = aiGenerated(
    f('Desarrollo de una plataforma web de tramitación de expedientes con API REST documentada e integración con la sede electrónica y el registro'),
    [pcap(3, 'Cláusula 1. Objeto')],
  );
  t.what.integrations = verified([f('Sede electrónica'), f('Registro electrónico'), f('Notificaciones')], [pcap(30, 'Anexo técnico')]);
  t.what.mandatory_technologies = contradictory(
    [f('Java 21')],
    [pcap(30, 'Anexo técnico'), pcap(4, 'Cláusula 2')],
    f('El anexo técnico exige Java 21 y la cláusula 2 menciona .NET'),
  );
  t.money.budget_without_tax = verified(62000, [pcap(2, 'Cuadro resumen')]);
  t.money.vat_rate = verified(21, [pcap(2, 'Cuadro resumen')]);
  t.money.vat_amount = verified(13020, [pcap(2, 'Cuadro resumen')]);
  t.money.budget_with_tax = verified(75020, [pcap(2, 'Cuadro resumen')]);
  t.money.estimated_value = verified(93000, [pcap(2, 'Cuadro resumen')], f('Incluye una prórroga de 9 meses'));
  t.money.duration = verified({ text: f('Dieciocho meses'), months: 18 }, [pcap(3, 'Cuadro resumen')]);
  t.money.extensions = verified({ text: f('Una prórroga de nueve meses'), allowed: true, months: 9 }, [pcap(3, 'Cuadro resumen')]);
  t.criteria = criteria(
    100,
    [
      crit('Precio', 51, 'price', 'Fórmula con umbral de saciedad', [pcap(40, 'Anexo III.1')]),
      crit('Memoria técnica', 34, 'judgment', 'Juicio de valor sobre arquitectura y plan de pruebas', [pcap(41, 'Anexo III.2')], [], {
        points: 17,
        text: f('Umbral mínimo de 17 puntos en los criterios sujetos a juicio de valor'),
      }),
      crit('Experiencia adicional del equipo', 10, 'experience', '2 puntos por año adicional del jefe de proyecto', [pcap(42, 'Anexo III.3')]),
      crit('Reducción del plazo de entrega', 5, 'automatic', '1 punto por cada semana de reducción, hasta 5', [pcap(42, 'Anexo III.4')]),
    ],
    [pcap(40, 'Anexo III')],
    {
      formula_original: 'Pi = 51 × [1 − ((Oi − Omin) / (PBL − Omin))^0,5]   si Oi > Omin\nPi = 51   si Oi = Omin',
      variables: [
        { symbol: 'Pi', meaning: f('Puntos de la oferta i') },
        { symbol: 'Oi', meaning: f('Importe de la oferta i, IVA excluido') },
        { symbol: 'Omin', meaning: f('Oferta más baja') },
        { symbol: 'PBL', meaning: f('Presupuesto base de licitación sin IVA') },
      ],
      rounding: f('Dos decimales con redondeo aritmético'),
    },
    {
      pliego_text: f('Se considerará anormal la oferta inferior en más de 15 puntos porcentuales a la media de las ofertas'),
      procedure: f('Requerimiento de justificación con plazo de cinco días hábiles'),
    },
  );
  t.deadline.deadline_iso = verified('2026-12-10T23:59:00+01:00', [pcap(5, 'Cuadro resumen')]);
  t.deadline.date = verified('2026-12-10', [pcap(5, 'Cuadro resumen')]);
  t.deadline.time = verified('23:59', [pcap(5, 'Cuadro resumen')]);
  t.deadline.timezone = verified('Europe/Madrid', [pcap(5, 'Cuadro resumen')]);
  t.deadline.rectifications = [
    { date: '2026-11-27', description: f('Corrección de errata en el anexo III'), sources: [pcap(1, 'Rectificación')] },
  ];
  t.solvency.certifications = verified([f('ISO/IEC 27001 vigente')], [pcap(8, 'Cláusula 11')]);
  t.solvency.exclusion_risks = [
    { requirement: f('Certificación ISO/IEC 27001 vigente'), why: f('Su ausencia impide acreditar la solvencia técnica'), sources: [pcap(8, 'Cláusula 11')] },
  ];
  t.solvency.solo_bidder = {
    level: 'difficult',
    origin: 'ai_generated',
    summary: f('Pide una certificación de la organización que una persona sola rara vez tiene'),
    obstacles: [{ requirement: f('Certificación ISO/IEC 27001 vigente'), why: f('Es una certificación del sistema de gestión de la organización'), sources: [pcap(8, 'Cláusula 11')] }],
  };
  t.difficulty = difficulty(
    { technical_complexity: 6, solvency_admin: 5, integrations: 7, workload: 6, bid_preparation: 5 },
    [pcap(30, 'Anexo técnico')],
  );
  t.verification = {
    level: 'partially_verified',
    checks: [
      { name: f('Importes contrastados con el PCAP'), passed: true, detail: f('Coinciden') },
      { name: f('Tecnologías obligatorias'), passed: false, detail: f('Contradicción entre cláusulas') },
    ],
  };
  return t;
}

// ─────────────────────────────────────────────────────────────────────────────
// T3 · almost empty record: undetermined difficulty, no deadline, no community
// ─────────────────────────────────────────────────────────────────────────────
function t3(): Tender {
  const tid = 't3';
  const t = createTenderSkeleton(
    basic(tid, {
      title_full: f('Servicio de mantenimiento evolutivo de aplicaciones corporativas'),
      title_short: f('Mantenimiento evolutivo de aplicaciones'),
      contracting_body: { name: f('Entidad pública empresarial de ejemplo') },
      categories: ['mantenimiento'],
      subcategories: ['mantenimiento_evolutivo'],
    }),
  );
  t.documents = [
    {
      id: 'pcap',
      type: 'PCAP',
      title: f('Pliego de cláusulas administrativas particulares'),
      url_official: `${BASE}/${tid}/pcap.pdf`,
      status: 'pending',
      analyzed: false,
    },
  ];
  t.money.budget_without_tax = pendingReview(20000, [{ doc_type: 'XML_PLACSP', url: `${BASE}/sindicacion_643.atom` }], f('Importe tomado del XML, sin contrastar con el pliego'));
  // D-004: a budget that is not verified never goes to the main list.
  t.review_flags = ['ambiguous_amount'];
  return t;
}

// ─────────────────────────────────────────────────────────────────────────────
// T4 · AI chatbot, low difficulty, closes soon, points sum does NOT match
// ─────────────────────────────────────────────────────────────────────────────
function t4(): Tender {
  const tid = 't4';
  const t = createTenderSkeleton(
    basic(tid, {
      title_full: f('Asistente conversacional de atención ciudadana basado en modelos de lenguaje'),
      title_short: f('Chatbot de atención ciudadana con LLM'),
      contracting_body: { name: f('Diputación Provincial de Ejemplo') },
      administration_type: 'Administración local',
      autonomous_community: 'Galicia',
      province: 'A Coruña',
      categories: ['inteligencia_artificial', 'automatizacion'],
      subcategories: ['chatbots', 'llm', 'rag'],
    }),
  );
  t.documents = [
    downloadedDoc(tid, 'pcap', 'PCAP', 'Pliego de cláusulas administrativas particulares', 35),
    downloadedDoc(tid, 'ppt', 'PPT', 'Pliego de prescripciones técnicas', 22),
  ];
  const pcap = (page: number, section: string): Provenance => ({ doc_id: 'pcap', doc_type: 'PCAP', page, section });
  const ppt = (page: number, section: string): Provenance => ({ doc_id: 'ppt', doc_type: 'PPT', page, section });
  t.what.summary = aiGenerated(
    f('Implantación de un asistente conversacional para responder consultas frecuentes de la ciudadanía a partir de la información publicada en la web, con derivación a personal humano'),
    [ppt(2, '1. Objeto')],
  );
  t.what.main_tasks = verified([f('Configuración del asistente'), f('Carga de la base de conocimiento'), f('Soporte durante seis meses')], [ppt(3, '2. Alcance')]);
  t.money.budget_without_tax = verified(38000, [pcap(2, 'Cuadro resumen')]);
  t.money.vat_rate = verified(21, [pcap(2, 'Cuadro resumen')]);
  t.money.budget_with_tax = verified(45980, [pcap(2, 'Cuadro resumen')]);
  t.money.duration = verified({ text: f('Seis meses'), months: 6 }, [pcap(3, 'Cuadro resumen')]);
  t.criteria = criteria(
    100,
    [
      crit('Precio', 70, 'price', 'Proporcional a la baja', [pcap(18, 'Anexo I.1')]),
      crit('Calidad de la propuesta', 25, 'judgment', 'Juicio de valor', [pcap(18, 'Anexo I.2')]),
    ],
    [pcap(18, 'Anexo I')],
    {
      formula_original: 'Puntuación = 70 · (Baja_oferta / Baja_máxima)',
      variables: [
        { symbol: 'Baja_oferta', meaning: f('Porcentaje de baja de la oferta valorada') },
        { symbol: 'Baja_máxima', meaning: f('Mayor porcentaje de baja admitido') },
      ],
    },
  );
  t.deadline.deadline_iso = verified('2026-12-02T14:00:00+01:00', [pcap(4, 'Cuadro resumen')]);
  t.deadline.date = verified('2026-12-02', [pcap(4, 'Cuadro resumen')]);
  t.deadline.time = verified('14:00', [pcap(4, 'Cuadro resumen')]);
  t.deadline.timezone = verified('Europe/Madrid', [pcap(4, 'Cuadro resumen')]);
  t.difficulty = difficulty(
    { technical_complexity: 4, solvency_admin: 2, integrations: 3, workload: 3, timeline: 4, bid_preparation: 2 },
    [ppt(3, '2. Alcance')],
  );
  t.verification = { level: 'partially_verified', checks: [{ name: f('Suma del baremo'), passed: false, detail: f('95 de 100 puntos') }] };
  return t;
}

// ─────────────────────────────────────────────────────────────────────────────
// T5 · Canary Islands (IGIC, Atlantic/Canary), high difficulty, total of 60 points
// ─────────────────────────────────────────────────────────────────────────────
function t5(): Tender {
  const tid = 't5';
  const t = createTenderSkeleton(
    basic(tid, {
      title_full: f('Sistema de integración y análisis de datos con procesos ETL para el cabildo'),
      title_short: f('Plataforma ETL y análisis de datos'),
      contracting_body: { name: f('Cabildo Insular de Ejemplo') },
      administration_type: 'Administración local',
      autonomous_community: 'Canarias',
      province: 'Santa Cruz de Tenerife',
      cpv: [{ code: '72316000' }],
      categories: ['datos', 'software'],
      subcategories: ['etl', 'bases_datos', 'machine_learning'],
    }),
  );
  t.documents = [
    downloadedDoc(tid, 'pcap', 'PCAP', 'Pliego de cláusulas administrativas particulares', 64),
    downloadedDoc(tid, 'ppt', 'PPT', 'Pliego de prescripciones técnicas', 40),
    { id: 'anexo', type: 'ANEXO', title: f('Anexo de seguridad'), url_official: `${BASE}/${tid}/anexo.pdf`, status: 'error', analyzed: false, note: f('Error 500 al descargar') },
  ];
  const pcap = (page: number, section: string): Provenance => ({ doc_id: 'pcap', doc_type: 'PCAP', page, section });
  const ppt = (page: number, section: string): Provenance => ({ doc_id: 'ppt', doc_type: 'PPT', page, section, quote: f('Texto literal de ejemplo') });
  t.what.summary = aiGenerated(
    f('Diseño e implantación de procesos ETL que integren varias fuentes de datos insulares en un almacén analítico con cuadros de mando y modelos predictivos'),
    [ppt(2, '1. Objeto')],
  );
  t.money.budget_without_tax = verified(69000, [pcap(2, 'Cuadro resumen')]);
  t.money.vat_rate = verified(7, [pcap(2, 'Cuadro resumen')], f('IGIC (Canarias), no IVA'));
  t.money.vat_amount = verified(4830, [pcap(2, 'Cuadro resumen')]);
  t.money.budget_with_tax = contradictory(73830, [pcap(2, 'Cuadro resumen'), { doc_type: 'XML_PLACSP', url: `${BASE}/sindicacion_643.atom` }], f('El XML indica 83.490 € (con IVA) y el PCAP 73.830 € (con IGIC)'));
  t.money.duration = verified({ text: f('Veinticuatro meses'), months: 24 }, [pcap(3, 'Cuadro resumen')]);
  t.criteria = criteria(
    60,
    [
      crit('Precio', 35, 'price', 'Fórmula lineal', [pcap(30, 'Anexo IV.1')]),
      crit('Solución técnica', 25, 'judgment', 'Juicio de valor', [pcap(31, 'Anexo IV.2')]),
    ],
    [pcap(30, 'Anexo IV')],
    {
      formula_original: 'P_i = 35 − 35 × (O_i − O_min) / O_min',
      variables: [
        { symbol: 'P_i', meaning: f('Puntos de la oferta i') },
        { symbol: 'O_i', meaning: f('Oferta i') },
        { symbol: 'O_min', meaning: f('Oferta mínima') },
      ],
    },
    {
      pliego_text: f('Se aplicarán los parámetros objetivos del artículo 149 de la LCSP fijados en el anexo V'),
      legal_reference: 'art. 149 LCSP',
    },
  );
  t.deadline.deadline_iso = verified('2027-01-12T13:00:00+00:00', [pcap(4, 'Cuadro resumen')]);
  t.deadline.date = verified('2027-01-12', [pcap(4, 'Cuadro resumen')]);
  t.deadline.time = verified('13:00', [pcap(4, 'Cuadro resumen')]);
  t.deadline.timezone = verified('Atlantic/Canary', [pcap(4, 'Cuadro resumen')]);
  t.solvency.security_ens = verified([f('Certificación ENS categoría MEDIA')], [pcap(9, 'Cláusula 11')]);
  t.solvency.prior_experience = verified(f('Tres proyectos de integración de datos en los últimos cinco años'), [pcap(9, 'Cláusula 11')]);
  t.solvency.exclusion_risks = [
    { requirement: f('Certificación ENS categoría MEDIA'), why: f('Requisito de solvencia técnica obligatorio'), sources: [pcap(9, 'Cláusula 11')] },
    { requirement: f('Tres proyectos similares en cinco años'), why: f('Experiencia mínima exigida'), sources: [pcap(9, 'Cláusula 11')] },
  ];
  t.difficulty = difficulty(
    { technical_complexity: 8, solvency_admin: 9, integrations: 8, workload: 7, timeline: 7, bid_preparation: 8 },
    [ppt(5, '3. Requisitos'), pcap(9, 'Cláusula 11')],
  );
  t.verification = { level: 'partially_verified', checks: [{ name: f('Importe con impuestos'), passed: false, detail: f('XML y PCAP no coinciden') }] };
  return t;
}

// ─────────────────────────────────────────────────────────────────────────────
// T6 · deadline already closed, pending award status
// ─────────────────────────────────────────────────────────────────────────────
function t6(): Tender {
  const tid = 't6';
  const t = createTenderSkeleton(
    basic(tid, {
      title_full: f('Automatización robótica de procesos administrativos de gestión de facturas'),
      title_short: f('Automatización RPA de facturas'),
      contracting_body: { name: f('Universidad de Ejemplo') },
      administration_type: 'Universidad pública',
      autonomous_community: 'Cataluña',
      province: 'Barcelona',
      status: { code: 'EV', label: 'Pendiente de adjudicación' },
      categories: ['automatizacion'],
      subcategories: ['rpa', 'digitalizacion'],
    }),
  );
  t.documents = [downloadedDoc(tid, 'pcap', 'PCAP', 'Pliego de cláusulas administrativas particulares', 25)];
  const pcap = (page: number, section: string): Provenance => ({ doc_id: 'pcap', doc_type: 'PCAP', page, section });
  t.what.summary = aiGenerated(f('Automatización mediante robots de software de la recepción, validación y registro de facturas electrónicas'), [pcap(3, 'Objeto')]);
  t.money.budget_without_tax = verified(15000, [pcap(2, 'Cuadro resumen')]);
  t.money.duration = verified({ text: f('Tres meses'), months: 3 }, [pcap(3, 'Cuadro resumen')]);
  t.money.vat_amount = computed(3150, 'verified', [], f('Calculado: 21 % de 15.000 €'));
  t.deadline.deadline_iso = verified('2026-11-27T14:00:00+01:00', [pcap(4, 'Cuadro resumen')]);
  t.deadline.date = verified('2026-11-27', [pcap(4, 'Cuadro resumen')]);
  t.deadline.time = verified('14:00', [pcap(4, 'Cuadro resumen')]);
  t.deadline.timezone = verified('Europe/Madrid', [pcap(4, 'Cuadro resumen')]);
  t.criteria = criteria(
    null,
    [crit('Precio', null, 'price', 'El pliego no indica los puntos', [pcap(12, 'Cláusula 14')])],
    [pcap(12, 'Cláusula 14')],
  );
  t.difficulty = difficulty(
    { technical_complexity: 5, solvency_admin: 4, integrations: 5, workload: 5, timeline: 6, bid_preparation: 4 },
    [pcap(3, 'Objeto')],
  );
  return t;
}

// ─────────────────────────────────────────────────────────────────────────────
// T7 · technical score known but global undetermined (solvency not assessed)
// ─────────────────────────────────────────────────────────────────────────────
function t7(): Tender {
  const tid = 't7';
  const t = createTenderSkeleton(
    basic(tid, {
      title_full: f('Migración de base de datos y publicación de una API de datos abiertos'),
      title_short: f('Migración de base de datos y API abierta'),
      contracting_body: { name: f('Instituto de Estadística de Ejemplo') },
      autonomous_community: 'Andalucía',
      province: 'Málaga',
      categories: ['software', 'datos'],
      subcategories: ['api', 'bases_datos'],
    }),
  );
  t.documents = [downloadedDoc(tid, 'ppt', 'PPT', 'Pliego de prescripciones técnicas', 16)];
  const ppt = (page: number, section: string): Provenance => ({ doc_id: 'ppt', doc_type: 'PPT', page, section });
  t.what.summary = aiGenerated(f('Migración de una base de datos estadística a un gestor de código abierto y publicación de sus datos mediante una API REST'), [ppt(2, 'Objeto')]);
  t.money.budget_without_tax = verified(52000, [ppt(1, 'Presupuesto')]);
  t.money.duration = verified({ text: f('Nueve meses'), months: 9 }, [ppt(1, 'Plazo')]);
  t.deadline.deadline_iso = verified('2026-12-15T14:00:00+01:00', [{ doc_type: 'XML_PLACSP', url: `${BASE}/sindicacion_643.atom` }]);
  t.difficulty = difficulty({ technical_complexity: 7, integrations: 6, workload: 5, timeline: 5 }, [ppt(3, 'Requisitos')]);
  return t;
}

// ─────────────────────────────────────────────────────────────────────────────
// T8 · closing DATE known but the hour is not stated: no exact instant, no countdown
// ─────────────────────────────────────────────────────────────────────────────
function t8(): Tender {
  const tid = 't8';
  const t = createTenderSkeleton(
    basic(tid, {
      title_full: f('Servicio de digitalización y gestión documental del archivo municipal'),
      title_short: f('Digitalización del archivo municipal'),
      contracting_body: { name: f('Ayuntamiento de Ejemplo del Norte') },
      administration_type: 'Administración local',
      autonomous_community: 'Castilla y León',
      province: 'León',
      categories: ['automatizacion'],
      subcategories: ['digitalizacion'],
    }),
  );
  t.documents = [downloadedDoc(tid, 'pcap', 'PCAP', 'Pliego de cláusulas administrativas particulares', 30)];
  const pcap = (page: number, section: string): Provenance => ({ doc_id: 'pcap', doc_type: 'PCAP', page, section });
  t.what.summary = aiGenerated(
    f('Digitalización de los fondos del archivo municipal con indexación de metadatos y carga en el gestor documental existente'),
    [pcap(3, 'Cláusula 1. Objeto')],
  );
  t.money.budget_without_tax = verified(33000, [pcap(2, 'Cuadro resumen')]);
  t.money.vat_rate = verified(21, [pcap(2, 'Cuadro resumen')]);
  t.money.budget_with_tax = verified(39930, [pcap(2, 'Cuadro resumen')]);
  t.money.duration = verified({ text: f('Diez meses'), months: 10 }, [pcap(3, 'Cuadro resumen')]);
  t.criteria = criteria(
    100,
    [
      crit('Precio', 55, 'price', 'Fórmula proporcional', [pcap(15, 'Anexo II.1')]),
      crit('Plan de trabajo', 30, 'judgment', 'Juicio de valor', [pcap(15, 'Anexo II.2')]),
      crit('Reducción del plazo', 15, 'improvements', '5 puntos por cada mes de reducción', [pcap(16, 'Anexo II.3')]),
    ],
    [pcap(15, 'Anexo II')],
    {
      formula_original: 'P = 55 × (Omin / Oi)',
      variables: [
        { symbol: 'Omin', meaning: f('Oferta más baja') },
        { symbol: 'Oi', meaning: f('Oferta valorada') },
      ],
    },
  );
  // The documents give the day but not the hour: the date is kept, no instant is built.
  t.deadline.date = verified('2026-12-18', [pcap(4, 'Cuadro resumen, apartado K')]);
  t.deadline.time = notSpecified([pcap(4, 'Cuadro resumen, apartado K')], f('El pliego fija el día de cierre pero no la hora'));
  t.deadline.timezone = notSpecified([pcap(4, 'Cuadro resumen, apartado K')]);
  t.deadline.deadline_iso = notSpecified([pcap(4, 'Cuadro resumen, apartado K')], f('Sin hora no se puede fijar el instante exacto del cierre'));
  t.difficulty = difficulty(
    { technical_complexity: 4, solvency_admin: 3, integrations: 4, workload: 5, timeline: 4, bid_preparation: 3 },
    [pcap(3, 'Cláusula 1. Objeto')],
  );
  return t;
}

// ─────────────────────────────────────────────────────────────────────────────
// Review section
// ─────────────────────────────────────────────────────────────────────────────
function r1(): Tender {
  const t = createTenderSkeleton(
    basic('r1', {
      title_full: f('Suministro de licencias de software ofimático (contrato menor)'),
      title_short: f('Licencias de software ofimático'),
      platform: 'PLACSP_MENORES',
      categories: ['software'],
    }),
  );
  t.money.budget_without_tax = verified(12000, [{ doc_type: 'XML_PLACSP', url: `${BASE}/menores.atom` }]);
  t.review_flags = ['minor_contract'];
  return t;
}

function r2(): Tender {
  const t = createTenderSkeleton(
    basic('r2', {
      title_full: f('Desarrollo de una aplicación móvil turística con importe por lotes ambiguo'),
      title_short: f('Aplicación móvil turística'),
      autonomous_community: 'Comunitat Valenciana',
      categories: ['desarrollo_web'],
      subcategories: ['aplicaciones_moviles'],
    }),
  );
  t.money.budget_without_tax = contradictory(null, [{ doc_type: 'XML_PLACSP', url: `${BASE}/sindicacion_643.atom` }], f('El XML da dos importes distintos para el mismo lote'));
  t.review_flags = ['ambiguous_amount', 'unverifiable'];
  return t;
}

// ─────────────────────────────────────────────────────────────────────────────
// Dataset
// ─────────────────────────────────────────────────────────────────────────────

export function buildSampleDataset(): Dataset {
  const tenders = [t1(), t2(), t4(), t5(), t6(), t7(), t8()];
  const review = [t3(), r1(), r2()];
  const allDocs = [...tenders, ...review].flatMap((t) => t.documents);
  const discardReasons = [
    { reason: f('Fecha de publicación inicial distinta de la analizada'), count: 100 },
    { reason: f('Objeto fuera del ámbito (CPV y palabras clave)'), count: 30 },
    { reason: f('Presupuesto sin IVA igual o superior al límite'), count: 12 },
  ];
  return {
    meta: {
      schema_version: SCHEMA_VERSION,
      generated_at: '2026-11-29T12:00:00+01:00',
      analysis_date: ANALYSIS_DATE,
      max_budget: 70000,
      budget_basis: 'sin_iva',
      timezone: 'Europe/Madrid',
    },
    audit: {
      sources: [
        {
          name: f('PLACSP · sindicación 643'),
          url: `${BASE}/sindicacion_643.atom`,
          consulted_at: '2026-11-29T11:00:00+01:00',
          records_processed: 120,
          status: 'ok',
        },
        {
          name: f('PLACSP · plataformas autonómicas agregadas'),
          url: `${BASE}/agregadas.atom`,
          consulted_at: '2026-11-29T11:05:00+01:00',
          records_processed: 40,
          status: 'partial',
          error: f('La página 3 del feed no respondió'),
        },
      ],
      unique_records: 151,
      duplicates_removed: 9,
      discarded_count: discardReasons.reduce((s, r) => s + r.count, 0),
      discard_reasons: discardReasons,
      selected_count: tenders.length,
      documents_downloaded: allDocs.filter((d) => d.status === 'downloaded').length,
      documents_analyzed: allDocs.filter((d) => d.analyzed).length,
      documents_unavailable: allDocs.filter((d) => d.status === 'unavailable' || d.status === 'error').length,
      extraction_errors: [
        { stage: 'download-documents', id: 'ficticio-t5', message: f('Error 500 al descargar el anexo de seguridad') },
        { stage: 'analyze', message: f('Un PDF sin capa de texto quedó pendiente de OCR') },
      ],
      pending_review_count: review.length,
      coverage_limitations: [
        f('Dataset de pruebas: no procede de ninguna fuente real'),
        f('Una fuente agregada respondió solo parcialmente'),
      ],
    },
    tenders,
    review,
    excluded: [
      {
        id: 'ficticio-x1',
        expediente: 'FICT-X1',
        title: f('Suministro de licencias de un producto de ofimática'),
        contracting_body: f('Ayuntamiento de Ejemplo'),
        official_url: `${BASE}/expedientes/x1`,
        analysis_date: ANALYSIS_DATE,
        publication_date_initial: ANALYSIS_DATE,
        budget_without_tax: 12000,
        estimated_value: 12000,
        reason: 'licencias_sin_servicios',
        reason_label: EXCLUSION_REASON_LABELS.licencias_sin_servicios,
        stage: 'classify',
        explanation: f('El objeto es la renovación de licencias, sin trabajos de desarrollo'),
        explanation_origin: 'ai_generated',
        evidence: [
          {
            kind: 'official_record',
            document: 'Registro oficial · título',
            url: `${BASE}/expedientes/x1`,
            section: 'title',
            quote: 'licencias de un producto de ofimática',
            check: f('Cita comprobada en el registro'),
          },
        ],
      },
      {
        id: 'ficticio-x2',
        expediente: 'FICT-X2',
        title: f('Suministro de equipos de simulación'),
        contracting_body: f('Organismo de Ejemplo'),
        official_url: `${BASE}/expedientes/x2`,
        analysis_date: ANALYSIS_DATE,
        publication_date_initial: '2026-11-20',
        budget_without_tax: null,
        estimated_value: 900000,
        reason: 'hardware',
        reason_label: EXCLUSION_REASON_LABELS.hardware,
        stage: 'review_decision',
        explanation: f('La prestación principal es el suministro de equipos'),
        explanation_origin: 'reviewer',
        evidence: [
          {
            kind: 'external_document',
            document: f('Pliego de cláusulas administrativas'),
            url: `${BASE}/expedientes/x2/pcap.pdf`,
            page: 10,
            section: '2.2',
            quote: 'siendo la prestación principal el suministro',
            check: f('Cita comprobada en la revisión'),
          },
        ],
        decision: { decided_by: f('Revisor de ejemplo'), decided_at: '2026-11-29T12:00:00+01:00', report: 'docs/agent-reports/FICTICIO.md' },
      },
    ],
    discarded_log_path: 'tests/fixtures/FICTICIO-sin-registro-de-descartados.json',
  };
}

/** Exact text written to disk (2-space JSON + trailing newline). */
export function serializeSampleDataset(): string {
  return `${JSON.stringify(buildSampleDataset(), null, 2)}\n`;
}

// CLI: write the fixture next to this file.
if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'sample-dataset.json');
  writeFileSync(out, serializeSampleDataset(), 'utf8');
  console.log(`Escrito ${out}`);
}

