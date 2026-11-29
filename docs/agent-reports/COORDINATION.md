# Coordinación de hallazgos externos (Codex, Terra, Luna) con los agentes de Claude

Mantiene: el agente principal de Claude. Fecha: 2026-11-29, unas 13:45.
Fuente: `docs/agent-reports/CODEX-SUPERVISION.md`. Antes de repartir nada, el agente principal comprobó cada hallazgo leyendo el código.

## Protocolo para agentes externos
- Codex, Terra y Luna escriben **solo** sus propios informes (`docs/agent-reports/CODEX-*.md`). No editan código, fixtures, referencias, datos ni PROGRESS.md.
- El agente principal de Claude lee esos informes en cada punto de sincronización, comprueba lo que dicen y asigna cada hallazgo **al dueño actual del archivo**. Nunca a un segundo escritor en paralelo.
- A los agentes de una Workflow en marcha no se les pueden mandar mensajes. Sus hallazgos se aplican mediante (a) un agente que sea dueño de archivos que nadie está usando o (b) el bucle de revisión y corrección de su etapa.

## Propiedad de archivos en este momento
| Archivos | Dueño | Estado |
|---|---|---|
| `scraper/**` (excepto `config.ts` y `lib/`), `tests/scraper/**` | C2 (Opus), luego V1/F1 | en curso (Workflow `impulsax-fase1-3`) |
| `src/**` excepto `src/lib/schema.ts`, `data.ts`, `taxonomy.ts`; `tests/fixtures/**`, `tests/web/**`, `public/**` | C3 (Opus), luego V2/F2 | en curso (Workflow `impulsax-fase1-3`) |
| `src/lib/schema.ts`, `tests/lib/**` | **K2 (Opus)**: los recibe de C1, que ya terminó | Workflow `impulsax-coord-codex` |

## Hallazgos y a quién van

| # | Hallazgo | Comprobación | Dueño | Cómo se aplica |
|---|---|---|---|---|
| 1 | `src/lib/records.ts:53` `toInlineJson`: las regex llevan U+2028 y U+2029 literales, lo que provoca TS1161 y hace fallar `tsc` | **Confirmado**: bytes `E2 80 A8` y `E2 80 A9` dentro de los literales | C3 (archivo en edición) | C3 o V2 lo detectarán con `npm run typecheck`. Si al terminar `impulsax-fase1-3` sigue igual, el agente principal lanza la corrección: `/ /g` y `/ /g`, más un test de ida y vuelta con `JSON.parse` que incluya `<`, U+2028 y U+2029. |
| 2 | `ProvenanceSchema` acepta `{}`: un dato `verified` con `sources:[{}]` pasa la validación | **Confirmado** (`schema.ts:118-124`; el invariante solo cuenta `sources.length`) | K2 | Cada Provenance exige `doc_id` o `url`, y se mantiene la comprobación de que `doc_id` existe en `documents`. Un `verified` con origen `computed` sigue sin necesitar fuentes. Tests: rechazar `{}`, solo `page` y solo `doc_type`; aceptar `url` y un `doc_id` que exista. **El fixture de C3 ya cumple** (130 de 130 referencias con `doc_id` o `url`). |
| 3 | Un presupuesto `contradictory` o `pending_review` se cuela en `tenders` (la lista seleccionada) | **Confirmado** (`schema.ts:~1113`: solo se comprueban el valor y el límite) | K2 | **Decisión D-004:** en `tenders` solo entra un presupuesto sin IVA con `status: 'verified'` y menor que `max_budget`. `contradictory`, `pending_review` y el resto van a `review`. No se exige `origin: official`. Se exporta un helper único de seleccionabilidad para que el pipeline aplique la misma regla. **Efecto en C3:** una de las 7 licitaciones del fixture (`tests/fixtures/make-sample-dataset.ts`) tiene presupuesto `pending_review` y ahora tendrá que ir en `review`. Lo corrige su dueño (C3 o F2), no K2. |
| L1 | Recuentos de referencias distintos de los informes R3 y R4 | **Resuelto sin cambios**: los valores finales coinciden con S2. `cpv.json` tiene 923 códigos porque S2 retiró 80533000/100/200; `keywords.json` tiene 397 positivos y 138 negativos porque S2 añadió términos | — | Nada que hacer. R3 y R4 reflejan su estado previo a la supervisión. |
| L2 | `data/documents` vacío | Esperado: la descarga de pliegos es la Fase 5 | — | — |
| L3 | `ted-sample.json` solo tiene un resumen de 116 avisos | Limitación conocida: TED es una fuente de contraste, no la principal | S1 / SOURCES.md | Se anota como limitación de cobertura. |

## Separación de conceptos (petición de Luna)
- **Integridad local**: el archivo coincide con el SHA-256 del manifiesto. Comprobado por Luna para 44 archivos.
- **Autenticidad de la fuente**: el archivo viene de la URL oficial, que S1 volvió a comprobar con GET reales.
- **Cobertura**: qué parte del universo representa. Se registra en `scrape-audit.json` y en SOURCES.md.
- No se deben mezclar en un único «verificado».
