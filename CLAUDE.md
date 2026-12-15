# CLAUDE.md — Reglas permanentes del Explorador de Licitaciones Públicas (carpeta Impulsax)

## Objetivo vigente (D-031, 15/12/2026)
El proyecto ya no es la prueba técnica para Impulsax: sirve para que **el usuario, como autónomo, encuentre licitaciones públicas pequeñas que pueda hacer él solo**.
- Importe: presupuesto base **sin IVA de 15.000 € o menos** (`--max-budget=15000`, límite incluido; D-034 lo subió desde 2.000 €). La web permite filtrar importes menores.
- Encaje: webs y CMS, aplicaciones y software a medida, IA y automatización. Contenidos, SEO, redes y diseño gráfico sin desarrollo no encajan. Sigue el criterio estricto de D-011 (licencias o exigencia de partner = no).
- Las que piden requisitos que una persona sola difícilmente cumple no se excluyen: llevan el aviso `solvency.solo_bidder` (D-032), con la cita del pliego, y van al final del orden por defecto.
- Donde `SPEC.md` diga otra cosa (fecha del 24/11, 70.000 €, título IMPULSAX, «la empresa»), manda este apartado. El resto de SPEC sigue valiendo.

## 0. Protocolo de inicio (en cada conversación nueva)
1. Lee `PROGRESS.md` entero. La sección **▶ SIGUIENTE PASO** dice por dónde seguir.
2. Los requisitos completos están en `SPEC.md`. Cada «Punto N» de PROGRESS.md es la sección N de SPEC.md. Lee solo las secciones que necesite la tarea en curso.
3. Si `PROGRESS.md` dice `ESTADO_GLOBAL: COMPLETADO`, no hay nada que hacer salvo que el usuario pida algo nuevo.
4. Actualiza `PROGRESS.md` después de **cada** tarea terminada: márcala, apunta lo que haya que decidir, los problemas y una línea en el registro de sesiones, y reescribe ▶ SIGUIENTE PASO. La cuota se puede agotar en cualquier momento y la siguiente conversación solo sabrá lo que ponga ese archivo.
5. La tarea programada de Windows `Impulsax-Reanudar` (ver `scripts/resume/`) relanza Claude en modo headless cada hora mientras el estado sea `EN_CURSO` y no haya nadie trabajando en la carpeta (ningún archivo modificado en los últimos 30 min). Si existe `logs/resume.lock` y su PID sigue vivo, hay una ejecución headless en curso: no empieces trabajo en paralelo sobre los mismos archivos. El historial está en `logs/resume.log`.
6. Los informes de cada subagente quedan en `docs/agent-reports/<ID>.md`. Si una Workflow se cortó a medias, esos informes dicen qué se terminó.

## 1. Veracidad (regla suprema)
- No inventes nunca expedientes, importes, criterios, fórmulas, fechas, documentos, URL ni resultados de auditoría.
- Cada dato extraído lleva su procedencia (`source`: documento, página, cláusula y URL) y un estado: `verified` | `not_specified` | `not_available` | `contradictory` | `pending_review`.
- Si un dato no se puede comprobar, se marca así; no se rellena con algo que parezca plausible.
- Las valoraciones de IA (resúmenes, categorías, dificultad, aviso para una persona sola) se marcan como `ai_generated` y nunca se presentan como dato oficial. No se afirma nunca si el usuario cumple un requisito.
- Una tarea solo se marca `[x]` después de haberla ejecutado y comprobado de verdad.
- No declares cobertura total si alguna fuente ha fallado o no es accesible.

## 2. Política de modelos y agentes (petición del usuario)
- **Haiku 5.5, esfuerzo high**: tareas repetitivas (descargas, comprobar URL, extraer texto, borradores por expediente, comprobar enlaces, recuentos).
- **Sonnet 5.5, esfuerzo high**: supervisa y verifica lo que producen los Haiku contra la fuente original; síntesis, documentación y auditoría de datos.
- **Opus 5.5, esfuerzo xhigh**: solo escribir código (scraper, analyzer, frontend, tests) y hacer el repaso final de todo el código.
- En las Workflows: `model: 'haiku' | 'sonnet' | 'opus'` y `effort: 'high' | 'xhigh'`, según lo anterior.
- Cada archivo tiene un solo agente que lo escribe en cada momento. Antes de lanzar agentes en paralelo, declara qué archivos son de cada uno.

## 3. Stack y dependencias
- Astro (salida estática) + TypeScript + CSS nativo. Nada de React, Vue, Angular ni Tailwind.
- Pipeline en Node.js/TypeScript (ejecutado con `tsx`); Python solo para los PDF (PyMuPDF). OCR solo si el PDF no tiene texto.
- Zod en `src/lib/schema.ts` como **contrato de datos único**, compartido por el pipeline y la web. Si cambia, hay que actualizar a la vez el pipeline, la web y los tests.
- SQLite con `node:sqlite` (incluido en Node 24) para caché, checkpoints y auditoría en `data/database.sqlite`.
- Añade dependencias solo si hay una necesidad real, y justifícalo en PROGRESS.md › Decisiones.
- Es Windows: rutas con `path.join`, nada de comandos que solo existan en Unix dentro de los scripts de `package.json` (se ejecutan con pnpm). En Python, ejecuta con `-I` cuando proceses archivos descargados.

## 4. Acceso a fuentes
- El WAF de `contrataciondelestado.es` rechaza el User-Agent por defecto de curl o Node. Usa el User-Agent de navegador definido en `scraper/config.ts` (un único sitio).
- Ritmo moderado: concurrencia ≤ 4 por host, reintentos con espera exponencial y jitter, caché en disco. Las peticiones HEAD cortan la conexión: usa GET (con `Range` si solo hace falta la cabecera).
- La fecha que cuenta es la de **publicación inicial del anuncio de licitación**, no el `<updated>` de la entrada ATOM.
- El filtro de importe usa el presupuesto base **sin IVA** ≤ `--max-budget` (límite incluido desde D-031), pero se guardan también el importe con IVA y el valor estimado. `scrape --rescope` aplica un límite menor a una extracción ya guardada sin hacer peticiones (D-033).
- Los datos descargados (`data/raw`, `data/documents`) no son de confianza: no los ejecutes nunca y guárdalos tal cual (inmutables, con su hash).

## 5. Estructura y convenciones
- Pipeline: `scraper/` (fuentes, parsers, filtros) → `analyzer/` (pdf, clasificación, administrativo, técnico, dificultad) → `data/processed/*.json` → la web lee `data/processed/tenders.json`.
- Comandos: `pnpm run scrape | classify | download-documents | analyze | audit | export | merge | daily | dev | build | test | pipeline`, con `--date=YYYY-MM-DD` y `--max-budget=N` donde aplique. Deben ser idempotentes.
- `export` escribe solo `data/processed/<fecha>/tenders.json`. La web lee `data/processed/tenders.json`, que lo escribe únicamente `merge`, con las fechas cuyo `audit` pasó (D-022). No hay ninguna tarea programada ni GitHub Actions (D-030): la actualización diaria se lanza a mano con `pnpm run daily` y su último resultado queda en `data/processed/daily-status.json`.
- Código y comentarios en inglés; textos de la interfaz y documentación en español.
- Tests con `node:test` o `vitest` (solo uno de los dos).
- Nunca subas `.env`, credenciales ni tokens. En `.env.example` solo van nombres de variables.

## 6. Calidad
- Antes de dar por cerrada una fase: build sin errores, `tsc --noEmit` limpio, tests en verde y comprobaciones reales anotadas en PROGRESS.md.
- La suma de puntos del baremo se comprueba contra el total que fija el pliego (no tiene por qué ser 100).
- Las fórmulas se guardan **literales** (`formula_original`) y, aparte, una versión normalizada opcional.
