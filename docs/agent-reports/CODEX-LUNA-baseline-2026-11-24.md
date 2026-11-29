# CODEX-LUNA — línea base independiente, 24/11/2026

Fecha de análisis: 2026-11-29. Código propio en `C:\Users\lPent\AppData\Local\Temp\claude\dae05d87f38acd3d\76be6988-d62e-4faf-bba7-1d83fe664173\scratchpad\research\S1\CODEX-LUNA-baseline-2026-11-24.mjs`. No importa ni ejecuta el scraper del proyecto. No se hicieron peticiones de red.

## Integridad

SHA-256 y tamaño se calcularon desde los ZIP locales; `.atom` cuenta miembros por nombre dentro del ZIP. No existe un manifiesto local adjunto para estos tres ZIP.

| Feed | ZIP (bytes) | SHA-256 | .atom | registros distintos |
|---|---:|---|---:|---:|
| 643 | 181930179 | 616ed01ceb0150ca82d1037971b6a7cd9d664a0938b1cbeaf00c7625326be87d | 116 | 38006 |
| 1044 | 13382514 | 681bffc0e3327655a16a23abccc793a8e84923b150fca96c36a46eadbda7ab58 | 50 | 14873 |
| 1143 | 26305302 | dbb3feefdcdb013f5b2fed362a5f8c8fca31fe0754039aee9da905fcefab040f | 94 | 46174 |

## Autenticidad

La atribución a PLACSP procede de los archivos ZIP y de la adquisición documentada por S1 en `SOURCES.md` / `docs/research/placsp-feeds.md`. La inspección de hash prueba integridad local frente a un hash recién calculado, no demuestra por sí misma la procedencia oficial. No repetí GET ni validé en red la cadena de custodia.

## Cobertura y método

Corte indicado por `SOURCES.md` §11: ZIP mensual descargado para la instantánea del 29/11/2026 a las 05:00. S1 documenta que no hay instantánea histórica del 25/11; anuncios de ese día pueden aparecer en páginas archivadas posteriores. Este análisis cubre únicamente los feeds 643, 1044 y 1143 incluidos.

El parser procesa XML Atom/CODICE desde cada `.atom`, no usa `scraper/`. Deduplica por Atom id y conserva el `updated` más reciente. Aplica literalmente `SOURCES.md` §12.2: `DOC_CN` + `IssueDate`; fecha inicial del perfil = mínimo de IssueDate con `PublicationMediaName` que contiene `perfil`, fallback al mínimo de cualquier medio. Rectificación = algún `DOC_CN` del 24/11 con fecha inicial cualquier medio anterior al 24/11.

El universo TIC incluye expedientes con fecha inicial del 24/11 y al menos una señal: CPV exacto del proyecto o lote en `cpv.json` con tier distinto de `exclude_hint`, o término positivo de `keywords.json` en título o nombre de lote. Normalización: NFD, sin diacríticos, minúsculas, todo no alfanumérico a espacio. Es un baseline de recall, no un resultado semántico. Presupuesto cero se conserva y se marca ambiguo; literalmente cumple `< 70.000`. Expedientes `ANUL`/retirados no se eliminan: se marcan.

## Recuento y comparación con SOURCES.md §11

| Feed | Inicial perfil (recalculado / referencia) | Cualquier DOC_CN 24 (recalculado / referencia) | Inicial por otro medio (recalculado) | Rectificaciones totales (recalculado) | Rectificaciones CPV 48/72 (recalculado / referencia) |
|---|---:|---:|---:|---:|---:|
| 643 | 414 / 414 | 476 / 476 | 0 | 62 | 9 / 9 |
| 1044 | 161 / 161 | 339 / 339 | 0 | 178 | 15 / 13 |
| 1143 | 14 / — | 18 / — | 0 | 4 | 1 / — |

La tabla de referencia de §11 presenta para 1143 “14 con DOC_CN” en la fila de iniciales; el script muestra por separado expedientes con cualquier DOC_CN el 24, inicio por perfil, fallback de cualquier medio y rectificaciones. Incluyo esta distinción para no equiparar una publicación de rectificación con la publicación inicial.

Contraste anotado por el agente principal a partir de JSONL intermedios S1 (verificación independiente adicional, no sustituye el conteo ZIP): CNA del día 476/339/18, inicial 414/161/14, rectificaciones totales 62/176/4; para 1044, 2 perfiles con publicación DOUE el 24 y perfil el 25 (IDs 20997507, 20997511). El cálculo directo ZIP se compara con estos números y las diferencias exactas quedan en el JSON y deben interpretarse según el fallback de §12.2 y las versiones/tombstones del snapshot.

## Candidatos S1

Los candidatos se comparan por referencia Atom normalizada (sin barra final) con este universo TIC. “Solo candidato” y “solo baseline” están enumerados en el JSON para 643 y 1044; el enlace por sí solo no aporta la razón de inclusión/exclusión de S1.

## Limitaciones / reproducibilidad

- Dependencias externas de red: ninguna. Dependencias de ejecución: Node.js local y los paquetes ya instalados `yauzl` y `fast-xml-parser` (manifestados por package-lock del proyecto). No se importa lógica de `scraper/`.
- Comando reproducible: `node "C:\Users\lPent\AppData\Local\Temp\claude\dae05d87f38acd3d\76be6988-d62e-4faf-bba7-1d83fe664173\scratchpad\research\S1\CODEX-LUNA-baseline-2026-11-24.mjs"`. Lee solo los ZIP, referencias y candidatos existentes; escribe únicamente este JSON y el informe Markdown.
- El JSON adjunto contiene los recuentos de cada feed y el universo detallado. Entradas oficiales no equivalen necesariamente a contratos TIC pertinentes; falsos positivos requieren revisión.
