# Impulsax · Explorador de Licitaciones Públicas

> Inteligencia, análisis y automatización de contratación pública.

Impulsax localiza las licitaciones públicas españolas de **desarrollo web, software e inteligencia artificial** publicadas en una fecha concreta y por debajo de un presupuesto máximo (sin IVA). Descarga y analiza sus pliegos (PCAP, PPT, anexos…) y presenta en una web estática, para cada expediente, qué piden, cuánto pagan, cómo se puntúa, cuándo cierra, qué solvencia exigen y una estimación de su dificultad.

Principio rector: **veracidad**. Cada dato lleva su procedencia (documento, página, cláusula y URL) y un estado (`verified`, `not_specified`, `not_available`, `contradictory`, `pending_review`). Lo generado por IA (resúmenes, categorías, dificultad) se marca como tal y nunca se presenta como dato oficial.

> **Estado (30/11/2026):** la web y el pipeline están operativos. El dataset acumulado incluye las fechas auditadas 24, 28 y 29 de noviembre, con **2 licitaciones seleccionadas**. Las fechas 25, 26 y 27 siguen pendientes: la última ejecución registrada no completó la revisión de IA por errores de red y límites de uso de Gemini. La cobertura no es total: la extracción principal consulta los feeds 643, 1044 y 1143 de PLACSP; se contrastan fuentes complementarias por separado. Las categorías, los resúmenes y la dificultad son valoraciones generadas por IA, no datos oficiales. Consulta [`QUALITY_REPORT.md`](QUALITY_REPORT.md), [`SOURCES.md`](SOURCES.md) y [`PROGRESS.md`](PROGRESS.md) para conocer las limitaciones y el estado detallado.

## Requisitos

- **Node.js ≥ 24.11** (usa `node:sqlite`, incluido en Node 24; la versión exacta está en `.node-version`) y **pnpm ≥ 10** (`package.json` fija `pnpm@10.32.1` en `packageManager`; con Corepack: `corepack enable`).
- Python 3 con PyMuPDF, solo para extraer el texto de los PDF. Se instala en un entorno virtual del proyecto:
  `python -m venv .venv` y luego `.venv\Scripts\python.exe -m pip install -r requirements.txt` (en Linux/macOS, `.venv/bin/python -m pip install -r requirements.txt`). El pipeline lo ejecuta en modo aislado (`-I`).
- Windows, macOS o Linux. Los scripts no dependen de comandos exclusivos de Unix.

## Instalación

```bash
pnpm install
```

Las versiones de todas las dependencias están fijadas de forma exacta en `package.json` y `pnpm-lock.yaml`. `pnpm-workspace.yaml` solo contiene ajustes de pnpm: autoriza el script de instalación de `esbuild` (lo usan Astro y `tsx`), que pnpm 10 bloquea por defecto.

| Paquete | Uso |
|---|---|
| `astro` | Web estática (sin integraciones de UI: nada de React, Vue ni Tailwind) |
| `zod` | Contrato de datos único (`src/lib/schema.ts`) |
| `fast-xml-parser` | Lectura de ATOM/CODICE |
| `yauzl` | Lectura en streaming de los ZIP mensuales de PLACSP |
| `typescript`, `tsx`, `@types/*`, `@astrojs/check` | Desarrollo, tipos y ejecución de los scripts TypeScript |

Variables de entorno opcionales: ver `.env.example`, donde solo están los nombres. No subas nunca `.env`.

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm run scrape --date=2026-11-24 --max-budget=70000` | Recorre los feeds 643, 1044 y 1143 de PLACSP: cadena `rel="next"` desde la página viva, con los ZIP mensuales como almacén de páginas si la fecha tiene más de 2 días. Se queda con la última versión de cada expediente, calcula la fecha de **publicación inicial** del anuncio (no la de actualización) y aplica el filtro amplio (CPV + palabras clave + presupuesto sin IVA). Escribe `scrape-candidates/review/discarded/audit.json` |
| `pnpm run scrape --date=… --max-budget=… --offline` | Repite la extracción **sin ninguna petición**, solo desde la caché local de `data/raw` (la página de cabecera incluida, sea cual sea su antigüedad). Falla si falta alguna copia. Sirve para aplicar un cambio de lógica sobre exactamente la misma entrada; la fecha de consulta de cada feed pasa a ser la de la copia en caché y las limitaciones del dataset lo anotan (D-013) |
| `pnpm run classify --date=…` | Deduplica entre feeds, genera la cola de revisión semántica y valida los juicios de los agentes (citas literales del registro oficial) → `classification.json` |
| `pnpm run download-documents --date=…` | Descarga PCAP, PPT, anexos, cuadro de características y anuncio de los expedientes que siguen. Comprueba la firma del archivo y el `DocumentHash` del XML; el HTTP 500 cuenta como «no disponible» → `documents.json` |
| `pnpm run analyze --date=…` | Texto y tablas de los PDF (PyMuPDF), DOCX y ZIP. Cola, plantillas y validación de los análisis de los agentes (esquema, `doc_id` y citas literales por página) → `analysis.json` |
| `pnpm run export --date=…` | Compone el dataset de la fecha (XML oficial + pliegos), lo valida con el contrato y escribe `data/processed/<fecha>/tenders.json`, el registro de descartes y `data/exports/<fecha>/` (JSON y CSV) |
| `pnpm run audit --date=…` | Comprobaciones de calidad del dataset de la fecha: contrato, regla de selección, relectura independiente del XML original, baremo, cierres, enlaces, credenciales y falsos negativos → `quality-checks.json`, con el sha256 del dataset comprobado |
| `pnpm run merge` | Publica en `data/processed/tenders.json`, el archivo que lee la web, **todas las fechas aceptadas**, acumuladas. Una fecha está aceptada si su `audit` no tiene errores y se hizo sobre ese mismo archivo. Si nada cambia, no reescribe el archivo (D-022) |
| `pnpm run pipeline --date=2026-11-24 --max-budget=70000` | Todo lo anterior, en orden; se detiene en el primer paso que falle (por ejemplo, si faltan juicios o análisis de los agentes) |
| `pnpm run daily --max-budget=70000` | Actualización diaria, la que ejecuta el cron de GitHub Actions (véase «Actualización diaria automática»). Procesa ayer y los días que falten, pide a Claude los juicios solo si hay candidatas, publica con `merge` y escribe `data/processed/daily-status.json`. Opciones: `--date=…` (una fecha concreta), `--max-dates=N` y `--no-ai` |
| `pnpm run blocked-sources --date=…` | Licitaciones de las fuentes que bloquean el acceso automático, obtenidas por la vía que dejan abierta. Euskadi va por su API oficial; Comunidad de Madrid, Castilla y León, Canarias y Aragón, por la Plataforma de Contratación, donde publican. Incluye también los documentos que el pipeline no pudo obtener. Cada fila lleva su enlace y lo que hizo el pipeline con ella, y cada fuente sus enlaces para revisarla a mano → `data/exports/<fecha>/fuentes-bloqueadas.md` y `blocked-sources.csv`. `--offline` usa solo la caché |
| `pnpm run review-capture --date=… --file=…` | Coteja el JSON descargado desde la consola del navegador con la extracción local de la fecha. [Enlaces y guía de captura manual](docs/captura-manual.md) |
| `pnpm run source-check --date=… [--max-budget=70000]` | Consulta el RSS de Galicia, la API de Euskadi y los menores con ofertas de Andalucía. Guarda el cruce con las extracciones locales en `data/processed/<fecha>/source-check.json`. Actions consulta estas fuentes antes de Gemini. El modo manual `sources_only` las consulta por separado. |
| `pnpm run dev` / `pnpm run build` / `pnpm run preview` | Web Astro: servidor de desarrollo, compilación estática en `dist/` y vista previa de lo compilado (véase «Ver la web») |
| `pnpm test` | Tests con `node:test` (`tests/**/*.test.ts`) |
| `pnpm run typecheck` | `tsc --noEmit` + `astro check` |

Detalles:
- Las opciones van **siempre** con la forma `--clave=valor`, justo después del nombre del comando: pnpm las reenvía tal cual (un `--` intermedio se ignora, así que `pnpm run scrape -- --date=…` también vale). Usa siempre `pnpm run <comando>`: `pnpm audit` a secas es la auditoría de dependencias de pnpm, no el comando `audit` del pipeline. `--date` exige una fecha real `AAAA-MM-DD`. `--max-budget` solo admite cifras (`70000` o `69999.99`); `70.000` se rechaza por ambiguo.
- Ayuda: `pnpm run scrape --help` (cada comando tiene la suya). `pnpm run pipeline --help` imprime la ayuda general.
- `--max-budget` solo lo usa `scrape`; el resto de comandos lo aceptan y lo ignoran. Otras opciones por comando: `scrape` admite `--source=auto|http|zip`, `--feeds=643,1044,1143`, `--max-pages=N` y `--offline`; `classify` y `analyze`, `--accept-drafts`; `download-documents`, `--include-pending` y `--keys=k1,k2`; `analyze`, `--keys=k1,k2`; `audit`, `--no-links` (omite la comprobación de enlaces, el único paso que usa la red). `pipeline` acepta las opciones de cualquier paso y da a cada uno solo las suyas (por ejemplo, `--offline` llega solo a `scrape` y `--keys` a `download-documents` y `analyze`); una opción que no acepta ningún paso sale con código 64 antes de ejecutar nada. Las listas de opciones de cada comando están en un único sitio, `scraper/lib/flags.ts`.
- **Orden del pipeline:** `scrape → classify → download-documents → analyze → export → audit → merge` (D-008, D-022). `export` va antes que `audit` porque `audit` comprueba el dataset ya exportado contra el contrato y contra los originales guardados en disco, y `merge` solo publica lo que `audit` ha aceptado.
- Los comandos están pensados para repetirse: las peticiones usan una caché en disco por URL, los originales se guardan con su hash y `classify`, `analyze` y `export` regeneran sus salidas de forma determinista a partir de lo ya guardado. Comprobado el 29/11: `scrape --offline` reproduce los mismos 23.225 registros, y `analyze`, `export` y `audit` dan el mismo resultado al repetirlos (T-15.2).
- Códigos de salida: `0` correcto · `1` error · `2` no implementado todavía · `64` uso incorrecto · `130` interrumpido.

## Ver la web

```bash
pnpm run dev       # servidor de desarrollo con recarga (por defecto en http://localhost:4321)
pnpm run build     # compilación estática en dist/ (falla si el dataset no cumple el contrato)
pnpm run preview   # sirve dist/ para comprobar la versión compilada
```

La web es una sola página que lee el dataset **al compilar**: `data/processed/tenders.json`, o el archivo que indique la variable de entorno `IMPULSAX_DATA` (ruta relativa a la carpeta del proyecto). Si el archivo no existe, muestra un estado vacío honesto en lugar de datos ficticios. Tras regenerar los datos con el pipeline hay que volver a ejecutar `pnpm run build`.

## Arquitectura del pipeline

```
fuentes oficiales (PLACSP: ATOM/CODICE, ZIP mensuales; TED como contraste)
   │  scraper/  (scrape)        → data/raw/ (originales intactos, con sha256)
   │                            → data/processed/<fecha>/scrape-*.json (candidatos, revisión, descartados con motivo, auditoría)
   ▼
analyzer/  (classify → download-documents → analyze)
   │  clasificación · pliegos en data/documents/ · texto y tablas (PyMuPDF) · bloques · dificultad
   ▼
export → data/processed/<fecha>/tenders.json (validado con src/lib/schema.ts) → audit (calidad)
   ▼
merge → data/processed/tenders.json (todas las fechas aceptadas, acumuladas)
   ▼
web Astro (src/) lee tenders.json al compilar → dist/ (HTML estático)
```

Piezas comunes (`scraper/lib/`):
- `http.ts`: cliente HTTP con el User-Agent de navegador (el WAF de contrataciondelestado.es rechaza el de curl/Node), hasta 3 peticiones simultáneas por host y 400 ms entre arranques, 60 s de timeout y 5 reintentos con espera exponencial y jitter (respeta `Retry-After`). Tiene caché en disco con clave sha256 de la URL: modo `immutable` (páginas históricas, PDF, ZIP), `revalidate` (cabecera del feed, con `If-None-Match`/`If-Modified-Since` → 304) y `no-store`. Admite `Range`, valida el content-type y los primeros bytes (PDF, ZIP, XML) y registra cada petición en SQLite.
- `db.ts`: SQLite (`node:sqlite`) en `data/database.sqlite` con migraciones. Tablas `runs`, `http_cache`, `http_requests`, `checkpoints`, `errors`, `feed_pages` y `entries`.
- `log.ts`: logs JSONL en `logs/`, más salida legible por consola.
- `args.ts`, `dates.ts` (Europe/Madrid con `Intl`, sin dependencias), `fs.ts` (escrituras atómicas y sha256).
- `scraper/config.ts`: User-Agent (definido en un único sitio), límites y rutas.

### Análisis con IA

En el flujo local original (SPEC §13 y D-009), la revisión semántica y el análisis de los pliegos los hacen **agentes de Claude Code** (un ejecutor, Haiku, escribe el borrador; un supervisor, Sonnet, lo verifica contra la fuente y escribe la versión final) y se **persisten como datos estructurados**. Cada agente escribe un archivo JSON por expediente; `classify` y `analyze` los validan y los fusionan de forma determinista e idempotente. Barreras contra invenciones: cada cita debe aparecer literalmente en el registro oficial (clasificación) o en la página indicada del texto extraído (análisis), y los campos calculados (suma de puntos, dificultad técnica, administrativa y global) los recalcula el pipeline, no el agente. Lo que sale de la IA se marca como generado por IA en la web. Archivos:

- Revisión semántica: `data/processed/<fecha>/ai/classification-draft/<key>.json` (ejecutor, Haiku) y `ai/classification/<key>.json` (supervisor, Sonnet). Las citas de evidencia deben aparecer literalmente en el título, el objeto, un lote o la etiqueta CPV.
- Análisis de pliegos: `ai/analysis-draft/<key>.json` y `ai/analysis/<key>.json`, con los bloques del contrato. Cada cita con `doc_id` debe aparecer en la página indicada del texto extraído. Guía: `docs/analysis-guide.md`.
- La web no necesita ninguna API: lee el JSON ya validado.
- En la actualización diaria, esos mismos archivos los escribe la API de Gemini (D-023): un modelo hace los borradores y otro los verifica. `classify` y `analyze` los validan igual (véase «Actualización diaria automática»).

### Actualización diaria automática

El workflow `.github/workflows/daily-update.yml` se ejecuta **todos los días a las 08:00, hora peninsular** (`cron: '0 8 * * *'` con `timezone: Europe/Madrid`, de modo que el cambio de hora no afecta). También se puede lanzar a mano desde *Actions → Actualización diaria de licitaciones → Run workflow*, con una fecha concreta si se quiere. Ejecuta `pnpm run daily --max-budget=70000`:

1. **Qué fechas.** Ayer, que a las 08:00 ya está completo, y los días que hayan quedado pendientes: como mucho 3 por ejecución y 10 días hacia atrás, desde el 25/11/2026. Si no queda ninguna, termina sin descargar nada.
2. **Por cada fecha:** `scrape → classify → download-documents → analyze → export → audit`. Si ninguna licitación pasa el filtro amplio, no se llama a la IA y la fecha acaba como «sin licitaciones nuevas».
3. **IA, solo si hace falta.** Si `classify` o `analyze` se detienen porque faltan juicios, el pipeline llama a la API de Gemini (`scraper/daily/gemini-tasks.ts`, prompts en `scraper/daily/prompts/gemini-*.md`):
   - un modelo hace los borradores (por defecto `gemini-3.5-flash-lite`) y otro los verifica contra el registro o los pliegos (por defecto `gemini-3.8-flash`);
   - Gemini no tiene herramientas: solo devuelve JSON. El pipeline lo valida con las mismas comprobaciones que `classify` y `analyze` (esquema, citas literales en su página, `doc_id`) y le devuelve los problemas hasta dos veces;
   - solo se guardan las respuestas válidas, en los archivos de IA de esa fecha, con un informe en `docs/agent-reports/daily/`;
   - los PDF sin capa de texto se adjuntan tal cual. Lo que se lea en ellos se cita con `section`, sin `quote`.

   En local se puede usar Claude Code en su lugar con `--ai-provider=claude`.

   Después, el workflow rechaza cualquier cambio fuera de los datos de las fechas procesadas.
4. **Publicar.** `merge` publica solo las fechas que pasan `audit`. El commit a `master` dispara el despliegue de Cloudflare Pages. Se versionan los JSON de la fecha, pero no el texto extraído ni las páginas renderizadas, que son regenerables.
5. **Si una fecha falla**, por ejemplo porque una fuente no responde o la IA no termina, no se publica. Se reintenta en la siguiente ejecución, el job sale en rojo y GitHub avisa por correo.

La cabecera de la web muestra el estado, leído de `data/processed/daily-status.json` al compilar. Indica:
- que la actualización está activa;
- la última revisión, con las licitaciones nuevas o «sin licitaciones nuevas»;
- si hubo incidencias.

Las estadísticas y la metodología indican las fechas cubiertas.

**Credenciales.** En GitHub, *Settings → Secrets and variables → Actions*, hace falta el secreto `GEMINI_API_KEY`, la clave de la API de Gemini que se crea en Google AI Studio (*Get API key*). Hay dos variables opcionales para cambiar de modelo sin tocar el código: `GEMINI_DRAFT_MODEL` y `GEMINI_VERIFY_MODEL`. Antes de procesar nada, el pipeline comprueba que la clave funciona y que los dos modelos existen.

Sin el secreto, el job se detiene al principio con un error que lo explica y no toca nada. La web sigue mostrando la última revisión real y GitHub avisa por correo. En local, `pnpm run daily --no-ai` hace todo lo que no necesita IA y marca como fallidas las fechas que sí la necesitan.

### Contrato de datos

`src/lib/schema.ts` (Zod) es el **contrato único** entre el pipeline y la web. Define `Sourced<T>` (valor, estado, origen y procedencia), `Tender` (datos básicos, qué piden, cuánto pagan, baremo, cierre, solvencia, dificultad, documentos, verificación y flags de revisión) y `Dataset` (meta, auditoría, `tenders`, `review` y la ruta del registro de descartados). Los objetos son estrictos: una clave desconocida es un error. Los documentos se tipifican (`PCAP`, `PPT`, `MEMORIA`, `ANEXO`…, D-017) y `basic.document_naming` recoge cómo nombran los pliegos el procedimiento o el tipo de contrato cuando difieren del registro oficial (D-018). Además, la validación comprueba invariantes como estas:
- un dato `verified` tiene valor y fuente;
- la suma de puntos del baremo se compara con el total que declara el pliego (no se presupone 100);
- la dificultad global coincide con la media ponderada (30/20/15/15/10/10) de `computeGlobalDifficulty`;
- todo expediente seleccionado se publicó en la fecha analizada (en el dataset acumulado, en una de las `meta.analysis_dates`) y su presupuesto sin IVA es estrictamente inferior al límite.

`DailyStatusSchema` define `data/processed/daily-status.json`, el estado de la actualización diaria que lee la cabecera.

La taxonomía (categorías, subcategorías y vocabularios con sus etiquetas en español) está en `src/lib/taxonomy.ts`. `src/lib/data.ts` carga el dataset. Si no existe, devuelve `null` y la web muestra un estado vacío honesto. Si existe pero no cumple el contrato, el build falla con la lista de campos erróneos.

## Estructura del repositorio

```
src/        web Astro (pages, components, layouts, styles, scripts) y src/lib (contrato, taxonomía, carga de datos)
scraper/    extractor y comandos: config.ts, main.ts, scrape.ts, documents.ts, export.ts, audit.ts, lib/ (http, db, log, args, dates, fs), sources/, parsers/, filters/
analyzer/   pdf/ (PyMuPDF), text/ (extracción), classification/ (classify), analysis/ (analyze); la dificultad se calcula en src/lib/schema.ts
data/       reference/ (CPV y palabras clave, versionado) · raw/ y documents/ (originales, no versionados)
            processed/ (salidas; tenders.json sí se versiona) · exports/<fecha>/ (tenders.json, tenders.csv, discarded.csv) · database.sqlite (no versionada)
tests/      lib/ (contrato y utilidades), scraper/, web/, fixtures/
docs/       investigación de fuentes, guía de análisis (analysis-guide.md) e informes de los agentes (docs/agent-reports/)
QUALITY_REPORT.md, SOURCES.md, PROGRESS.md, SPEC.md   calidad, fuentes, estado y decisiones, enunciado
logs/       logs JSONL (no versionados)
```

Cambios respecto a la estructura orientativa del enunciado: no hay carpeta `agents/`, porque los agentes se orquestan con Workflows y sus informes van en `docs/agent-reports/`. Se añaden `scraper/lib/` (utilidades comunes), `data/reference/` (listas de referencia versionadas) y `docs/`.

## Despliegue en Cloudflare Pages

La web es un sitio **estático**: no necesita servidor, adaptador ni claves (`astro.config.mjs` usa `output: 'static'`).

Antes de desplegar, genera y comprueba los datos en local (`pnpm run pipeline --date=… --max-budget=…`) y deja `data/processed/tenders.json` y `data/processed/daily-status.json` en el repositorio. Son los únicos archivos de datos que necesita el build, y el `.gitignore` no los excluye. La web no necesita ninguna clave. La actualización diaria sí necesita un secreto en GitHub (véase «Actualización diaria automática»).

### Integración con Git (la que está en uso)

El proyecto `impulsax-licitaciones` de Cloudflare Pages está conectado al repositorio de GitHub. Cada push a `master` compila y publica en producción (<https://impulsax-licitaciones.pages.dev>). Cualquier otra rama genera una vista previa. Configuración:

- Rama de producción: `master`.
- Comando de build: `pnpm run build`. Directorio de salida: `dist`.
- Variable de entorno `PNPM_VERSION=10.32.1`, en producción y en vista previa. La imagen de build v3 trae pnpm 10.11.1 y no lee la versión del lockfile ([documentación](https://developers.cloudflare.com/pages/configuration/build-image/)).
- Node: lo toma del archivo `.node-version` (24.11.1). La imagen v3 trae Node 22 por defecto y el proyecto exige Node 24.11 o superior.
- Opcional: `IMPULSAX_DATA` con otra ruta del dataset, relativa a la raíz del repositorio.

### Despliegue manual con wrangler (alternativa)

```bash
pnpm dlx wrangler@4.162.0 login   # solo la primera vez: abre el navegador para autorizar
pnpm run deploy                   # compila con pnpm en local y sube dist/
```

`pnpm run deploy` ejecuta `pnpm run build` y sube `dist/` al mismo proyecto, en la rama `master`, con wrangler 4.162.0. Se ejecuta con `pnpm dlx`, así que wrangler no se añade como dependencia. Cloudflare admite despliegues manuales en un proyecto conectado a Git ([documentación](https://developers.cloudflare.com/pages/get-started/direct-upload/)).

Vale cualquier hosting estático equivalente (Netlify, GitHub Pages, un bucket S3…): basta con publicar `dist/`.
