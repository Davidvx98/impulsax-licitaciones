# PROGRESS — Explorador de Licitaciones Públicas (antes Impulsax)

<!-- Las líneas ESTADO_GLOBAL y FASE_ACTUAL las lee scripts/resume/resume-claude.ps1. No cambies su formato. -->
ESTADO_GLOBAL: COMPLETADO
FASE_ACTUAL: 11

> **Instrucciones para cualquier conversación nueva (humana o automática):**
> 1. Lee `CLAUDE.md` (reglas) y este archivo entero. Los requisitos completos están en `SPEC.md` (punto = sección del enunciado).
> 2. Continúa por **▶ SIGUIENTE PASO**. No repitas tareas marcadas `[x]` salvo que el registro de problemas diga que hay que rehacerlas.
> 3. Al terminar cada tarea: márcala, añade una línea al **Registro de sesiones** y actualiza **▶ SIGUIENTE PASO**. Hazlo a menudo: la cuota se puede agotar en cualquier momento.
> 4. Leyenda: `[ ]` pendiente · `[~]` en curso o parcial · `[x]` hecho **y comprobado** · `[!]` bloqueado (ver problemas).
> 5. Cuando todo esté `[x]` y el informe de calidad exista, cambia `ESTADO_GLOBAL: EN_CURSO` por `ESTADO_GLOBAL: COMPLETADO`. Eso detiene la tarea automática de reanudación.

---

## ▶ SIGUIENTE PASO

**15/12/2026 · Petición del usuario:** «Elimina el actions del repo y de la carpeta, no lo vamos a usar, y cambia el destino de esto a proyectos más pequeños […] para mi persona y ya no para una empresa».
- [x] **D-030 · Fuera GitHub Actions.** Workflow desactivado en GitHub (`gh workflow disable`, sin ejecuciones en curso) y `.github/workflows/daily-update.yml` borrado. `pnpm run daily` sigue como comando local. Se quitan el panel «Actualización automática diaria · 08:00» de la cabecera y el código que solo servía al job. Verificado: typecheck 0/0/0, 333/333 tests y build sin el panel.
- [x] **D-031 · Nuevo objetivo.** El proyecto busca licitaciones de **2.000 € o menos sin IVA** (límite incluido) que el usuario pueda hacer **él solo, como autónomo**: webs y CMS, aplicaciones y software a medida, IA y automatización. Contenidos, SEO, redes y diseño gráfico sin desarrollo no encajan. La web pasa a llamarse «Explorador de Licitaciones Públicas». CLAUDE.md › «Objetivo vigente» y una nota al principio de SPEC.md lo recogen.
- [x] **D-032 · Aviso «Difícil para una persona sola».** Es una valoración de IA con la cita literal del pliego (`solvency.solo_bidder`). Aparece en la tarjeta y en «Solvencia y requisitos», y esas licitaciones van al final del orden por defecto. No se excluyen.
- [x] **D-033 · `scrape --rescope` y datos a 2.000 €.** Las 19 fechas extraídas se volvieron a filtrar sin peticiones. El 11, 13 y 14/12 se extrajeron de nuevo. `merge` publica 15 fechas (24/11, 28–29/11 y 03–14/12): **1 seleccionada** y 16 excluidas.
  - **La seleccionada es Enwesa Operaciones (Cantabria), `51/2026`, «Servicio Mantenimiento Pagina Web».** Presupuesto: 1.750 € sin IVA y 2.117,50 € con IVA, para 6 meses. Cierre: **21/12/2026 a las 11:00**. Valoración IA: «difícil para una persona sola». El PCAP (pág. 3) exige la certificación ISO 15504 SPICE «o equivalente» y un volumen de negocios de 2.625 € en uno de los tres últimos ejercicios. [Expediente oficial](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=Dd%2F5rywWxkycTfjQf3USOg%3D%3D)
  - Verificado: typecheck 0/0/0, 341/341 tests y build OK. En Chrome emulado por CDP no hay desbordamiento horizontal a 320, 390, 768 ni 1440 px. Audit sin errores en las 15 fechas publicadas.
  - Subido a `master` en 754e4eb tras la confirmación del usuario. Cloudflare Pages lo despliega.

**15/12/2026 · Segunda petición:** «Sube el límite, pero para mi primera vez no creo que me la den a un autónomo un contrato de 15k, ¿no?».
- [x] **D-034 · Límite de 15.000 €.** El nuevo límite es el tope del contrato menor de servicios. En la web se puede filtrar por un importe máximo menor.
  - Extracción nueva de las 21 fechas, del 24/11 al 14/12. Ya no servían ni `--rescope` (solo baja el límite) ni `--offline` (la cabecera en caché es de hoy).
  - Juicios de IA, siempre con borrador de Haiku y verificación de Sonnet:
    - 93 clasificaciones: Sonnet verificó 43 borradores de Haiku y 50 antiguos de Gemini.
    - 8 análisis nuevos de licitaciones con plazo abierto.
    - 7 avisos para una persona sola en análisis que ya existían.
  - El principal aplicó D-011 a dos expedientes (21087762 y 21038408): exclusividad del fabricante y exigencia de partner. La decisión de la UME se aplicó también al 30/11, al 02/12 y al 03/12, con el registro idéntico.
  - Detalle en el [informe de juicios de IA](docs/agent-reports/D034-2026-12-15.md).
  - `merge` publica las 21 fechas: **7 seleccionadas (5 abiertas), 25 en revisión y 168 excluidas**. Las 21 pasan `audit` sin errores y todos los enlaces responden.
  - **Abiertas:**
    - **Instituto Insular de Deportes de Gran Canaria**: soporte, mantenimiento y mejora de la web. 10.036,95 € sin IGIC; cierre el 28/12 a las 12:00, con la zona pendiente (órgano en Canarias). **Viable para una persona sola** (IA).
    - **CAAM (Las Palmas)**: CRM, 3.000 € sin IGIC; cierre el 21/12 a las 23:59, hora peninsular. Difícil: volumen de negocios de 3.000 € sin otro medio de acreditarlo.
    - **Onil**: plataforma de comunicación ciudadana, 3.262,99 € al año; cierre el 04/01 a las 13:00. Difícil: volumen de negocios de 9.788,97 €.
    - **Enwesa**: mantenimiento web, 1.750 €; cierre el 21/12 a las 11:00. Difícil: ISO 15504.
    - **Málaga**: soporte técnico del software de control horario WCRONOS, 11.200 €; cierre el 28/12 a las 13:00. Difícil: el software es propietario y las actualizaciones solo las da su titular. El pliego no exige ser fabricante, así que D-011 no se aplica y se mantiene `yes` con el aviso.
  - Las que cerraron antes del 15/12 se publican con los datos del XML y los análisis que ya existían. No se hicieron análisis nuevos para ellas, y su aviso sale como «sin valorar».
  - **WAF:** entre las 01:55 y ~02:10 PLACSP bloqueó nuestra IP, también en el feed. Se paró y se comprobó cada 5 minutos con una única petición. Las descargas se reanudaron con pausas y terminaron sin errores, salvo un documento que no está disponible en origen (24/11).

**Siguiente, en este orden:**
1. Preguntar al usuario si sube D-034 a GitHub, lo que despliega la web.
2. Revisar cada día con `pnpm run daily --max-budget=15000 --ai-provider=claude` (o `gemini` con `GEMINI_API_KEY` en el entorno), seguido de `pnpm run build`. El análisis de las nuevas que encajen incluye el aviso para una persona sola.
3. P-009: el feed 1044 no publica nada desde el 09/12. Vigilarlo y usar `source-check` y `blocked-sources` para las plataformas autonómicas.
4. Opcional: analizar las seleccionadas o en revisión ya cerradas (P-010), solo si interesa como histórico.

---

**Historial anterior al 15/12 (objetivo de 70.000 €, ya sustituido):**

- [x] **D-029 · Tema oscuro por defecto.** El interruptor sol/luna está bajo los filtros y ya no está en la cabecera. Verificado en Chrome, con TypeScript, las 333 pruebas y la compilación. Pendiente de commit.
- [x] **Gemini · Reanudar desde los borradores guardados.** Si falla la verificación, la siguiente pasada comprueba los borradores contra el registro o los pliegos vigentes y pide a Gemini solo los que falten o sean inválidos. Se sigue exigiendo verificación para completar el expediente. Verificado con 332 pruebas, TypeScript y compilación.
- [~] **Pasada completa del 30/11.** La [ejecución manual con Gemini](https://github.com/Davidvx98/impulsax-licitaciones/actions/runs/46431413217) procesa las fechas pendientes del 25 al 27/11. Su resultado queda en GitHub Actions y en `data/processed/daily-status.json`. La ejecución se lanzó antes de la corrección de reanudación.

- [x] **D-028 · Fuentes complementarias en el cron.** `source-check` consulta Galicia (RSS 0252), Euskadi (API oficial) y Andalucía (menores publicados con plazo de ofertas) antes de Gemini. Guarda el informe por fecha en `data/processed/<fecha>/source-check.json`. GitHub Actions ofrece `sources_only` para ejecutarlo independientemente. Aena y Correos ya estaban en PLACSP en el contraste realizado.
  - **Pasada 24–30/11:** dos expedientes andaluces con señal TIC. Parque de las Ciencias, `CONTR 2026 0000398725`, es diseño e impresión y queda fuera. RTVA, `CONTR 2026 0000404035`, asciende a 14.900 € sin IVA y cierra el 10/12 a las 10:00. La memoria, págs. 2 y 7, confirma que puede incluir desarrollo, integración y validación de IA bajo encargo. RTVA reserva la puesta en producción a su personal y no garantiza un mínimo de encargos. Se conserva para revisión como contrato menor. [Anuncio](https://www.juntadeandalucia.es/haciendayadministracionpublica/apl/pdc_sirec_documentacion/rest/descargar/anuncio/963371) · [Memoria oficial](https://www.juntadeandalucia.es/haciendayadministracionpublica/apl/pdc_sirec_documentacion/rest/descargar/documento/446819)
  - **Cron en GitHub:** estaba activo. Solo constaban dos ejecuciones manuales. Una dejó la clasificación incompleta por 429 y errores de red. La otra terminó la fase diaria, pero el rebase encontró conflictos de datos al publicar sobre una revisión antigua. Las ejecuciones en cola ahora parten de `master` al arrancar.

- [x] **Segunda revisión de fuentes públicas (30/11).** El directorio oficial confirma PLACSP como punto central del sector público estatal. Aena y Correos tienen listados propios. Constan en 643 los siete expedientes de menor cuantía de Aena anteriores al 30/11 visibles en su listado y los dos contrastados de Correos. En Galicia se descargaron los RSS 0252 y 0288. En 0252, 32 de 35 publicaciones del 24 al 29/11 coinciden con 1044. Las tres adicionales de la muestra quedan fuera del objeto de la prueba. Andalucía mantiene un portal separado y publica documentación de menores con petición de ofertas. Detalles y enlaces en [SOURCES.md](SOURCES.md). El cron sigue usando 643, 1044 y 1143.

**30/11/2026 · Continuación en Codex con Luna y Terra.** La petición final de «Fuentes públicas de licitaciones» pedía un script para pegar en la consola y guardar lo que el usuario encuentre al navegar a mano.
- [x] D-027. [Script de consola](scripts/capturar-licitaciones.js), [enlaces e instrucciones](docs/captura-manual.md) y comando `review-capture`. Captura el listado o ficha de Madrid, una ficha de PLACSP o el texto seleccionado en otras páginas. El cotejo guarda un informe local para revisar candidatos y enlaces.
- [x] Contraste de RV-S y RV2 incorporado a [SOURCES.md](SOURCES.md). La captura depende de que el portal muestre resultados en el navegador. Para incorporar expedientes nuevos o revisar los pliegos de FIIBAP y CACV, hacen falta las capturas o los PDF que se encuentren.
- [x] El [orden rápido de captura](docs/captura-manual.md#orden-rápido-de-captura) agrupa los documentos por ficha. El usuario guarda los archivos pendientes de revisión en `data/exports/manual/`.
- [x] **Revisión de la entrega manual del 30/11.** Se leyeron seis JSON, 50 ATOM y un XLSX. Los dos listados de Madrid contienen las mismas diez filas, todas cotejadas por URL con 1044. Dos se publicaron inicialmente el 24/11 y son suministros. El XLSX solo tiene encabezados.
  - 49 ATOM coinciden byte a byte con el ZIP de 1044 ya en caché. La página viva, actualizada el 30/11 a las 03:00, trae 39 versiones adicionales, entre ellas 17 anuncios iniciales del 29/11 ausentes de la extracción local por ID. El 30/11 todavía no aparece como fecha de publicación inicial en esas 39 versiones. El detalle del cruce queda en `data/raw/capturas-manuales/2026-11-30/1044-delta.json`.
  - Solo `placsp-1044-21025722` (Mollerussa, `1403-217-2024.v2`, 9.375 € sin IVA, plazo 14/12) supera el filtro amplio de los 17. Los dos pliegos se obtuvieron de los enlaces del XML. El PPT, págs. 1–2, pide una solución SaaS con implantación, integración y hardware. El PCAP, pág. 31, pide cotizar la cuota anual de licencia y mantenimiento. Conforme a D-011, la evaluación recomienda excluirla por suministro de un producto con licencia. [Anuncio oficial](https://contractaciopublica.cat/ca/detall-publicacio/e8620849-3f50-42af-a284-02f8ad3c728e/300954669)
  - Las tres capturas de expedientes pendientes corresponden a fichas conocidas. FIIBAP muestra tres enlaces de «Rectificación de Pliego». Los tres devolvieron HTML breve en el intento de lectura. El informe de necesidad de CACV y los dos anexos de clubes de lectura no se identificaron entre los enlaces de las capturas. La entrega no contenía PDF de esos expedientes.
- [x] **Limpieza de la entrega manual.** Los 57 archivos ya revisados se archivaron en `data/raw/capturas-manuales/2026-11-30/archivos-revisados/`. Se verificó su SHA-256 antes y después. La carpeta de entrada queda preparada para la próxima entrega y Git ignora su contenido. La revisión no aporta nuevas licitaciones elegibles.

**30/11/2026 10:30 · Sesión 9, tercera petición** («ponme de las bloqueadas un script para conseguir las licitaciones y su URL, y el enlace de cada una para entrar y extraerlo a mano»).
- [x] **`pnpm run blocked-sources --date=… [--max-budget=N] [--offline]`** (`scraper/blocked-sources.ts`, D-026). Saca las licitaciones de las fuentes bloqueadas por la vía legítima que deja abierta cada una, sin rastrear portales bloqueados ni saltarse protecciones:
  - **Euskadi:** API oficial `api.euskadi.eus/procurements`, ordenada por `firstPublicationDate`, porque su filtro de fecha se aplica a la última publicación.
  - **Comunidad de Madrid:** registros de 1044 cuyo enlace es `contratos-publicos.comunidad.madrid`.
  - **Castilla y León, Canarias y Aragón:** registros de 643 y 1143 de esa comunidad, por el código postal o NUTS del XML, releído de las páginas guardadas.
  - **Documentos que el pipeline no pudo obtener**, con la página oficial del expediente.
  - Cada registro lleva el enlace para abrirlo a mano, lo que hizo el pipeline con él (seleccionada, revisión, excluida con motivo o descartada con motivo) y, en Euskadi, si está en la Plataforma. Cada fuente lleva sus enlaces de entrada manual, todos abiertos el 30/11 por RV2 (`BLOCKED_SOURCES`, un único sitio).
  - Salidas: `data/processed/<fecha>/blocked-sources.json`, `data/exports/<fecha>/blocked-sources.csv` y **`data/exports/<fecha>/fuentes-bloqueadas.md`**, con enlaces clicables.
  - **24/11:**
    - Euskadi: 282 anuncios, de los que 36 son licitaciones y las 36 están en la Plataforma (igual que RV2-H2).
    - Madrid: 6. Castilla y León: 26, una TIC, ya excluida. Canarias: 24. Aragón: 20.
    - 3 documentos no obtenidos.
    - **Ninguna licitación falta en la Plataforma.**
  - **25 a 29/11:** generado para las seis fechas con scrape, sin errores.
    - La única licitación que falta en la Plataforma es la del 25/11 de Euskadi, 2026/CO_MSUM/0046 (Vitoria-Gasteiz): 8 terminales portátiles para el SPEIS, 7.920 €, **contrato menor con plazo de ofertas**. No es TIC.
    - **Hueco de cobertura confirmado:** el feed 1044 es «SinMenores», así que los contratos menores con petición de ofertas de las plataformas autonómicas pueden quedar fuera de los feeds consultados. Para Euskadi, ahora los detecta `blocked-sources`. Está recogido en SOURCES §9.
  - Verificado: 325/325 tests (7 nuevos en `tests/scraper/blocked-sources.test.ts`) y typecheck 0/0/0. `--offline` reproduce la salida sin peticiones.

**30/11/2026 10:10 · Sesión 9, segunda petición** («crea un nuevo apartado de excluidas con su motivo, y en las fuentes que bloquean busca maneras de entrar: Puppeteer, navegadores…»).
- [x] **Apartado «Excluidas» (D-025).** Contrato `Dataset.excluded`, `export`, `merge`, `audit`, la web (`ExcludedSection.astro`) y los tests. Las 4 exclusiones de RV-S se aplicaron como decisiones de revisión con pruebas, en `data/processed/2026-11-24/review-decisions.json` (IHOBE, CACV y FIIBAP) y `…/2026-11-29/review-decisions.json` (UME).
  - Resultado: 2 seleccionadas, **0 en revisión** y **40 excluidas** (24 de `classify`, 12 de `analyze` y 4 por decisión de revisión).
  - Audit (runs 234 a 236): 0 errores en las tres fechas. El 24/11 tiene 9/9 enlaces de las seleccionadas y 41/41 de las excluidas; se auditó con la versión que comprobaba todos los enlaces de las excluidas, que es más de lo que comprueba la versión final. `merge` (run 237) publica el 24, 28 y 29/11.
  - Verificado: 318/318 tests, `tsc` + `astro check` 0/0/0 y build OK. En Chrome headless no hay desbordamiento horizontal a 320, 375, 768 y 1440 px, en claro y en oscuro, y la consola sigue sin mensajes.
  - Las citas de las decisiones se comprobaron en los PDF. La URL oficial de la Carátula de IHOBE devuelve el mismo SHA-256 (GET a las 09:38). El SHA-1 del PCAP de la UME coincide con el `DocumentHash` del XML. Las copias de las pruebas están en `data/raw/evidence/<clave>/` (en `.gitignore`, como todos los originales).
- [x] **RV2 (fuentes que bloquean).** Los 4 Haiku dejaron sus informes `docs/agent-reports/RV2-H1…H4.md`. El Sonnet se interrumpió por el límite de la cuenta. Luna y Codex cotejaron los informes y consolidaron las conclusiones en SOURCES §2, §6.4 y §9 y en la guía de captura manual. Hallazgos de la sesión original:
  - **`contrataciondelestado.es/robots.txt` = `User-agent: *` / `Disallow: /`** (GET a las 10:05, 28 bytes). RV2-H4 decidió no abrir el portal con el navegador (pliego del FIIBAP e informe del CACV sin intentar). **Decisión pendiente del usuario** (ver Problemas, P-008).
  - Euskadi: la API oficial `api.euskadi.eus/procurements` (OpenAPI público, sin token) da 36 licitaciones abiertas del 24/11, y las 36 coinciden con 1044 (RV2-H2). Sus 2 TIC < 70.000 € ya estaban en el pipeline y están excluidos con motivo: 962/2026, `placsp-1044-20997611` (mantenimiento ONSITE de equipos), y 2026/CO_SSUM/0046, `placsp-1044-20997613` (licencias CA-PLEX). **Sin falsos negativos.**
  - Cataluña (Socrata): RV2-H3 encontró 2 filas TIC < 70.000 € «sin coincidencia», CONTR/2026/0000000550 (FGC) y 067-26 (Badalona). **Las dos están en el ZIP de 1044**, con publicación inicial (`DOC_CN`) el 05/11 y el 16/11, así que no pertenecen al 24/11. No hay hueco de cobertura.
  - `datos.gob.es` se puede consultar con su API oficial (`/apidata`, Swagger) y con SPARQL, sin desafío. El único conjunto con datos del 24/11 es el de Navarra, ya visto en RV-S (RV2-H1).
  - Canarias y Aragón no tienen anuncios actuales (solo adjudicaciones o históricos). El robots.txt de Castilla y León prohíbe su API. El buscador de la Comunidad de Madrid tiene un antibot y no se forzó (RV2-H3).
  - RV2-H2 y RV2-H3 declaran algunas peticiones que no respetaron robots.txt o el Crawl-delay (paginación de opendata.euskadi.eus, `/api/` de jcyl y GA_OD_Core de Aragón), anteriores a leer esas reglas. Ninguna se usa en las conclusiones.
- **Enlaces en `audit`:** el WAF rechazaba peticiones al añadir los ~40 enlaces de las excluidas. Ahora va una petición a la vez por host. Las seleccionadas y las de revisión se comprueban primero, y las rechazadas se reintentan tras 60 s. De las excluidas solo se comprueban las decisiones de revisión, y se para al segundo rechazo seguido del WAF. Las exclusiones automáticas usan el mismo enlace del XML.

**30/11/2026 09:35 · Sesión 9 · RV-S terminado** (Sonnet high como jefe de los Haiku high RV-H1…H4; solo lectura, sin cambios de datos ni de código). La síntesis está en [RV-S.md](docs/agent-reports/RV-S.md) y el detalle en `RV-H1…H4.md`.
- [x] **Los 4 «Pendientes de revisión».** La propuesta es excluir los cuatro (D-011/D-015). **Se aplicó a las 09:39 en la segunda petición (D-025).** El principal comprobó en los PDF las dos citas que más pesan.
  - **UME** (21025378): `presupuesto_superior` y suministro. Valor estimado 11.707.387,09 €, el PCAP dice «Presupuesto base del AM: No procede» y la prestación principal es suministro (58,34 %, CPV 34150000).
  - **IHOBE** (20825532): exigencia de partner. La Carátula, pág. 4, apartado «b) Personal técnico», pide «Certificaciones: Microsoft Solutions Partner – Business Applications». La publicación inicial fue el 02/11 y el plazo cerró el 16/11. Hay otra lectura posible (que solo sea la cualificación del equipo) y la decide el usuario.
  - **CACV** (21000568): comunicación y gestión de contenidos. El acta de adjudicación dice «administre, mantenga y actualice … la información institucional». Confianza media, porque falta el pliego técnico.
  - **FIIBAP** (21021735): plataforma de canal de denuncias más asesoría jurídica. Se adjudicó el 27/11 a FONCAD GROUP SL por 165 € sin IVA. Confianza media.
- [x] **Hallazgos de datos.**
  - Los 2 PDF de la UME ya responden HTTP 200 (SHA-1 igual al `DocumentHash`), así que el error del 29/11 era transitorio. Conviene `download-documents --keys=placsp-643-21025378`.
  - Del CACV se pueden descargar el anuncio y el acta de adjudicación. El informe de necesidad sigue con HTTP 500 (P-005).
- [x] **Fuentes.** Ninguna fuente nueva aporta expedientes TIC del 24/11 que falten en 643, 1044 o 1143.
  - Navarra (CSV): 4 registros del 24/11, los 4 en 1044 y ninguno TIC. Solo sirve de contraste.
  - Galicia 0288, GVA, Madrid y Andalucía: se descartan.
  - Euskadi (buscador con 403), Canarias, Aragón, Castilla y León, `datos.gob.es` (Incapsula) y plataformas de terceros: sin verificar.
  - Referencia legal del BOE consolidado: arts. 63.4, 118.1, 145–146, 149, 156 y 159 (el sumario es de 60.000 € en servicios). Umbrales UE 2026-2027 verificados en el DOUE (Reg. Delegado 2025/2152), con lo que se puede quitar de SOURCES §10.
- **Descartado:** la «discrepancia de la regla de fecha» de RV-H1 no es un problema. SPEC §6 pide las rectificaciones del día en un apartado aparte, y D-004 impide seleccionarlas.
- **Pendiente:** (1) hecho, D-025; (2) reintentar los documentos de la UME y del CACV: no hace falta para la exclusión, porque las pruebas se guardan aparte; (3) `SOURCES.md`, con RV2-S (ver arriba).

**30/11/2026 08:50 · Interfaz (D-024) subida a `master` (13a87ad).** El push fallaba porque, mientras se hacía la interfaz, el cron (ejecución manual 46345790590) había publicado 9a3634e en `master`. Se resolvió con un rebase sin conflictos: los archivos no se solapan. Antes de subir se comprobó: 309/309 tests, tsc limpio y build OK.

**30/11/2026 08:50 · Estado del cron con Gemini.** El secreto `GEMINI_API_KEY` ya existe. La ejecución 46345790590 terminó en `failed`: del 25/11 verificó 10/48 y del 26 y 27/11, 0. Causa: **HTTP 429 (cuota de la API de Gemini agotada)** y un `fetch failed`. A las 08:50 sigue en curso una segunda ejecución manual (46345839341), lanzada 30 s después de la primera, que puede chocar con la misma cuota. **Pendiente del usuario:** ampliar la cuota o el plan de Gemini, o esperar a que se reinicie. El 25, 26 y 27/11 se reintentarán solos en el cron de las 08:00.

**30/11/2026 · Scraping diario (D-022).** La extracción local del 25 al 28/11 terminó en las tres fuentes. El 28 pasó la auditoría con 0 candidatas. Los días 25, 26 y 27 tienen respectivamente 48, 46 y 53 entradas en las colas de clasificación. El acumulado local contiene el 24, el 28 y el 29/11.

- [x] Preparados 18 documentos de cuatro expedientes de webs o aplicaciones. Se recalculó el SHA-256 de los 18 originales. El extractor obtuvo texto de 15 y dejó tres sin extracción. Los cuatro análisis siguen pendientes.
- [x] Revisión con Terra 6.1 y Luna 6. Histórico protegido, cinco diagnósticos de documentos corregidos, auditorías del 24 y 29 repetidas. Pasaron las 289 pruebas, tipos y build. Huellas de los ocho archivos revisados en [el relevo del 30/11](docs/agent-reports/CODEX-DIARIO-2026-11-30.md).
- [~] Reanudar el diario del 25, 26 y 27/11. Ahora la IA del cron es Gemini (D-023). En local, sin clave de Gemini, hay que usar `--ai-provider=claude` con el CLI autenticado (`CLAUDE_BIN`).
- [x] **La IA del cron pasa a ser la API de Gemini (D-023, 30/11 04:10, petición del usuario).** Se añadieron `scraper/daily/gemini.ts` (cliente REST sin SDK) y `scraper/daily/gemini-tasks.ts` (borrador → verificación → hasta 2 reparaciones; solo se guardan las respuestas que superan las mismas validaciones que `classify` y `analyze`). También los prompts `scraper/daily/prompts/gemini-*.md`, el flag `--ai-provider=gemini|claude` y el workflow con el secreto `GEMINI_API_KEY` en lugar de Claude. Verificado: 306/306 tests (17 nuevos en `tests/scraper/gemini.test.ts`, con fetch y cliente falsos), typecheck 0/0/0 y build OK. **Sin probar contra la API real:** falta la clave.
- [!] **Cron sin secreto (comprobado el 30/11 a las 03:37).** El workflow está `active`, pero tiene 0 ejecuciones y 0 secretos de Actions. Mientras no exista `GEMINI_API_KEY`, la pasada de las 08:00 se detendrá en «¿Hay IA disponible?» sin tocar nada. Cuando exista, procesará el 25, 26 y 27/11, que son las fechas sin auditoría aprobada. La primera ejecución real es también la primera prueba contra la API de Gemini; los modelos por defecto (`gemini-3.5-flash-lite` y `gemini-3.8-flash`) se tomaron de la lista oficial del 30/11 y se comprueban al arrancar.

**2026-11-30, 01:10.** Petición del usuario: «Crea un cron a las 8 de la mañana (GitHub Actions) que haga una pasada de scraping todos los días y que aparezca en la cabecera; si no hay nada, que descanse; si hay, que añada las nuevas con todos sus datos» (D-022). Hecho y comprobado:
- `.github/workflows/daily-update.yml`:
  - `cron: '0 8 * * *'` con `timezone: Europe/Madrid`, más ejecución manual;
  - lanza `pnpm run daily --max-budget=70000`;
  - un guard rechaza cualquier cambio fuera de los datos de las fechas procesadas;
  - el commit a `master`, con `github.token`, lo despliega Cloudflare.
- `pnpm run daily` (`scraper/daily/`):
  - procesa ayer y los días pendientes desde el 25/11, como mucho 3 por ejecución;
  - si `classify` o `analyze` piden juicios, lanza Claude Code headless: Sonnet supervisa y los Haiku hacen los borradores, con herramientas restringidas;
  - después pasa `merge` y escribe `data/processed/daily-status.json`.
- `merge` (nuevo, último paso de `pipeline`) es el único que escribe `data/processed/tenders.json`: acumula las fechas cuyo `audit` pasó sobre ese mismo archivo, comprobado por sha256. `export` ya solo escribe el dataset de su fecha. La cabecera muestra el panel «Actualización automática diaria · 08:00».
- Prueba real a las 01:03, con el CLI local y `--date=2026-11-29`:
  - scrape: 0 candidatos y 1 en revisión (acuerdo marco de la UME);
  - Claude: borrador Haiku y verificación Sonnet → `uncertain`. Un `git status` encadenado se denegó, así que los permisos funcionan;
  - download: 2 documentos con HTTP 500 en los dos dominios;
  - analyze: «sin documentos»;
  - export y audit: 12 en OK y 1 aviso (no hay línea base);
  - merge: 24/11 + 29/11.
- Verificado: 280/280 tests, typecheck 0/0/0, build OK y cabecera sin desbordamiento a 320, 375, 768 y 1440 px.
- Las reglas de permisos se probaron con el CLI 2.1.332:
  - `Edit(./ruta/**)` cubre Write;
  - las reglas `Write(...)` no se usan;
  - los subagentes heredan las reglas.

- Subido a `master` en 96e53a0 (con D-021 y la maquetación de las otras sesiones), 8ef18f5 (sha256 con LF, `.gitattributes`) y d5502a7 (`.gitignore` de `text/` y `render/`).
- GitHub muestra el workflow como `active`.
- **Comprobado a las 01:13:** <https://impulsax-licitaciones.pages.dev> ya muestra el panel y las «Fechas analizadas».
- **Todavía no se ha ejecutado en GitHub:** el clasificador de permisos no dejó lanzar la ejecución manual desde esta sesión.

**Pendiente del usuario:**
1. Crear en GitHub el secreto `GEMINI_API_KEY` (Google AI Studio → *Get API key*; `gh secret set GEMINI_API_KEY`). Sin él, el job falla al principio y no toca nada (D-023; sustituye a los secretos de Claude).
2. Opcional: lanzar a mano la primera ejecución desde *Actions → Actualización diaria de licitaciones → Run workflow* para verla antes de las 08:00.

La programación incluye el 30/11 a las 08:00 de Madrid. Las fechas de cada pasada dependen de qué datasets auditados estén en la rama predeterminada cuando arranque.

**2026-11-30, 00:30.** Petición del usuario: «Súbelo a GitHub con un master, cambia el despliegue a pnpm y súbelo a Cloudflare Pages» (D-020). Hecho:
- npm → pnpm 10.32.1, con las mismas versiones resueltas. Comprobado con pnpm: build OK, `tsc` + `astro check` 0/0/0 y 253/253 tests.
- GitHub: <https://github.com/Davidvx98/impulsax-licitaciones>, repositorio privado; rama `master` (por defecto).
- Cloudflare Pages: proyecto `impulsax-licitaciones`, conectado al repositorio y con build `pnpm run build`. **Comprobado a las 00:26:** la build del commit 26ea162 (despliegue cb1e3780, producción) terminó bien. El log de Cloudflare muestra pnpm@10.32.1 y Node 24.11.1 detectados, `pnpm install` con el lockfile al día y `pnpm run build`. <https://impulsax-licitaciones.pages.dev> responde con HTTP 200, y su HTML (910.511 bytes) es idéntico al `dist/index.html` local.
- Notas:
  - Cloudflare también instala PyMuPDF por `requirements.txt`. No hace falta para la web y solo alarga la build.
  - Sin `404.html`, Pages sirve la portada en cualquier ruta inexistente, con HTTP 200.
  - La URL propia del despliegue (`cb1e3780.…`) aún no respondía a las 00:27.
- Cada push a `master` vuelve a desplegar. `pnpm run deploy` despliega a mano.

**COMPLETADO de nuevo a las 23:52 del 2026-11-29.** Petición del usuario a las 23:30: «Resuelve todos los problemas antes de subir a git» (los 8 abiertos de `QUALITY_REPORT.md` §6). Hecho:
- Resueltos en código, con tests:
  - S-4 y la contradicción del tipo de contrato de clubs → campo `document_naming` (contrato, analyze con barrera de cita, export y ficha);
  - R-2 → tipo de documento `MEMORIA` en `docTypeOf` y preferencia del tipo registrado en `resolveSource`;
  - zona horaria → `deadlineTimezone`: se deduce de la sede oficial del órgano y queda pendiente si la sede no se conoce;
  - IVA → calculado de los dos presupuestos verificados (del XML o del pliego);
  - temporal `.tmp-text-jobs.json` → se borra tras cada extracción; `.gitignore` ignora `.tmp-*` y `*.tmp`.
- R-6 investigado: no son duplicados. CM 83/2026 se declaró desierto el 18/11 y CM 100/2026 es el expediente nuevo.
- P-005: vuelto a intentar a las 23:40 en los dos dominios oficiales; sigue con HTTP 500 en origen.
- La carpeta `C:\c\`: ya no existe.
- F12-S (Sonnet) añadió `document_naming` al análisis de clubs y cambió las 4 citas de 21021735 por fragmentos del texto corrido; el validador busca ahora el texto y las tablas por separado. F11-S actualizó `QUALITY_REPORT.md` y `README.md`.
- Final: analyze 147 (16 válidos), export 148, audit 149 con 13/13 y 16/16 enlaces; build OK, astro check 0/0/0, tsc OK, 253/253 tests. Unos 515 archivos para git, sin secretos ni temporales.
- Siguen abiertos (no son fallos del pipeline): P-005 (HTTP 500 en origen), la zona horaria deducida de la sede y la contradicción interna del pliego de clubs. Ver `QUALITY_REPORT.md` §6.
- Opcional para el usuario: crear el repositorio git, subirlo y desplegar en Cloudflare Pages según el README.


**COMPLETADO a las 23:25 del 2026-11-29 (sesión 4).** Todas las tareas del checklist están en `[x]` y existe `QUALITY_REPORT.md`. La tarea automática de reanudación ya no se lanzará. Problemas abiertos de baja gravedad y recomendaciones: `QUALITY_REPORT.md` §6. Opcional para el usuario:
1. Desplegar en Cloudflare Pages: crear el repositorio git, subirlo y configurarlo según el README.
2. Para otra fecha: `npm run pipeline -- --date=AAAA-MM-DD --max-budget=N` (la revisión semántica y el análisis los hacen agentes Haiku y Sonnet, D-009).

Historial de la sesión 4:

**Estado a las 23:08 del 2026-11-29 (sesión 4, Opus 5.5 en VSCode).** El frontend está revisado con datos reales y la auditoría documental independiente F10 está hecha. Instrucción del usuario: **el código lo escribe el agente principal; Sonnet high orquesta a los Haiku high** para lo repetitivo y la documentación.

- **Frontend** (informe en `docs/agent-reports/F3R-frontend-principal.md`):
  - Comprobado en Chrome headless real (`scratchpad/cdp.mjs` contra `astro preview` en `127.0.0.1:4329`): 0 mensajes en la consola; las 8 ordenaciones, los 13 filtros y la búsqueda dan lo esperado; sin desplazamiento horizontal de 320 a 1440 px con todo desplegado; 14 elementos en la ficha resumida, 9 secciones en la desplegada y los 14 indicadores de la metodología.
  - 12 correcciones de presentación, entre ellas solo tema claro (D-012), citas plegadas, móvil y hora sin segundos.
- **Auditoría F10** (Sonnet con H1…H5; `docs/agent-reports/F10-audit.md`):
  - En las dos seleccionadas coinciden con los documentos importes, puntos, fórmula, baja temeraria y cierre. 339 de 343 citas son literales; las 4 que fallan son de 21021735, en revisión.
  - Sus hallazgos de datos ya están corregidos en `scraper/export.ts`, con tests: check de encaje, check de hash solo si hay algo que comparar, PPT idéntico al PCAP, cierre anterior a la publicación, check de datos clave y contrato mixto.
- **P-004 resuelto:** con un solo lote sin importe se toma el importe del expediente, y los dos de Galicia pasan a `presupuesto_superior`. Se aplicó con el nuevo `npm run scrape -- … --offline` (D-013), que repite la extracción desde la caché sin peticiones. Solo cambian esos 2 expedientes.
- **Estado de los datos** (scrape 128, classify 129, analyze 130, export 131, audit 132):
  - 2 seleccionadas:
    - **Reus**, CONMIX-0310/2026: 28.181,76 € sin IVA; cierre el 09/12 a las 23:59; dificultad 6,2; `fully_verified`; «Suministros (contrato mixto)».
    - **Clubs de lectura**, 300/2026/00590: 28.820,96 € sin IVA; cierre el 11/12 a las 23:59; dificultad 5,1; `partially_verified`, porque el total de 100 puntos se deduce de 35 + 65 y no está escrito literalmente en el pliego.
  - 3 en revisión: IHOBE, 21000568 y 21021735.
  - 36 excluidas, 790 descartes del filtro y 55 de 61 documentos analizados.
  - Audit: 13 de 13 en OK, con 16 de 16 enlaces.
- **Calidad:** build de 1 página; `astro check` con 0 errores, 0 avisos y 0 sugerencias; `tsc` limpio; 243 de 243 tests.

**Pendiente, en este orden:**
1. ~~Decisión del usuario sobre los dos posibles falsos negativos~~ → **D-015: siguen excluidos** (el dataset no cambia). Para el informe de calidad:
   - `placsp-1044-20972005`: Galdakao, infraestructura IT;
   - `placsp-1044-20997736`: ICUB, oficina técnica de proyectos web.

   Hay que decidir si cuentan como «desarrollo web / software / IA» con el criterio estricto (D-011). Si alguno pasa a `yes` hace falta un análisis Haiku + Sonnet y volver a ejecutar export y audit.
2. **En curso desde las 23:14: F11-S** (Sonnet high, con Haiku H1 y H2), que escribe `QUALITY_REPORT.md` y actualiza `README.md` (puntos 2 y 3); informes en `docs/agent-reports/F11-*.md`. A las 23:08, con el texto de «Pendientes de revisión» corregido: build OK, astro check 0/0/0, tsc OK y 243/243 tests. dist/index.html pesa 896 KB (87 KB con gzip). **Fase 10:** `QUALITY_REPORT.md` con resultados reales, escrito por Sonnet. Fuentes: `F3R-frontend-principal.md`, `F10-audit.md`, `F10-H*.md`, `quality-checks.json` (audit 132) y las cifras de arriba.
3. **Fase 11:** README (cómo ejecutar el pipeline, `--offline`, `dev` / `build` y despliegue en Cloudflare Pages), escrito por Sonnet, y build final.
4. **Limpieza manual:** el H3 de F10 creó por error `C:\c\Users\lPent\AppData\Local\Temp\claude\…`, con 144 copias `.atom` de feeds públicos. Está fuera del proyecto y la comprobación de seguridad no permitió borrarla al agente. La borra el usuario.

**Propiedad de archivos:**
- El agente principal escribe todo el código (`scraper/**`, `analyzer/**`, `src/**`, `tests/**`) y `PROGRESS.md`.
- Los agentes de documentación escriben solo su archivo: `QUALITY_REPORT.md`, `README.md` y `docs/agent-reports/<ID>.md`.

**Si se corta:** `npm run analyze`, `export` y `audit` con `--date=2026-11-24` reproducen el estado en segundos; solo `audit` usa la red, para comprobar enlaces. Para repetir la extracción sin red: `npm run scrape -- --date=2026-11-24 --max-budget=70000 --offline` y después `classify`.

---

## Política de agentes y modelos (petición expresa del usuario)

| Rol | Modelo | Esfuerzo | Para qué |
|---|---|---|---|
| Ejecutor | Haiku 5.5 (`haiku`) | high | Tareas repetitivas: comprobar URL, descargar feeds y pliegos, extraer texto, rellenar borradores por expediente, comprobar enlaces, recuentos. |
| Supervisor | Sonnet 5.5 (`sonnet`) | high | Supervisa y verifica lo que hacen los Haiku, contrasta con la fuente original, sintetiza documentos (SOURCES.md, informes), audita datos. |
| Programador y revisor final | Opus 5.5 (`opus`) | xhigh | Solo código (scraper, analyzer, frontend, tests) y el repaso final de todo el código. |

---

## Checklist por punto del enunciado

### Punto 1 · Contexto y objetivo
- [x] T-01 Objetivo entendido: licitaciones publicadas el 24/11/2026 en España, desarrollo web / software / IA, importe < 70.000 € sin IVA, con datos básicos y los 4 bloques sacados de los pliegos PCAP/PPT. Se marca `[x]` cuando la web publique datos reales verificados.

### Punto 2 · Instrucciones generales
- [x] T-02.1 Inspeccionar el directorio de trabajo (vacío al empezar; Node v24.11.1, npm 11.11.0, Python 3.14.0, git 2.51.2, Windows 11).
- [x] T-02.2 Investigar fuentes oficiales y formatos reales → ver Punto 4 y `SOURCES.md` (S1).
- [x] T-02.3 Plan por fases (este archivo).
- [x] T-02.4 Repartir el trabajo entre agentes especializados (tabla de arriba + Workflows).
- [x] T-02.5 CLAUDE.md con las reglas permanentes.
- [x] T-02.6 PROGRESS.md (este archivo).
- [x] T-02.7 Empezar la implementación.

### Punto 3 · Stack
- [x] T-03.1 Proyecto Astro + TypeScript + CSS nativo (sin React/Vue/Tailwind), salida estática compatible con Cloudflare Pages.
- [x] T-03.2 Zod para validar el contrato de datos (`src/lib/schema.ts`, compartido por pipeline y web).
- [x] T-03.3 SQLite para caché y auditoría (preferir `node:sqlite`, incluido en Node 24, para no compilar dependencias nativas en Windows).
- [x] T-03.4 Python + PyMuPDF para el texto de los PDF; OCR solo si el PDF no trae texto.
- [x] T-03.5 Ninguna credencial en el repo; `.env.example` sin valores reales.

### Punto 4 · Investigación de fuentes oficiales (Fase 1)
- [x] T-04.1 Feeds de sindicación de PLACSP verificados (ATOM paginado con `rel="next"`, CODICE `cac-place-ext:ContractFolderStatus`).
- [x] T-04.2 ZIP mensuales e históricos (¿existe ya el de 202611?).
- [x] T-04.3 Plataformas agregadas (sindicacion_1044) y contratos menores (sindicacion_1143).
- [x] T-04.4 Plataformas autonómicas propias (Cataluña, Madrid, Euskadi, Galicia, Andalucía, Navarra, La Rioja…): qué cobertura tienen y si están agregadas en PLACSP.
- [x] T-04.5 TED (API de búsqueda) para contrastar.
- [x] T-04.6 BOE / boletines, solo como apoyo.
- [x] T-04.7 Especificaciones CODICE y listas de códigos (estados, tipos de documento, procedimientos).
- [x] T-04.8 Enlaces directos a expedientes y documentos (deeplinks, URIs de pliegos).
- [x] T-04.9 Frecuencia de actualización; diferencia entre expediente, anuncio y actualización; lotes. Documentado en SOURCES.md §3, §12 y §12.4, y en H-001. La frecuencia de TED y del BOE no está verificada: son solo fuentes de apoyo.
- [x] T-04.10 `SOURCES.md` con fuentes, formatos, URL verificadas, cobertura y limitaciones.

### Punto 5 · Estrategia de extracción (Fase 2)
- [x] T-05.1 Prioridad: datos abiertos → API → ATOM/XML/ZIP → HTTP → HTML → navegador (solo si hace falta de verdad).
- [x] T-05.2 Lotes, concurrencia controlada, caché local, reintentos con espera progresiva, límite de peticiones.
- [x] T-05.3 Recuperar ejecuciones interrumpidas (checkpoint en SQLite).
- [x] T-05.4 Duplicados, registro de errores, validación de descargas, verificación de enlaces.
- [x] T-05.5 Detectar documentos modificados (hash) y guardar los originales (`data/raw`).
- [x] T-05.6 Extractor reutilizable para cualquier fecha y presupuesto (`--date`, `--max-budget`).

### Punto 6 · Búsqueda y filtrado (Fases 3-4)
- [x] T-06.1 Fecha = publicación inicial del anuncio (no la última actualización).
- [x] T-06.2 Presupuesto sin IVA < 70.000 € (guardar también con IVA y valor estimado).
- [x] T-06.3 Apartados separados: rectificaciones del día, menores con ofertas, lotes < 70k de expedientes mayores, importes ambiguos, no verificables.
- [x] T-06.4 Lista CPV oficial ampliada (familias 48*, 72* y otras afines) con fuente oficial → `data/reference/cpv.json`.
- [x] T-06.5 Palabras clave en es/ca/val/gl/eu, positivas y negativas → `data/reference/keywords.json`.
- [x] T-06.6 Filtro amplio primero y luego revisión semántica con IA; exclusiones con su motivo.
- [x] T-06.7 Extracción real del 24/11/2026 (Fase 3).

### Punto 7 · Descarga y análisis de documentos (Fases 5-6)
- [x] T-07.1 Encontrar y descargar PCAP, PPT, anuncio, anexos, cuadro de características, rectificaciones (contando con nombres alternativos).
- [x] T-07.2 Extraer texto, tablas y fórmulas (PyMuPDF; OCR solo si hace falta).
- [x] T-07.3 Estados de cada dato: verificado / no especificado / no disponible / contradictorio / pendiente.
- [x] T-07.4 Cada dato con su referencia (documento, página, cláusula) y enlace `#page=N`. Comprobado en la web: etiquetas «PCAP p. N» con enlace a la página del PDF y citas en «Ver citas» (F3R-frontend-principal.md); 339 de 343 citas literales en su página (F10).
- [x] T-07.5 Guardar originales con su URL oficial.

### Punto 8 · Estructura de datos por expediente
- [x] T-08.1 Datos básicos (los 16 campos).
- [x] T-08.2 Bloque 1 · Qué piden.
- [x] T-08.3 Bloque 2 · Cuánto pagan (sin confundir presupuesto base, valor estimado y adjudicación).
- [x] T-08.4 Bloque 3 · Baremo (criterios, fórmula literal, variables, redondeo, anormalidad, suma de puntos).
- [x] T-08.5 Bloque 4 · Cierre (fecha, hora, zona horaria, rectificaciones de plazo, dónde se presenta).
- [x] T-08.6 Bloque adicional · Solvencia y requisitos (excluyentes señalados).

### Punto 9 · Clasificación
- [x] T-09.1 Categorías y subcategorías (varias por expediente), según el objeto real del contrato.

### Punto 10 · Dificultad (Fase 7)
- [x] T-10.1 Seis factores con sus pesos (30/20/15/15/10/10), cada uno con puntuación, justificación y referencias.
- [x] T-10.2 Tres dificultades por separado: técnica, administrativa y global; escala de 1 a 10 con etiquetas y colores de verde a rojo.
- [x] T-10.3 Requisitos excluyentes explícitos; valoración provisional o indeterminada si faltan documentos.

### Punto 11 · Web (Fase 8)
- [x] T-11.1 One page Astro con el título y el subtítulo exactos.
- [x] T-11.2 Cabecera con estadísticas reales.
- [x] T-11.3 Búsqueda y todos los filtros (13) al instante, sin recargar.
- [x] T-11.4 Las 8 ordenaciones; por defecto, dificultad global ascendente, luego cierre más próximo, y las indeterminadas al final.
- [x] T-11.5 Ficha resumida (14 elementos) y ficha desplegada (9 secciones en el mismo orden).
- [x] T-11.6 Tabla de baremo legible + barras horizontales (precio / técnica / mejoras) + fórmulas literales.
- [x] T-11.7 Estética pedida y responsive (móvil / tablet / escritorio), accesible.
- [x] T-11.8 Sin datos ficticios en la versión final.

### Punto 12 · Auditoría y transparencia
- [x] T-12.1 Desplegable «Metodología y cobertura de datos» con los 14 indicadores.
- [x] T-12.2 Distinguir dato oficial de valoración generada por IA.
- [x] T-12.3 Registro de descartados para revisar falsos negativos.

### Punto 13 · Agentes
- [x] T-13.1 Roles definidos (7 agentes + principal) con el reparto Haiku / Sonnet / Opus.
- [x] T-13.2 Que dos agentes no escriban nunca en el mismo archivo a la vez (propiedad de archivos por agente en cada Workflow).

### Punto 14 · Estructura del repositorio
- [x] T-14.1 Estructura creada (adaptada si conviene; justificar los cambios aquí).

### Punto 15 · Comandos npm
- [x] T-15.1 `scrape`, `classify`, `download-documents`, `analyze`, `audit`, `export`, `dev`, `build`, `test`, `pipeline`, todos con `--date` y `--max-budget` donde aplique.
- [x] T-15.2 Idempotentes: no repetir descargas ni análisis si los datos no han cambiado. Comprobado el 29/11: `scrape --offline` reproduce los mismos 23.225 registros y `analyze`, `export` y `audit` dan el mismo resultado al repetirlos. `pipeline` da a cada paso solo sus flags (`scraper/lib/flags.ts`).

### Punto 16 · Exportación
- [x] T-16.1 JSON (listo para SaaS/API), CSV y Excel (si es viable), con referencias documentales y auditoría.

### Punto 17 · Control de calidad (Fase 10)
- [x] T-17.1 IDs únicos · fechas de publicación · importes · sin duplicados · relevancia.
- [x] T-17.2 Contraste con los documentos oficiales · fórmulas · anormalidad · suma de puntos · cierres · enlaces.
- [x] T-17.3 Revisión de los descartados (falsos negativos).
- [x] T-17.4 Probar filtros, ordenaciones y responsive · build · TypeScript · consola del navegador · sin credenciales. Hecho en Chrome headless el 29/11: 0 mensajes en la consola, 8 ordenaciones y 13 filtros correctos, sin desbordamiento de 320 a 1440 px; build, astro check y tsc limpios; 243 de 243 tests; audit «credenciales» en OK.
- [x] T-17.5 Auditoría independiente + `QUALITY_REPORT.md` con resultados reales. Auditoría F10 (Sonnet con 5 Haiku) e informe de F11-S, con audit run 138 y 248/248 tests a las 23:25.

### Punto 18 · Fases
- [x] Fase 1 · Investigación de fuentes
- [x] Fase 2 · Extractor
- [x] Fase 3 · Extracción real del 24/11/2026
- [x] Fase 4 · Clasificación, filtrado y deduplicación
- [x] Fase 5 · Descarga de pliegos
- [x] Fase 6 · Análisis documental
- [x] Fase 7 · Dificultad
- [x] Fase 8 · Interfaz web (revisada con datos reales el 29/11 a las 23:05)
- [x] Fase 9 · Integración de datos reales
- [x] Fase 10 · Auditoría, pruebas y correcciones (F10, F3R y `QUALITY_REPORT.md`)
- [x] Fase 11 · Build y preparación del despliegue: build estático en `dist/` (23:25) y README con los pasos para Cloudflare Pages. El despliegue real necesita un repositorio git y la cuenta del usuario.

### Punto 19 · Entregables
- [x] T-19.1 Web funcional · fichas completas · clasificación · dificultad · filtros · enlaces oficiales · documentos originales · referencias · extractor · analizador · auditoría · código documentado · README con cómo ejecutar y desplegar.

---

## Decisiones (ADR breves)
- D-001 (2026-11-29) La tarea de reanudación es una **tarea programada de Windows** (`Impulsax-Reanudar`) que lanza `claude -p` en esta carpeta. Las tareas `CronCreate` solo viven mientras dura la sesión, y las tareas en la nube no tienen acceso a esta carpeta local, que no es un repo remoto.
- D-002 (2026-11-29) La política de modelos Haiku / Sonnet / Opus es la indicada por el usuario (ver tabla).
- D-003 (2026-11-29) El WAF de contrataciondelestado.es rechaza el User-Agent por defecto de curl («Request Rejected»). Todas las peticiones deben ir con un User-Agent de navegador declarado en un único sitio de configuración y con un ritmo de peticiones moderado.

- D-004 (2026-11-29) Regla única de selección (`selectionIssues`/`isSelectable` en `src/lib/schema.ts`, la usa el validador del Dataset y la usará el pipeline): en `tenders` solo entra un expediente con publicación inicial = fecha analizada y presupuesto sin IVA **`verified`**, no nulo y estrictamente menor que `max_budget`. `contradictory`, `pending_review` y el resto van a `review`. No se exige `origin: official` (un importe calculado verificado vale). Además, cada `Provenance` debe identificar su fuente con `doc_id` o `url` (hallazgos 2 y 3 de Codex).
- D-005 (2026-11-29) Extractor: un único algoritmo para cualquier fecha. Se recorre la cadena `rel="next"` desde la página viva (HTTP) hasta la primera página cuya entrada más antigua es anterior a las 00:00 (Madrid) del día D. Los ZIP mensuales (solo si D es anterior a hoy − 2 días, o con `--source=zip`) actúan como **almacén de páginas**: si una página de la cadena está en el ZIP con el mismo nombre se lee de ahí y no se pide. Así se combina la instantánea del ZIP con las páginas posteriores sin construir URL. El ZIP del mes en curso se guarda por día de descarga (`<base>_<AAAAMM>@<AAAAMMDD>.zip`) porque PLACSP lo regenera a diario.
- D-006 (2026-11-29) Apartados del filtro amplio (`scraper/filters/select.ts`): **candidato** (inicial = D, señal TIC, importe sin IVA del XML > 0 y < límite, sin flags); **revisión** (rectificación del día, contrato menor, lote < límite en expediente mayor, importe 0/ausente/no numérico o suma de lotes ≥ límite, expediente mayor con lotes sin importe → `unverifiable`); **descartado** con motivo (`sin_senal_tic`, `solo_cpv_exclusion`, `presupuesto_superior`, `anulada`). Las palabras negativas nunca descartan por sí solas: se anotan. Señal TIC = CPV `core`/`related` o palabra clave positiva en título, objeto o nombre de lote (no en el órgano ni en el resumen).
- D-007 (2026-11-29) Dependencias (C1): `astro 7.4.13`, `zod 4.6.7` (contrato), `fast-xml-parser 5.12.1` (XML de PLACSP, sin binarios nativos), `yauzl 3.4.0` (lectura de los ZIP mensuales en streaming), `typescript 6.0.3` (no la 7.0.2: `@astrojs/check 0.9.12` pide `^5 || ^6`), `tsx`, `@types/node 24`, `@types/yauzl`. Tabla extra `http_requests` para registrar cada petición. `data/raw/samples/` se versiona (son fixtures de los tests). No hay carpeta `agents/`: los informes van en `docs/agent-reports/`. Códigos de salida: 64 uso incorrecto, 2 no implementado. Dificultad global: críticos = técnica y solvencia, cobertura mínima del 70 % del peso, pesos renormalizados.

- D-008 (2026-11-29) Orden del pipeline: scrape → classify → download-documents → analyze → **export → audit** (C1 lo tenía al revés). `audit` comprueba el dataset final contra el contrato y contra las fuentes originales guardadas en disco: relectura independiente del XML, enlaces con GET de los primeros bytes, credenciales y falsos negativos frente a la línea base de Luna.
- D-009 (2026-11-29) Análisis con IA sin API (SPEC §13): los agentes de Claude Code escriben un archivo por expediente (`ai/classification[-draft]/<key>.json` y `ai/analysis[-draft]/<key>.json`), y `classify`/`analyze` los validan y fusionan de forma determinista. Barreras contra invenciones: cada cita debe aparecer literalmente en el registro oficial (clasificación) o en la página indicada del texto extraído (análisis). Los campos calculados (suma de puntos, dificultad global, técnica y administrativa) los recalcula el pipeline. Política de modelos: borrador con Haiku y verificación con Sonnet, que es el que escribe la versión final.
- D-011 (2026-11-29 19:55, decisión del usuario: «criterio estricto porque es una prueba de trabajo») Encaje: si el objeto principal es la licencia o suscripción de un producto, o el pliego exige ser fabricante o partner autorizado, el expediente es `no` / `licencias_sin_servicios`, aunque incluya mantenimiento u horas de soporte. Se aplica a todos por igual:
  - siguen en `no`: Evalos/VIDsigner (21008927), A3INNUVA (21009401) y DocuWare (21009809);
  - pasan a `no`: GLPI (20997641, Silver Partner) y EUROCOP (20867653, F.6 fabricante o partner);
  - siguen en `yes`: Reus (20997668) y clubs de lectura (21009879), que no exige ser fabricante ni partner.
  El usuario recalca la prioridad: datos básicos más los 4 bloques del enunciado (Qué piden, Cuánto pagan, Baremo con fórmula y baja temeraria, Cierre).
- D-012 (2026-11-29 22:40) **Solo tema claro.** SPEC §11 fija la estética (fondo gris muy claro, fichas blancas y azul oscuro corporativo), así que la web ya no cambia a tema oscuro con la preferencia del sistema (`tokens.css` y `BaseLayout.astro`).
- D-013 (2026-11-29 23:00) **`scrape --offline`.** Repite la extracción desde la caché local, con la página de cabecera incluida sea cual sea su antigüedad, sin ninguna petición (`RequestOptions.offline` en `scraper/lib/http.ts`; falla con `kind: offline` si falta una copia). Sirve para aplicar cambios de lógica (como P-004) sobre exactamente la misma entrada. La fecha de consulta de cada feed pasa a ser la de la copia en caché, y en las limitaciones se anota que se usó este modo.
- D-014 (2026-11-29 23:00) **Verificación honesta (auditoría F10).** Cada check debe haber comparado algo para darse por superado:
  - el de hash solo se incluye si el XML publica hashes;
  - un PPT idéntico al PCAP no cuenta;
  - `fully_verified` exige además que ningún dato clave de los 4 bloques esté `pending_review` o `contradictory`.

  Por eso clubs de lectura queda como `partially_verified` (su total de 100 puntos no está escrito en el pliego).
- D-015 (2026-11-29 23:12, decisión del usuario) Los dos posibles falsos negativos de F10-H4 **siguen excluidos**: `placsp-1044-20972005` (Galdakao, operación de CPD y soporte IT: infraestructura, sin desarrollo) y `placsp-1044-20997736` (ICUB, oficina técnica que coordina proyectos web; el PPT excluye los desarrollos). Criterio: con D-011, la infraestructura IT y la gestión o consultoría de proyectos sin desarrollo no son «desarrollo web / software / IA».
- D-016 (2026-11-29 23:45) **`review_flags` son solo las dudas de selección de SPEC §6:** rectificación del día, contrato menor, lote bajo el límite en un expediente mayor, importe ambiguo y no verificable. Un campo `pending_review` que no decide la selección (p. ej. el total de 100 puntos de clubs) no lleva la ficha a revisión. Se refleja en el estado del propio campo y en el nivel de verificación (D-014). Así se cierra el problema 6 de `QUALITY_REPORT.md`.
- D-017 (2026-11-29 23:40) **Tipo de documento `MEMORIA`** (memoria justificativa o informe de necesidad). `docTypeOf` lo asigna por el nombre del archivo, aunque el XML lo enlace en el hueco del PCAP o del PPT (F10 R-2). En las fuentes, el tipo del documento registrado prevalece sobre el `doc_type` que escribe la IA (`resolveSource`). Cambio de contrato: `DOC_TYPES`, etiquetas, `docTypeShort` y tests a la vez.
- D-018 (2026-11-29 23:40) **`basic.document_naming`:** cómo nombran los pliegos el procedimiento o el tipo de contrato cuando difieren del registro oficial (F10 S-4). Lo escribe el análisis (Sonnet); `analyze` exige que `in_documents` esté dentro de una de sus citas, y cada cita en su página. La ficha muestra el dato oficial y debajo «En los pliegos aparece «…»», con su fuente.
- D-019 (2026-11-29 23:44) **Datos derivados deterministas:**
  - la zona horaria del cierre se deduce de la sede oficial del órgano en el XML (Canarias → `Atlantic/Canary` pendiente; sede desconocida → pendiente; resto → `Europe/Madrid` verificada y calculada, con la sede en la nota);
  - el IVA (importe y tipo) se calcula de los dos presupuestos verificados, ya fusionados, y sustituye un valor de la IA no verificado.
- D-020 (2026-11-30 00:10, petición del usuario) **pnpm en lugar de npm, y Cloudflare Pages conectado al repositorio de GitHub:**
  - `packageManager: pnpm@10.32.1`. El `pnpm-lock.yaml` sale de `pnpm import` sobre el `package-lock.json`, que se borra, así que las versiones resueltas son las mismas. `pnpm-workspace.yaml` solo autoriza el script de instalación de `esbuild` (pnpm 10 lo bloquea por defecto). `.node-version` fija 24.11.1.
  - Con el `node_modules` estricto de pnpm: build OK, `tsc` + `astro check` 0/0/0 y 253/253 tests, sin dependencias fantasma.
  - Los textos de ayuda y de error dicen `pnpm run <comando>`, porque `pnpm audit` a secas es la auditoría de dependencias de pnpm. El `--` intermedio sigue valiendo, ya que el parser lo ignora.
  - El `auditor` de `export.ts` pasa a ser `pipeline (pnpm run export)`. El `tenders.json` publicado no se regenera y sigue diciendo `npm run export`, que es el comando con el que se generó.
  - Repositorio privado `Davidvx98/impulsax-licitaciones`, con `master` como rama por defecto.
  - Proyecto de Pages `impulsax-licitaciones`, creado con la API de Cloudflare y conectado a GitHub, en la imagen de build v3:
    - build `pnpm run build` hacia `dist`;
    - `PNPM_VERSION=10.32.1`; Node lo toma de `.node-version`;
    - cada push a `master` despliega en producción.
  - Se eligió Git y no la subida directa porque los demás proyectos de Pages del usuario usan Git, y Cloudflare no permite cambiar de subida directa a Git más adelante.
  - Despliegue manual de reserva: `pnpm run deploy` (build más `pnpm dlx wrangler@4.162.0 pages deploy`). wrangler no se añade como dependencia: solo hace falta para desplegar y arrastra el binario de `workerd`.

- D-021 (2026-11-30 00:45, petición del usuario) **Incidencias de documentos explicadas en la ficha.**
  - Cada documento con un problema lleva `problem` (contrato `DocumentProblemSchema`): qué ha pasado, por qué, qué se ha hecho y la fecha de la comprobación.
  - Tipos: enlace roto en el origen, el origen no devuelve el archivo, acceso rechazado, error de red, mal ubicado por el órgano, subido dos veces y distinto del registro oficial.
  - Para cada fallo, `download-documents` lee el mensaje del servidor (`HttpError.serverMessage`), reintenta en el otro dominio oficial y, si funciona, lo descarga de ahí; revisa si el documento figura en la página oficial del expediente (GET normal, sin navegador) y resume el historial de peticiones (`Db.httpHistory`, sin contar los rechazos del WAF como respuestas correctas).
  - `export` redacta el texto con esos hechos (`documentProblem`).
  - La ficha resumida muestra «N documentos con incidencias» (plegable, cabe en la tarjeta compacta), con un enlace al bloque «Incidencias con los documentos» de la sección 9. La metodología enumera los documentos no disponibles y su causa.
- D-022 (2026-11-30 01:10, petición del usuario) **Actualización diaria automática y dataset acumulado.**
  - **Cuándo.** GitHub Actions, `cron: '0 8 * * *'` con `timezone: Europe/Madrid`, compatible desde marzo de 2026, así que el cambio de hora no afecta. Corre en GitHub y no en el PC del usuario: la tarea de Windows (D-001) depende de que el equipo esté encendido.
  - **Qué fechas.** Ayer (el día completo) y los días que falten: desde el 25/11, 10 días hacia atrás como mucho y 3 por ejecución, los más recientes primero.
    - Si ninguna pasa el filtro, no se llama a la IA («descansa»).
    - Tiempo total de 280 min: no empieza una fecha en los últimos 45 y ninguna sesión de Claude pasa de 120.
  - **IA.** `claude -p` (CLI 2.1.332), Sonnet con esfuerzo high como supervisor y subagentes Haiku con esfuerzo high, con los prompts de `scraper/daily/prompts/`. Restricciones:
    - `--permission-mode dontAsk`;
    - solo `Edit` sobre `ai/` de la fecha y su informe en `docs/agent-reports/daily/`;
    - solo el comando de validación del paso (y el de renderizado de páginas);
    - sin WebFetch, WebSearch ni git; las credenciales de GitHub no se guardan (`persist-credentials: false`).

    Los pasos del pipeline se ejecutan sin las credenciales de IA. Un guard del workflow rechaza cualquier cambio fuera de los datos de las fechas procesadas.
  - **Credenciales.** Secreto `CLAUDE_CODE_OAUTH_TOKEN` (suscripción) o `ANTHROPIC_API_KEY` (pago por uso, con tope opcional en `DAILY_AI_MAX_USD`). Sin secreto, el job falla al principio sin tocar nada: es un error de configuración y no una incidencia de datos que deba salir en la web.
  - **Publicación.**
    - `export` escribe solo `data/processed/<fecha>/tenders.json`.
    - `audit` lee ese archivo y guarda su sha256 en `quality-checks.json`.
    - `merge` publica las fechas aceptadas (sin errores y con el mismo sha256) en `data/processed/tenders.json`. Con una sola fecha, el archivo es idéntico byte a byte.
    - Un expediente repetido en varias fechas conserva la versión más reciente, y se anota en las limitaciones.
    - Los contadores de auditoría se suman; las fuentes y las limitaciones llevan su fecha.
  - **Contrato.**
    - `meta.analysis_dates` (opcional, en orden creciente, termina en `analysis_date`);
    - `selectionIssues` admite varias fechas;
    - nuevo `DailyStatusSchema` para `data/processed/daily-status.json`.
  - **Repositorio.** En el commit diario no entran `text/` ni `render/`, que son regenerables desde los originales con hash. Entran los JSON de la fecha y los juicios de IA, que sirven de auditoría y de reutilización si hay que reintentar.
  - **Web.**
    - Panel «Actualización automática diaria · 08:00» en la cabecera, con su estado: activa, última revisión y nuevas o «sin licitaciones nuevas», o con incidencias;
    - la ficha de fechas analizadas muestra el rango;
    - la metodología lista las fechas cubiertas.
- D-023 (2026-11-30 04:10, petición del usuario: «con IA usaremos la API de Gemini puesta en GitHub Actions») **La IA de la actualización diaria es la API de Gemini.** Sustituye en el cron a la sesión headless de Claude Code de D-022.
  - **Cómo.** REST `generateContent` con `fetch`, sin SDK ni dependencias nuevas. Modo JSON y una sola vuelta por petición. La clave va solo en la cabecera `x-goog-api-key`. Se reintentan 429, 5xx, timeouts y errores de red con espera exponencial, jitter y el `retryDelay` del servidor; 400, 401, 403 y 404 detienen la tarea. Antes de la primera petición se comprueba que existen los dos modelos, y solo si alguna fecha necesita IA.
  - **Dos fases, como la política de modelos.** Un modelo barato hace los borradores (`gemini-3.5-flash-lite`) y otro más capaz verifica contra el registro o los pliegos (`gemini-3.8-flash`). Los dos son estables según <https://aistudio.google.com/docs/models> (consultada el 30/11) y se cambian con las variables `GEMINI_DRAFT_MODEL` y `GEMINI_VERIFY_MODEL` sin tocar el código. La clasificación va en lotes de 10 y el análisis, por expediente.
  - **Reanudación.** Los borradores ya guardados se validan de nuevo con el registro o los pliegos de la pasada actual. Si siguen siendo válidos, el supervisor los recibe sin repetir la petición de borrador.
  - **Seguridad y veracidad.** Gemini no tiene herramientas: solo devuelve JSON. El pipeline fija `key`, `reviewer`, `model` (el `modelVersion` que devuelve la API) y `reviewed_at`, y valida con las mismas funciones que `classify` (`checkEvidence`) y `analyze` (`validateAnalysis`: esquema, `doc_id` y cita literal en su página). Los problemas vuelven al modelo hasta 2 veces y solo se escriben las respuestas válidas. Después, `classify` y `analyze` se vuelven a ejecutar y deciden. El guard del workflow sigue igual.
  - **Documentos.** Se envía el texto extraído con sus marcas de página, hasta 2,4 M caracteres por expediente. Los PDF sin capa de texto van adjuntos, hasta 12 MB por petición, y lo que se lea en ellos se cita con `section`, sin `quote`. Las fórmulas que solo están en imagen dentro de un PDF con texto quedan en `pending_review`: Gemini no puede renderizar páginas.
  - **Claude Code** sigue disponible en local con `--ai-provider=claude` (D-022, sin cambios).
- D-024 (2026-11-30 04:25, petición del usuario: «quita scrollbars, que el buscar con los filtros quede como incrustado sin rebordes en la página y que haya una versión en negro de la web») **Sin barras de desplazamiento, filtros integrados en la página y versión negra opcional.** Matiza D-012.
  - **Scrollbars.** Ocultas en toda la página (`scrollbar-width: none` y `::-webkit-scrollbar`, en `base.css`). La página, la columna fija de filtros y las tablas anchas se siguen desplazando con rueda, táctil, teclado y trackpad.
  - **Filtros.** Sin la tarjeta (borde, franja azul, sombra y fondo blanco) ni las cajas de cada grupo. Cada grupo se distingue por su encabezado y el espaciado; los controles conservan su borde. La columna fija tiene un relleno lateral compensado con margen negativo para que no se recorte el contorno de foco.
  - **Versión negra.** Botón «Versión negra» (`aria-pressed`) bajo el subtítulo de la cabecera. Sobrescribe los tokens de color en `:root[data-theme='dark']` (`tokens.css`, solo en pantalla: al imprimir sigue la clara). La versión clara sigue siendo la predeterminada y no depende del tema del sistema, porque SPEC §11 fija la estética (D-012). La elección se recuerda en `localStorage` (`impulsax-theme`) y un script en línea la aplica antes del primer pintado. Sin JavaScript no aparece el botón y la web es clara. Contraste comprobado con la fórmula de luminancia, con los mismos objetivos que el tema claro: 70/70 tokens de color redefinidos y 0 fallos.
- D-025 (2026-11-30 10:10, petición del usuario: «crea un nuevo apartado de excluidas y el motivo del porqué») **Apartado «Excluidas» y decisiones de revisión.**
  - **Contrato.** `Dataset.excluded` (`ExcludedTenderSchema`) recoge cada expediente que pasó el filtro amplio pero cuyo objeto no encaja.
    - Campos: identificación, importes del XML (informativos), `reason` y `reason_label` (la etiqueta exacta del motivo), `stage` (`classify` | `analyze` | `review_decision`), la explicación con su origen (`ai_generated` o `reviewer`) y las pruebas literales (`kind`: registro oficial, documento descargado o documento oficial comprobado en la revisión, con la descripción de cómo se comprobó).
    - Invariantes: un id no puede aparecer en dos apartados; hay como mucho tantas excluidas como `discarded_count`; `decision` existe si y solo si `stage` es `review_decision`, y en ese caso hay pruebas.
    - `EXCLUSION_REASONS` pasa de `analyzer/schemas.ts` a `src/lib/taxonomy.ts`. La etiqueta de `licencias_sin_servicios` cambia a «Licencia o suscripción de un producto, o exige ser fabricante o partner», que es lo que decía D-011.
  - **Decisiones de revisión** (`data/processed/<fecha>/review-decisions.json`, `ReviewDecisionSchema`; `scraper/review-decisions.ts`). Solo sirven para excluir; nunca suben un expediente a la lista principal. `export` las aplica únicamente si se cumplen todas sus pruebas:
    - las citas del registro oficial, comprobadas con `checkEvidence`;
    - las citas de documentos descargados, en su página del texto extraído (`findQuote`);
    - los documentos externos, con URL en un dominio oficial del expediente, SHA-256 y hora de la comprobación. Si la copia local está en `data/raw/evidence/<clave>/`, su hash debe coincidir.

    Si alguna prueba falla, la decisión se avisa y se ignora (exit 1).
  - **`export`** escribe `excluded`, y también el registro de descartes y su CSV, como antes. **`merge`** acumula las excluidas y, si un id cambia de apartado entre fechas, gana la más reciente. Para proteger el acumulado publicado lee solo su `meta`, de modo que un archivo con la versión anterior del contrato se puede rehacer. **`audit`** añade `trazabilidad_excluidas` (error) y `enlaces_excluidas` (aviso).
  - **Web.** Acordeón «Excluidas» debajo de «Pendientes de revisión», plegado por defecto. Muestra el recuento por motivo; en cada expediente, el motivo, el paso y la explicación (con la marca IA si procede); en las decisiones, quién decidió y el informe; y las pruebas plegables con su enlace (`#page=N`). No entra en los filtros ni en las estadísticas.
- D-026 (2026-11-30 10:30, petición del usuario) **Comando `blocked-sources`.** Herramienta de consulta, fuera de `pipeline` y del cron, que no cambia el dataset.
  - Usa los datos locales del scrape y del export de la fecha. Solo hace peticiones a la API documentada de Euskadi, a ~1 por segundo, con caché de 6 h.
  - No usa navegador. No pide nada a portales cuyo robots.txt o antibot lo impiden.
  - Los enlaces de entrada manual de cada fuente viven en `BLOCKED_SOURCES`, con la nota de lo que respondieron al comprobarlos.
- D-027 (2026-11-30, petición del usuario) **Captura manual desde la consola.** Se guarda un JSON por página visible con su procedencia, campos y enlaces. `review-capture` cruza el JSON con la extracción local de la fecha y distingue coincidencias claras, ambiguas y sin identificación local. El informe conserva la huella del JSON recibido.
- D-029 (2026-11-30 15:20, petición del usuario: «pon el modo oscuro predefinido y el cambiador ponlo por debajo de los filtros, la opción de luna y sol») **Tema oscuro por defecto e interruptor sol/luna bajo los filtros.** Sustituye la parte de D-024 que dejaba la versión clara como predeterminada.
  - **Por defecto.** La página se sirve con `<html data-theme="dark">`, `color-scheme` oscuro y `theme-color` negro, así que es oscura también sin JavaScript. Al imprimir sigue siendo clara (los tokens oscuros solo se aplican en pantalla).
  - **Elección.** Solo se guarda `impulsax-theme = "light"`. Cualquier otro valor, incluido el `"dark"` que guardaba D-024, deja el oscuro. El script en línea de `BaseLayout.astro` aplica el claro guardado antes del primer pintado.
  - **Interruptor.** `ThemeToggle.astro` tiene dos botones con `aria-pressed`, «Claro» (sol) y «Oscuro» (luna). Está bajo los filtros, en la columna lateral, o al final de la página si no hay datos. Se quita el botón «Versión negra» de la cabecera. La columna lateral fija se desplaza entera, filtros e interruptor juntos.
- D-030 (2026-12-15, petición del usuario: «elimina el actions del repo y de la carpeta, no lo vamos a usar») **Sin GitHub Actions ni tarea programada.** Sustituye la parte de D-022 y D-023 que ejecutaba el diario en GitHub.
  - El workflow se desactivó en GitHub antes de borrar el archivo, para que no arrancara otra pasada. El historial de ejecuciones sigue en GitHub; el secreto `GEMINI_API_KEY` del repositorio ya no lo usa nada y lo puede borrar el usuario.
  - `pnpm run daily` se conserva como comando local (Gemini con `GEMINI_API_KEY` en el entorno, o Claude Code con `--ai-provider=claude`). Ya no lee variables de GitHub ni escribe el resumen del job.
  - `DailyStatusSchema` pasa a la versión 2, sin `schedule` ni `enabled_since`. `data/processed/daily-status.json` se migró quitando esos dos campos; el resto queda igual.
  - La web ya no muestra el panel de actualización automática (`Header.astro`) y se borra `src/lib/daily-status.ts`. La fecha de los datos sigue en las estadísticas y en el pie.
  - Los 14 commits de datos que publicó el cron entre el 25/11 y el 13/12 se integraron en local antes del cambio (fast-forward, solo `data/processed`, `data/exports` y `docs/agent-reports/daily`).
- D-031 (2026-12-15, petición del usuario: «cambia el destino de esto a proyectos más pequeños […] para mi persona y ya no para una empresa»; respuestas: «proyectos pequeños de 2000 o menos porque hay que pillar confianza para mis primeras licitaciones», webs y CMS + apps y software a medida + IA y automatización, «mostrar con aviso» y «quitar Impulsax») **Nuevo objetivo: licitaciones pequeñas para una persona autónoma.**
  - **Límite.** Presupuesto base sin IVA de 2.000 € o menos. El límite pasa a estar **incluido** (≤) en el filtro (`select.ts`), la regla de selección (`selectionIssues`), `blocked-sources`, `source-check`, `audit` y los textos. «2.000 o menos» tiene que incluir 2.000,00 €. `--max-budget` sigue siendo obligatorio en `scrape` y `daily`, para que cada paso use el límite de su extracción. `DEFAULT_MAX_BUDGET = 2000` (`scraper/config.ts`) solo se usa en los comandos donde ya era opcional.
  - **Encaje.** No cambia en lo sustancial: web, software e IA, con D-011 y D-015. Se dice expresamente en los prompts que contenidos, SEO, redes y diseño gráfico sin desarrollo son `no_tic`, y que el mantenimiento técnico de una web sí encaja. Los juicios ya verificados siguen valiendo.
  - **Nombre.** «Explorador de Licitaciones Públicas», con el subtítulo «Proyectos públicos pequeños de webs, software e IA para presentarse como autónomo.». Fuera «Impulsax» de la web, el README, la ayuda del CLI, los prompts y los mensajes del script de captura. Los identificadores internos (`impulsax-scrape/1`, `IMPULSAX_DATA`, `impulsax-theme`), el repositorio de GitHub y el proyecto de Cloudflare no cambian.
- D-032 (2026-12-15) **Aviso «Difícil para una persona sola».** `solvency.solo_bidder` es opcional en `SolvencySchema` (`SoloBidderSchema`):
  - `level`: `viable`, `difficult` o `unknown`;
  - `origin` siempre `ai_generated`;
  - `summary` y `obstacles`, con el mismo formato que `exclusion_risks`: cita literal en su página, validada por `analyze` como las demás.

  Reglas e invariantes:
  - `difficult` exige al menos un obstáculo y los otros dos niveles no llevan ninguno.
  - Los análisis anteriores no lo tienen: `analyze` avisa, sin bloquear, y la web muestra «Sin valorar para una persona sola».
  - Se valora lo que piden los pliegos, nunca si el usuario cumple.
  - Cuentan como obstáculo un equipo de varias personas, un volumen de negocio, las certificaciones de la organización, la clasificación o la experiencia exigida como empresa. Los trámites, como el ROLECE o una garantía, no cuentan.

  En la web, el orden por defecto «Menor dificultad · sin obstáculos primero» pone las difíciles al final. Los demás órdenes no cambian. El CSV añade `persona_sola` y `persona_sola_obstaculos`. Los nuevos análisis lo incluyen por la guía (`docs/analysis-guide.md`) y los prompts.
- D-033 (2026-12-15) **`scrape --rescope` y reconstrucción de los datos a 2.000 €.**
  - **El comando.** Aplica un límite igual o menor a las salidas ya guardadas de una fecha, sin peticiones y sin las páginas originales. Solo la prueba del importe depende del límite, y un límite menor solo puede mover expedientes hacia `discarded`. Por eso los candidatos y los de revisión, que guardan el registro completo, se deciden otra vez con `assessBudget` y `decide`, y los descartados conservan su motivo. Subir el límite exige volver a extraer. `scrape-audit.json` guarda en `rescope` la extracción de origen y lo anota en las limitaciones. Tests en `tests/scraper/rescope.test.ts`: equivalencia con una extracción directa, idempotencia y orden.
  - **`export`.** Una decisión de revisión sobre un expediente que el filtro amplio ya descarta, por ejemplo por superar el límite, es una nota y no un error. Afecta a IHOBE y CACV el 24/11.
  - **Datos.**
    - Se aplicó `--rescope` a las 19 fechas.
    - El 11/12 se volvió a extraer, porque la página original de Enwesa ya no estaba en disco y PLACSP sirve ahora otros bytes con ese nombre (el sha256 no coincide). También se extrajeron por primera vez el 13 y el 14/12.
    - La decisión de revisión de la UME (`21025378`, tomada por el usuario el 30/11) se aplicó también a su rectificación del 14/12. El valor estimado, el CPV principal y el título son los mismos, y el hash de la copia del PCAP coincide.
    - Los juicios de IA nuevos (aviso de Enwesa y clasificación del 14/12) los redactó Haiku y los verificó Sonnet: [informe](docs/agent-reports/D031-2026-12-15.md).
- D-034 (2026-12-15, petición del usuario: «sube el límite, pero para mi primera vez no creo que me la den a un autónomo un contrato de 15k, ¿no?») **Límite de 15.000 € sin IVA, el tope del contrato menor de servicios.**
  - Con 2.000 € solo salía una licitación en tres semanas.
  - El importe no impide que un autónomo resulte adjudicatario. Lo que puede impedírselo son los requisitos del pliego, y eso ya lo señala el aviso de D-032.
  - La web permite fijar un importe máximo menor en el filtro.
  - `DEFAULT_MAX_BUDGET = 15000`. Las 21 fechas se extrajeron de nuevo.
  - Para las licitaciones ya cerradas no se hacen análisis nuevos: se publican con los datos del XML y los análisis que ya existían.
- D-010 (2026-11-29) PyMuPDF 1.28.2 en un entorno virtual del proyecto (`.venv`, en `.gitignore`; `requirements.txt`), porque `python -I` ignora el site-packages del usuario. Exportación a Excel no hecha: JSON y CSV UTF-8 con BOM; Excel abre el CSV.

## Hallazgos técnicos verificados
- H-001 `https://contrataciondelestado.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3.atom` → 200, application/atom+xml, unos 2,3 MB y 81 entradas por página. Paginado con `<link rel="next" href="..._YYYYMMDD_HHMMSS.atom">` hacia atrás en el tiempo. Cada entrada trae `cac-place-ext:ContractFolderStatus` (CODICE), con `cbc:ContractFolderID`, `ContractFolderStatusCode` (PRE, PUB, EV, ADJ, RES, ANUL…), `LocatedContractingParty` (DIR3, NIF, nombre, dirección) y `<link>` al deeplink `wps/poc?uri=deeplink:detalle_licitacion&idEvl=...`. El `<updated>` de la entrada es la fecha de la **última actualización**, no la de publicación inicial: hay que sacar esta del histórico de anuncios (ValidNoticeInfo / AdditionalPublicationStatus).
- H-002 `sindicacion_1044/PlataformasAgregadasSinMenores.atom` → 200 (unos 850 KB). `sindicacion_1143/contratosMenoresPerfilesContratantes.atom` → 200 (unos 1,15 MB).
- H-003 Los ZIP mensuales existen: `…/licitacionesPerfilesContratanteCompleto3_202610.zip` → 200 application/zip, unos 194 MB. Las peticiones HEAD cortan la conexión, así que hay que usar GET con `Range`. Falta comprobar si ya está publicado el de 202611.

- H-004 (30/11, 00:30) WAF de contrataciondelestado.es (F5, cookies `TS…`):
  - Chrome headless con su User-Agent por defecto («HeadlessChrome») recibe «Request Rejected» incluso en la página del expediente; con el User-Agent de `scraper/config.ts` pasa.
  - La página del expediente (`deeplink:detalle_licitacion`) se obtiene con un GET normal: 2 redirecciones con cookies y 115 KB de HTML con los enlaces a documentos. No hace falta navegador.
  - En los contratos menores (1143), el XML solo enlaza los documentos adicionales y el del anuncio de adjudicación; el PDF del anuncio de licitación que muestra la página lo genera la plataforma y no viene en el XML.

## Problemas / bloqueos
- P-001 (resuelto el 2026-11-29 a las 19:34; falta la revisión del frontend frente a SPEC §11 y el informe de F3) `npm run build` termina sin errores (1 página), `astro check` da 0 errores y 0 avisos en 82 archivos, `tsc --noEmit` sale limpio y hay 232/232 tests en verde. Antes: El build falla: C3 no llegó a escribir `src/styles/tokens.css`, `base.css` ni `components.css` (importados por `src/layouts/BaseLayout.astro`). `astro check` da 0 errores; el fallo es solo de módulos CSS ausentes. Hay que escribir las hojas de estilo (SPEC §11 › Estética) y revisar el frontend completo (V2/F2 nunca se ejecutaron).
- P-002 (resuelto) `src/lib/records.ts` llevaba U+2028/U+2029 literales en las regex (TS1161). Corregido con escapes y test de ida y vuelta (`tests/lib/records.test.ts`).
- P-004 (resuelto el 29/11 a las 23:03 con `scrape --offline`; los dos expedientes pasan a `presupuesto_superior` con la nota «Único lote sin importe propio…», con test en `tests/scraper/filters.test.ts`). Antes: `placsp-1044-20997798` (toponimia, 319.730,40 € sin IVA) y `-20997799` (soporte sanitario, 644.151,11 €) llevan la marca `unverifiable` solo porque su único lote, «L0», no trae importe en el XML. Ese lote es el expediente entero, así que por importe nunca entrarían. Propuesta: en `scraper/filters/select.ts`, un expediente con **un solo lote** sin importe toma el importe del expediente (→ `presupuesto_superior`). Exige volver a ejecutar scrape y classify (sin red). No se hace mientras haya supervisores K7 trabajando. Sus pliegos solo están en contratosdegalicia.gal (`licitacion?N=829643` / `N=829642`).
- P-005 (explicado en las fichas desde el 30/11 a las 00:45, D-021; sigue sin solución en el origen), **diagnóstico del 30/11 a las 00:30**: no es un bloqueo. Los 3 enlaces del XML devuelven `Error 500: java.lang.NullPointerException` del servidor de aplicaciones de PLACSP (cabecera `$WSEP`; el WAF F5 deja pasar la petición y pone sus cookies `TS…`). Pasa igual con curl, en los dos dominios oficiales y con un Chrome real con sesión (JSESSIONID y cookies del WAF). Además, ninguno de los 3 documentos figura en la página oficial del expediente: son referencias que siguen en el XML pero ya no apuntan a ningún archivo. **Puppeteer no lo resolvería.** Ver H-004. Antes: reintentado el 29/11 a las 23:40 en los dos dominios oficiales (`contrataciondelestado.es` y `contrataciondelsectorpublico.gob.es`), sigue con HTTP 500. `download-documents`: los 2 errores de WAF de la sesión 2 se resolvieron al reintentar (`error: 0`). Siguen con HTTP 500 del servidor tres documentos: el informe de necesidad de `placsp-1143-21000568` (su único documento) y dos anexos de `placsp-643-21009879` («Informe sobre consulta preliminares» y «Estudio Económico»). Reintentados a las 19:41 (run 75): siguen con HTTP 500, así que se dan por `not_available`.
- P-006 (resuelto a las 19:41) `download-documents --keys=...` reescribía `documents.json` solo con las claves pedidas y se perdían los demás expedientes, que leen `analyze` y `export`. Ahora `mergeDocumentItems` (`scraper/documents.ts`) conserva el resultado anterior de los demás expedientes que siguen en la cola. Hay test en `tests/scraper/pipeline.test.ts` y `tsc` sale limpio. Comprobado en real: tras el reintento siguen los 19 expedientes y los 64 documentos.
- P-007 (resuelto a las 19:52) `analyze` salía con código 1 por los expedientes sin ningún documento descargado, que nunca podrán tener análisis, y eso rompía `pipeline`. Nuevo estado `no_documents` en `AnalysisCheck` (`analyzer/analysis/analyze.ts`), que no bloquea. `export` añade a las limitaciones los expedientes cuyos documentos enlazados no se pudieron descargar. `tsc` sale limpio.
- P-008 (abierto el 30/11 a las 10:05; **decisión del usuario**). El `robots.txt` de `contrataciondelestado.es` es `User-agent: *` / `Disallow: /` (28 bytes; RV2-H4 y comprobado por el principal).
  - El proyecto usa ese host para:
    - los feeds de sindicación 643, 1044 y 1143, que Hacienda publica como datos abiertos para su reutilización (SOURCES §2);
    - las URI de los documentos que esos feeds enlazan;
    - las páginas de expediente (`deeplink`), en el diagnóstico de incidencias de D-021 y en la comprobación de enlaces de `audit`.
  - `robots.txt` es una convención para rastreadores, no una autorización ni una prohibición legal. Aun así, conviene decidir qué se mantiene.
  - Propuesta del principal (`ai_generated`):
    - seguir con los feeds y los documentos que enlazan, que existen para reutilizarse;
    - reducir al mínimo las visitas a las páginas `deeplink`. Ya se ha hecho con los enlaces de las excluidas.
  - Mientras tanto no se abre el portal con navegador para el pliego del FIIBAP ni para el informe del CACV.
- P-009 (abierto el 15/12) **El feed 1044 de PLACSP no tiene entradas posteriores al 09/12 a las 15:14.** Agrega las plataformas de Cataluña, Euskadi, Andalucía, Madrid, Galicia, Navarra y La Rioja. Su página de cabecera está vacía, y lo mismo registró el cron el 9, 10, 11 y 12/12. Desde el 09/12, las licitaciones de esas plataformas no entran en la extracción principal; los recuentos del 1044 aparecen en `scrape-audit.json` de cada fecha. `source-check` del 12, 13 y 14/12 encontró 0, 8 y 7 anuncios, ninguno con señal TIC. Andalucía falló el 13/12 por un error de red.
- P-010 (abierto el 15/12; **resuelto en parte con D-034**: las 21 fechas ya están publicadas a 15.000 €, y las cerradas quedan con los datos del XML y sin análisis nuevo) **Fechas sin publicar a 2.000 €.**
  - El 25, 26, 27 y 30/11 siguen con juicios de IA pendientes desde antes del cambio: borradores sin verificar y análisis sin hacer.
  - El 01 y el 02/12 no pasan `audit`, porque sus páginas originales estaban en el runner de GitHub y no aquí. Dos páginas HTTP del 01/12 se recuperaron con su sha256 exacto; el resto venía de ZIP mensuales que ya no son los mismos.
  - A 2.000 €, ninguna de esas fechas tiene oportunidades: solo contratos menores ya resueltos («Sistema informático» de 0,01 € a 172 €) y licencias.
- P-003 (informativo) Las ejecuciones headless de las 14:44, 15:44 y 16:44 fallaron al instante por el límite de 5 h de la cuenta. No es un fallo del script de reanudación.

## Registro de sesiones
- 2026-12-15 03:10 · Opus 5.5, VSCode · D-034: límite de 15.000 €, extracción nueva de 21 fechas, 93 clasificaciones, 8 análisis y 7 avisos para una persona sola (Haiku redacta, Sonnet verifica). WAF de PLACSP: bloqueo temporal respetado. 7 seleccionadas (5 abiertas).
- 2026-12-15 01:30 · Opus 5.5, VSCode · D-031 a D-033: objetivo de 2.000 € para una persona autónoma, aviso `solo_bidder`, `scrape --rescope`, límite incluido y nombre nuevo. Datos reconstruidos (15 fechas publicadas, 1 seleccionada: Enwesa). Agentes: Haiku (2 borradores) y Sonnet (2 verificaciones). typecheck 0/0/0, 341/341 tests, build OK y sin desbordamiento a 320–1440 px. Subido a `master` (754e4eb) a petición del usuario.
- 2026-12-15 01:05 · Opus 5.5, VSCode · D-030: GitHub Actions desactivado y borrado, panel de la cabecera retirado, `daily` como comando local y `DailyStatusSchema` v2. typecheck 0/0/0, 333/333 tests y build OK.
- 2026-11-30 16:40 · Opus 5.5, app de escritorio · Montaje del vídeo, en `C:\Users\lPent\Videos\Impulsax\montaje\`:
  - `pantalla-editada.mp4`: la grabación en una ventana con sombra sobre un degradado. A petición del usuario («demasiado movimiento marea»), la cámara se redujo a tres zooms de encuadre fijo y una panorámica lenta: 19 s de movimiento en 7 desplazamientos, frente a 64 s en 25 de la versión anterior.
  - 20 rótulos ProRes 4444 con alfa: presentación, capítulos, apartados 1/9–9/9, avisos de IA y de los pliegos, fundido y cierre.
  - `impulsax-video-montado.mp4`: todo compuesto con la narración (los 15 cortes del Timeline 1), con 4392 fotogramas comprobados.
  - `impulsax-montaje.lua`, en Workspace › Scripts de DaVinci. Crea «Impulsax - montaje final» sin tocar «Timeline 1».

  La versión gratuita de DaVinci no admite control externo, así que el script lo lanza el usuario. Una segunda grabación a 1440p se descartó porque el equipo estaba en uso durante la grabación.
- 2026-11-30 16:15 · Opus 5.5, app de escritorio · Vídeo: recorrido de la web grabado con OBS (perfil y colección aparte, «Impulsax video»), sincronizado con la línea de tiempo de DaVinci. Resultado en `C:\Users\lPent\Videos\Impulsax\impulsax-pantalla-sincronizada.mp4` (1920×1080, 24 fps, 4392 fotogramas, sin audio; el fotograma 0 = 01:00:00:00). La toma 7 se regrabó y se empalmó en el fotograma 3993, porque en la primera toma otra ventana tapó el navegador desde 2:46,375. La configuración de OBS del usuario se dejó como estaba.
- 2026-11-30 16:00 · Opus 5.5, app de escritorio · Vídeo explicativo: [lista de tomas](tomas-video-impulsax.md) para grabar la web al ritmo del audio ya montado. Los tiempos salen de la línea de tiempo de DaVinci «New Project 2» (15 cortes de `Recording.mp3`, 3:02,9 a 24 fps) y de una transcripción local con faster-whisper large-v3. Buscador, contador y «Limpiar filtros» comprobados en la web publicada a 1920×1080. No se tocó código ni datos.
- 2026-11-30 15:25 · Opus 5.5, VSCode · D-029: tema oscuro por defecto e interruptor sol/luna bajo los filtros. typecheck 0/0/0, 333/333 tests y build OK. Comprobado en Chrome sin interfaz a 1440 y 390 px: entra en oscuro, el sol pasa a claro y se mantiene al recargar, la luna vuelve a oscuro y borra la preferencia. No se tocó `README.md`, que tenía cambios de otra sesión.
- 2026-11-30 · Codex · Revisados los registros de Gemini. Confirmados juicios verificados y errores de red, 503 y 429 en una pasada anterior. El diario retoma la verificación con los borradores válidos guardados. 332/332 pruebas, TypeScript y compilación correctos.
- 2026-11-30 · Codex · D-028. Consulta automatizada de tres fuentes, pasada del 24 al 30/11, identificación de RTVA y corrección del checkout en GitHub Actions.
- 2026-11-30 · Codex · Revisión de fuentes estatales y autonómicas. Cotejados los dos RSS gallegos, una muestra de Aena y Correos y la vía andaluza de contratos menores. El cruce gallego se guarda en `data/raw/auditoria-fuentes-2026-11-30/galicia-cotejo.json`.
- 2026-11-30 · Codex · Limpieza previa a la publicación de D-025 a D-027. Archivados los 57 archivos recibidos y verificada su huella. La entrega manual no añade candidatas.
- 2026-11-30 · Codex · Cotejo de los 57 archivos manuales. La página viva de 1044 recupera 17 anuncios iniciales del 29/11 omitidos por la instantánea anterior. Revisión de PCAP y PPT de Mollerussa según D-011, con evidencia en `data/raw/capturas-manuales/2026-11-30/`.
- 2026-11-30 · Codex · Guía ordenada por ficha para la recogida manual en `data/exports/manual/`. Comprobado el primer JSON de Madrid y contrastadas las vías autonómicas de Castilla y León, Canarias y Aragón con sus referencias oficiales.
- 2026-11-30 · Codex con Luna y Terra · D-027. Comprobados en Chrome el listado de Madrid (10 filas), una ficha de Madrid, una ficha PLACSP y el texto seleccionado mediante copias de páginas, además de una página sin resultados. Los cuatro JSON útiles pasaron por el comando; coincidieron con los datos locales las dos fichas y se comprobó la huella del dataset publicado antes y después. 328/328 pruebas, tipos y compilación correctos.
- 2026-11-30 10:10 · Sesión 9, segunda petición (Opus 5.5, VSCode) · D-025: apartado «Excluidas» y decisiones de revisión.
  - Nuevos: `scraper/review-decisions.ts`, `src/components/ExcludedSection.astro`, `tests/scraper/excluded.test.ts` (9 tests) y los dos `review-decisions.json`.
  - Cambiados: `taxonomy.ts`, `schema.ts`, `analyzer/schemas.ts`, `classify.ts` (firma de `checkEvidence`), `export.ts`, `audit.ts`, `daily/core.ts`, `daily/datasets.ts`, `index.astro`, `components.css`, el fixture ficticio y `helpers.ts`.
  - Se volvieron a ejecutar `export`, `audit` y `merge` del 24, 28 y 29/11.
  - RV2: los Haiku terminaron y RV2-S se cortó por el límite de la cuenta. Se comprobaron el robots.txt (P-008), los dos TIC de Euskadi (excluidos con motivo) y las dos filas catalanas (en 1044 con otra fecha inicial).
  - Sin commit.
- 2026-11-30 09:40 · Sesión 9 (Opus 5.5, VSCode; petición: revisar los pendientes de revisión y buscar más fuentes públicas) · RV-S (Sonnet high) con RV-H1…H4 (Haiku high), en solo lectura. Informes en `docs/agent-reports/RV-*.md`. El principal comprobó los importes y plazos de los 4 frente a `tenders.json`, la cita de partner de la Carátula de IHOBE (SHA-256 `d2d917a1…bb0d`, pág. 4) y la adjudicación de FIIBAP (165 €, FONCAD GROUP SL) en los PDF. No se crearon archivos fuera del scratchpad. Sin cambios de datos ni de código.
- 2026-11-30 04:25 · Sesión 8 (Opus 5.5, VSCode; petición: quitar scrollbars, filtros sin rebordes y versión negra) · D-024. Archivos cambiados: `tokens.css`, `base.css`, `components.css`, `Filters.astro`, `Header.astro`, `BaseLayout.astro` e `icons.ts`. Nuevos: `src/scripts/theme.ts` y `tests/web/theme.test.ts`. Verificado: 309/309 tests, typecheck 0/0/0 y build OK. Chrome headless (CDP) a 320, 375, 768, 1024 y 1440 px: sin desbordamiento horizontal, ancho de barra 0 en la página y en la columna de filtros, filtros sin borde, sombra ni fondo; el botón cambia de tema, la elección sigue tras recargar y al volver a la clara se borra. Sin commit ni push.
- 2026-11-30 04:10 · Sesión 7, continuación (petición: «con IA usaremos la API de Gemini puesta en GitHub Actions») · D-023: Gemini sustituye a Claude Code en el cron. Archivos nuevos: `gemini.ts`, `gemini-tasks.ts`, `prompts/gemini-*.md` y `tests/scraper/gemini.test.ts`. Cambiados: `run.ts`, `flags.ts`, `main.ts`, el workflow, README y `.env.example`. Verificado: 306/306 tests, typecheck 0/0/0 y build OK. Sin prueba contra la API real porque falta `GEMINI_API_KEY`.
- 2026-11-30 03:35 · Sesión 7 (Opus 5.5, VSCode; petición: «haz git push y ¿el cron ya funciona?»). Se subió el trabajo local de Codex: código del diario, datos del 24 al 29/11 y el relevo. Antes se comprobó lo siguiente: 289/289 tests, typecheck 0/0/0, build OK y ningún secreto en el diff. Estado del cron: workflow `active`, 0 ejecuciones y 0 secretos de Actions, de modo que la pasada de las 08:00 fallará por falta de credenciales hasta que el usuario cree el secreto.
- 2026-11-30 · Codex con Terra 6.1 y Luna 6. Extracciones locales 25–28/11 y auditoría del día 28. Registros del scraper en `data/processed/<fecha>/scrape-audit.json`. Relevo y versiones de código revisadas en `docs/agent-reports/CODEX-DIARIO-2026-11-30.md`.
- 2026-11-30 00:42-01:10 · Sesión 6 (Opus 5.5, VSCode; petición: cron diario a las 08:00 en GitHub Actions y aviso en la cabecera) · D-022.
  - **Nuevos:** `scraper/daily/{core,datasets,run}.ts` con los prompts, los comandos `merge` y `daily`, el workflow `daily-update.yml`, el panel de `Header.astro`, `DailyStatusSchema` y `meta.analysis_dates`.
  - **Cambios:** `export` escribe solo su fecha, `audit` lee el dataset de la fecha y guarda su sha256, y se añaden `formatDateRanges`, estadísticas y metodología con varias fechas.
  - **Tests:** 22 nuevos en `tests/scraper/daily.test.ts`.
  - **Coordinación:** con impulsax-b1 (incidencias de documentos, D-021) e impulsax-59 (maquetación), sin tocar archivos a la vez.
  - **Prueba real** de `daily` para el 29/11 con Claude: 1 en revisión; quedan publicadas 2 fechas.
  - **Resultado:** 280/280 tests, typecheck 0/0/0 y build OK.
- 2026-11-30 00:35-00:50 · Sesión 4 (petición: explicar en la ficha los documentos mal subidos o con problemas) · D-021: el diagnóstico de los fallos queda en `documents.json` (mensaje del servidor, dominio alternativo, página oficial e historial de peticiones). `export` añade `problem` a cada documento con incidencias. La web muestra el aviso en la ficha resumida y el detalle en la sección 9. Hay 5 incidencias: 3 enlaces rotos (clubs ×2 y 21000568, «Error 500: java.lang.NullPointerException», mismo fallo en el otro dominio oficial y ausentes de la página oficial), 1 memoria mal ubicada y 1 subida dos veces (21021735). download-documents 150, export 153, audit 13/13 con 16/16 enlaces; build OK, astro check 0/0/0, tsc OK, 258/258 tests; comprobado en Chrome a 1440 y 390 px (avisos dentro de la tarjeta, enlace al bloque, sin desbordamiento). Coordinado con las sesiones de maquetación (impulsax-59) y del cron diario (impulsax-16) mediante reparto de archivos.
- 2026-11-30 · Maquetación (sesión aparte, Opus): filtros en columna lateral sticky (≥64rem), contenedor de 120rem, fichas compactas en rejilla de 3 por fila con container queries (los datos clave en lista clave → valor y sin chips de fuente en la ficha plegada; la ficha abierta ocupa la fila entera), "Licitaciones" y "Pendientes de revisión" como acordeones (el segundo plegado), cabecera con 6 cifras en una fila, y corregidos los desbordes de las citas largas. build OK, tsc 0, astro check 0/0/0, 254/254 tests; sin desplazamiento horizontal de 320 a 2560 px. Archivos: index.astro, Filters.astro, ReviewSection.astro, BaseLayout.astro, explorer.ts, components.css y tokens.css.
- 2026-11-30 00:30 · Sesión 4 (petición: «ver qué tipo de bloqueo es y si Puppeteer lo resolvería») · Diagnóstico de P-005 con curl y con Chrome real por CDP: `NullPointerException` del servidor en los 3 enlaces, también con sesión de navegador; los documentos no figuran en la página oficial. Puppeteer no aporta nada, y Chrome headless sin User-Agent de navegador lo bloquea el WAF (H-004). Sin cambios de código ni de datos.
- 2026-11-29 23:30-23:50 · Sesión 4 (petición «resuelve todos los problemas antes de subir a git») · Resueltos los problemas abiertos de `QUALITY_REPORT.md` §6:
  - S-4 y la contradicción del tipo de contrato → `document_naming` (D-018);
  - R-2 → tipo `MEMORIA` (D-017);
  - R-3 → las citas eran literales en la tabla extraída; F12-S las cambió por fragmentos del texto corrido y el validador busca ahora el texto y las tablas por separado;
  - R-6 → no son duplicados (CM 83/2026 desierto el 18/11);
  - zona horaria e IVA → derivados con fuente (D-019);
  - `review_flags` → D-016;
  - temporal del extractor y `.gitignore` corregidos; `C:\c\` ya no existe;
  - P-005 sigue con HTTP 500 en origen.

  Revisados los ~513 archivos que subiría git: sin secretos ni datos personales. analyze 147 (16 válidos), export 148, audit 149 con 13/13 y 16/16 enlaces; build OK, astro check 0/0/0, tsc OK, 253/253 tests.
- 2026-11-30 08:50 · Sesión 7 (Opus 5.5, VSCode) · Push rechazado por un commit del cron (9a3634e). Rebase sin conflictos, 309/309 tests, tsc y build OK; D-024 subido en 13a87ad. Cron: la primera ejecución con Gemini falló por cuota (429).
- 2026-11-29 23:25 · Sesión 4 (cierre) · F11-S actualizó `QUALITY_REPORT.md` y `README.md` con las correcciones. El principal quitó de `.env.example` la `ANTHROPIC_API_KEY`, que no usa nada (D-009), y corrigió dos líneas del README. Audit 138: 13/13 en OK y 16/16 enlaces. Build, astro check 0/0/0, tsc y 248/248 tests en verde. ESTADO_GLOBAL → COMPLETADO.
- 2026-11-29 23:14-23:24 · Sesión 4 (cont.) · F11-S (Sonnet, con H1 y H2 Haiku) escribió `QUALITY_REPORT.md` y actualizó `README.md`. Se corrigieron dos incoherencias que señaló: `fully_verified` tampoco admite datos clave `not_available` (IHOBE pasa a `partially_verified`) y `pipeline` reparte los flags por paso con la lista única `scraper/lib/flags.ts`. Export 133 y audit 136: 13/13 en OK, 16/16 enlaces. Build OK, astro check 0/0/0, tsc limpio, 248/248 tests. F11-S está actualizando los dos documentos con estas cifras.
- 2026-11-29 22:35-23:08 · Sesión 4 (Opus 5.5, VSCode) · F3-R se había cortado sin informe y el principal revisó el frontend con Chrome headless (CDP): 12 correcciones de presentación y pruebas reales de filtros, ordenaciones, responsive y consola (`docs/agent-reports/F3R-frontend-principal.md`). F10-S (Sonnet, con H1…H5 Haiku) hizo la auditoría documental independiente (`F10-audit.md`) y sus hallazgos de datos se corrigieron en `export.ts` con tests (D-014). Además: P-004 resuelto con el nuevo `scrape --offline` (D-013), `documents_analyzed` con el mismo ámbito que los descargados (55/61) y contrato mixto leído del XML. Resultado: 2 seleccionadas y 3 en revisión; audit 132 con 13/13 en OK; build, astro check y tsc limpios; 243/243 tests.
- 2026-11-29 20:46 · Codex · Corregida la comprobación de la página citada en `analyze`. Solo las citas que cruzan físicamente el salto se atribuyen a ambas páginas. Revalidados en memoria los 16 análisis definitivos contra sus textos locales: 16 válidos. Suite: 236/236. TypeScript y Astro sin diagnósticos.
- 2026-11-29 20:44 · Codex · Revisados el cruce independiente y las pruebas del despachador. El audit exige identidad y destino trazables; 52 expedientes contrastados, 13/13 comprobaciones y 18/18 enlaces correctos en el run 125. Se retiró del test la ejecución involuntaria del pipeline real. Suite posterior: 236/236 correctos. Relevo y alcance por archivo en `docs/agent-reports/CODEX-RELEVO-2026-11-29.md`.
- 2026-11-29 · Sesión 1 (Opus 5.5, VSCode) · Inspección del entorno, SPEC.md, PROGRESS.md, CLAUDE.md, tarea de reanudación y lanzamiento de la Workflow de las Fases 1-2.
- 2026-11-29 ~13:40 · Workflows `impulsax-fase1-3` e `impulsax-coord-codex` cortadas por la cuota. Terminaron R1-R4, S1, S2 y C1 (informes en `docs/agent-reports/`). Codex, Terra y Luna dejaron informes de supervisión (`CODEX-*.md`).
- 2026-11-29 17:40-18:00 · Sesión 2 (Opus 5.5, VSCode) · Corregidos `records.ts` (TS1161) y el contrato (D-004) con tests; fixture de C3 regenerado (t3 a `review`). **Extractor C2 escrito** (`scraper/types.ts`, `parsers/{xml,codice}.ts`, `filters/{publication,relevance,select}.ts`, `sources/{feeds,pages}.ts`, `scrape.ts`) con 40 tests nuevos (`tests/scraper/`). Extracción real del 24/11: recuentos idénticos a SOURCES.md §11 (643: 414/476/62; 1044: 161/339/176; 1143: 14/18/4). 24 candidatos, 19 en revisión, 788 descartados. Cruce con la línea base independiente de Luna: sus 52 expedientes TIC aparecen todos (24 candidatos idénticos, 0 falsos negativos). Segunda ejecución sin red y con salidas idénticas. `tsc` limpio, 162/162 tests.
- 2026-11-29 18:05-18:26 · Sesión 2 (cont.) · Fases 4 y 5 hechas (ver ▶). K6-A…D terminaron sus borradores; K6-E, K7-1, K7-2 y F3 se cortaron sin informe hacia las 18:26.
- 2026-11-29 19:29 · Sesión 3 (Opus 5.5, VSCode) · Estado reconstruido desde disco: 5 análisis verificados válidos y 10 borradores válidos. Build, `astro check` y `tsc` limpios, 232/232 tests (P-001 resuelto). Lanzados K6-E2 (Haiku) y K7-1R, K7-2…K7-5 (Sonnet) con la propiedad de archivos de ▶.
- 2026-11-29 19:39-20:18 · Sesión 3 (cont.) · Terminaron K6-E2, K7-1R, K7-2…K7-5 y K7-6; el principal comprobó la validación de cada uno y las citas clave en los pliegos. Corregidos P-006 (`download-documents --keys` perdía expedientes) y P-007 (`analyze` bloqueaba por expedientes sin documentos). El usuario decidió D-011 (criterio estricto). Resultado final: `analyze` 16 válidos; `export` 2 seleccionadas, 5 en revisión y 36 excluidas; `audit` 13/13 en OK; build con los datos reales; `tsc` limpio y 233/233 tests. Checklist actualizado (fases 4-7 y 9 en `[x]`).
- 2026-11-30 00:10-00:30 · Sesión 5 (Opus 5.5, VSCode) · Paso de npm a pnpm (D-020): `pnpm import`, `packageManager`, `pnpm-workspace.yaml` (esbuild) y `.node-version`; textos de ayuda y error, README y CLAUDE.md. Comprobado con pnpm: build OK, typecheck 0/0/0 y 253/253 tests. `git init -b master`, 517 archivos (34,6 MB), sin secretos; subido a GitHub como repositorio privado. Proyecto de Cloudflare Pages `impulsax-licitaciones` creado con la API, conectado a Git y con build de pnpm.
