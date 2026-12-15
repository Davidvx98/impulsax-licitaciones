# Guía para los agentes de análisis de pliegos (Fases 6-7)

Esta guía es para los agentes que leen los pliegos y escriben el análisis de cada expediente. La valida `pnpm run analyze`. La regla suprema es la de `CLAUDE.md` §1: **no se inventa nada**. Si un dato no está en los documentos, se marca como tal y no se rellena con algo plausible.

## 1. Qué hay que leer

En `data/processed/<fecha>/analysis/queue.json` hay una entrada por expediente (`items[]`), con:

- `xml`: los datos oficiales del XML de PLACSP (importes, plazo, criterios y solvencia del XML, lotes, publicación). Son la referencia para contrastar, **no** el análisis.
- `documents[]`: los documentos descargados, con:
  - `doc_id`: es el que hay que citar;
  - `type`;
  - `text`: un `.txt` con marcas `=== página N ===` y las tablas detectadas;
  - `pdf`: el original.
  - Tipo de documento `MEMORIA`: memoria justificativa o informe de necesidad. No es un pliego (ni PCAP ni PPT), aunque venga en el apartado de documentos legales o técnicos. Si el expediente solo trae una memoria, no se puede decir que haya pliego, y las citas se hacen sobre ella con su `doc_id`.
- `documents_unavailable[]`: los documentos que no se pudieron descargar.
- `template`: una plantilla válida con todo en `not_available`. Cópiala y rellénala.
- `draft` / `verified`: dónde escribir el borrador (ejecutor) y la versión verificada (supervisor).

Si una fórmula o una tabla aparece como imagen (la página indica `(imágenes: N)` y el texto no la recoge), se puede renderizar la página a PNG y mirarla:

```
.venv/Scripts/python.exe -I analyzer/pdf/extract_text.py render <pdf> <página> data/processed/<fecha>/render/<key>-<doc_id>-p<página>.png
```

Lo que se lea solo en una imagen se cita con `section` (por ejemplo, `"section": "Cláusula 12 (fórmula en imagen)"`), **sin `quote`**, porque la cita no se puede contrastar con el texto.

## 2. Formato

El esquema es `analyzer/schemas.ts › AnalysisFileSchema`, que reutiliza los bloques del contrato único `src/lib/schema.ts` (`WhatSchema`, `MoneySchema`, `CriteriaSchema`, `DeadlineSchema`, `SolvencySchema` y `DifficultySchema`). Todos los objetos son estrictos: no se admiten claves de más.

### Dato con procedencia (`Sourced<T>`)

```json
{ "value": 45000, "status": "verified", "origin": "official", "sources": [
  { "doc_id": "legal-1a2b3c4d5e", "doc_type": "PCAP", "page": 3, "section": "Cláusula 4", "quote": "presupuesto base de licitación asciende a 45.000,00 euros" }
] }
```

- `status`:
  - `verified`: leído en el documento. Exige `value` y al menos una fuente.
  - `not_specified`: los documentos se han leído y no lo dicen. `value` es `null`; en `sources` van los documentos revisados, solo con `doc_id`.
  - `not_available`: falta el documento o no se puede leer. `value` es `null`.
  - `contradictory`: dos documentos dicen cosas distintas. Se ponen las dos fuentes y se explica en `note`.
  - `pending_review`: hay dudas.
- `origin`:
  - `official` para lo que dice el documento;
  - `ai_generated` para resúmenes y valoraciones propias (el resumen `what.summary`, `normative_explanation` y la dificultad);
  - `computed` para cálculos deterministas.
- **Cada procedencia lleva `doc_id` o `url`.** Una procedencia con `doc_id` y `quote` se comprueba: la cita debe aparecer en el texto extraído de esa página (o de la siguiente, si la cita cruza el salto de página). Copia la cita **literal** del `.txt`: entre 5 y 25 palabras, sin parafrasear ni corregir erratas.
- `page` es el número de la marca `=== página N ===`.

### Bloques

- `what` (Qué piden, SPEC §8):
  - `summary`: 3-4 líneas, `origin: "ai_generated"`, con fuentes;
  - `main_tasks`, `functionalities`, `mandatory_technologies`, `deliverables`, `integrations`, `maintenance`, `training`, `accessibility`, `security`, `staffing`: listas de frases cortas, `origin: "official"`, con fuentes.
- `money` (Cuánto pagan):
  - `budget_without_tax`, `vat_amount`, `vat_rate` (porcentaje: 21 = 21 %), `budget_with_tax` y `estimated_value`, con su fuente en el PCAP o el anuncio. **No confundas** presupuesto base, valor estimado e importe de adjudicación. El pipeline los contrasta con el XML y marca `contradictory` si no coinciden.
  - `duration` = `{ "text": "12 meses", "months": 12 }`;
  - `execution_period` = `{ "text": ..., "start_date"?, "end_date"? }`;
  - `extensions` = `{ "text", "allowed": true|false, "months"? }`;
  - `payment_method` (texto);
  - `partial_payments` = `{ "text", "allowed"? }`;
  - `billing_milestones` (lista);
  - `guarantees` = `{ "text", "provisional"?, "definitive"?, "complementary"? }`.
- `criteria` (Baremo):
  - `declared_total`: puntos totales según el pliego, que no tiene por qué ser 100.
  - `items[]` con:
    - `name`;
    - `max_points` (`null` si el pliego no lo dice);
    - `kind`: `price`, `automatic`, `judgment`, `improvements`, `experience` u `other`;
    - `how_calculated`;
    - `min_threshold`? = `{ "points", "text" }`;
    - `subcriteria[]` (misma forma);
    - `sources`.
  - `points_check` lo recalcula el pipeline; deja el de la plantilla.
  - `price_formula.value` = `{ "formula_original": <LITERAL>, "formula_normalized"?, "variables": [{ "symbol", "meaning" }], "rounding"? }`. La fórmula se copia **tal cual**, sin simplificarla.
  - `abnormal_low.value` = `{ "pliego_text": <LITERAL>, "legal_reference"?, "procedure"?, "normative_explanation"?: { "text", "origin": "ai_generated" } }`. Si el pliego solo remite al art. 149 LCSP o al art. 85 RGLCAP, pon esa referencia exacta; no copies el contenido de la ley como si fuera del pliego.
- `deadline` (Cierre):
  - la fecha y la hora oficiales vienen del XML, que es la última versión e incluye las rectificaciones; el pipeline las pone. Rellena `date` y `time` solo si el anuncio o el PCAP las dicen, para contrastarlas;
  - `submission_platform`, `submission_url`, `submission_procedure` y `required_documentation` (sobres y documentos).
- `solvency`:
  - `economic`, `technical`, `prior_experience`, `certifications`, `min_staff`, `qualifications`, `registries`, `security_ens` y `guarantees` (cada uno, texto o lista);
  - `exclusion_risks[]` = `{ "requirement", "why", "sources" }` para cada requisito que puede impedir presentarse: clasificación obligatoria, ENS, certificaciones ISO, experiencia mínima, personal con titulación concreta…
  - `solo_bidder` (D-032, obligatorio si `fits_confirmed` es `yes`): si una **persona sola, autónoma**, puede cumplir lo que piden los pliegos. Es una valoración de IA sobre los documentos, nunca sobre la persona:
    - forma: `{ "level", "origin": "ai_generated", "summary", "obstacles": [{ "requirement", "why", "sources" }] }`;
    - `difficult` cuando hay al menos un obstáculo: equipo o personal mínimo de **varias** personas a la vez, volumen de negocio mínimo, certificaciones ISO o ENS de la organización, clasificación empresarial, experiencia previa exigida como empresa, medios materiales propios de una empresa, u otro requisito que una sola persona no pueda reunir. Cada obstáculo lleva su cita literal en su página, como el resto;
    - `viable` cuando los documentos leídos no piden nada de eso (p. ej. solvencia exenta por el art. 159.6 LCSP o un solo perfil). Sin obstáculos;
    - `unknown` cuando los documentos no permiten valorarlo (faltan los pliegos o la solvencia). Sin obstáculos;
    - `summary`: una o dos frases en español. Lo que puede resolverse con trámites (inscribirse en el ROLECE, firmar una declaración responsable, constituir una garantía) no es un obstáculo: menciónalo en `summary` si importa.
- `difficulty` (SPEC §10): los 6 factores de la plantilla. Cada uno con:
  - `score`: entero de 1 a 10, o `null` si falta información;
  - `justification`: en español;
  - `references`: al menos una procedencia si se puntúa.
  
  El pipeline calcula la global, la técnica, la administrativa, las etiquetas y el estado. Reglas:
  - no es difícil solo por ser caro o por ser de IA;
  - las certificaciones y la experiencia exigida pesan en `solvency_admin`;
  - si faltan documentos clave, deja `null` y la valoración saldrá provisional o indeterminada;
  - no afirmes si el usuario cumple o no un requisito.
- `fits_confirmed`:
  - `yes`, si tras leer los pliegos el objeto es desarrollo web, software o IA (webs y CMS, aplicaciones y software a medida, IA y automatización; D-031);
  - `no`, con `exclusion_reason` (`hardware`, `telecom`, `licencias_sin_servicios`, `no_tic` o `servicio_tic_fuera_de_objeto`);
  - `uncertain`.
  
  Con `categories` y `subcategories` según el objeto real (los slugs de `src/lib/taxonomy.ts`). Si el resultado es `no`, basta con rellenar bien `what.summary` (con citas del objeto) y `notes`; el resto puede quedarse en `not_available`.
- `document_naming` (opcional): sirve para dejar constancia de cómo llaman los pliegos al procedimiento o al tipo de contrato cuando difiere del registro oficial (por ejemplo, el registro dice «Abierto simplificado abreviado» y el PCAP «abierto simplificado sumario»; o el registro dice «Suministros» y el pliego habla de «contrato de servicios»). Es una lista de `{ "field": "procedure" | "contract_type", "in_documents": "<frase literal>", "sources": [...] }`. Regla de la cita: `in_documents` debe estar **literalmente** dentro de alguna de sus citas (`quote`), y cada cita, en su página. No corrige el dato oficial: solo anota la discrepancia.
- `documents_read`: los `doc_id` leídos de verdad.
- `notes`: contradicciones, documentos ausentes y supuestos que se han evitado.

## 3. Comprobación

```
pnpm run analyze --date=<fecha> --accept-drafts --keys=<key>
```

Comprueba el esquema, los `doc_id` y que cada cita aparezca en la página indicada. Corrige hasta que el expediente salga `válidos 1`. El supervisor ejecuta lo mismo sin `--accept-drafts`, sobre su versión verificada (`reviewer: "verified"`).
