# RV2-H2: Euskadi (API oficial, catálogo open data y KontratazioA)

Ejecutado el 30/11/2026 entre las 09:29 y las 09:45 (hora de Madrid). Fecha de interés: 24/11/2026 (publicación inicial). Criterio: ICT (CPV 48* / 72* o palabras clave del encargo) y presupuesto base sin IVA < 70.000 EUR. Todo lo escrito aquí se ha comprobado con peticiones reales; lo que no se ha podido comprobar figura en el último apartado. Los juicios de encaje y de rol son `ai_generated`.

## 1. Resumen

- **API oficial documentada encontrada**: "API Rest de Contrataciones Públicas" (`https://api.euskadi.eus/procurements/...`), con los datos de KontratazioA. Su especificación OpenAPI 3.0 es pública (`https://opendata.euskadi.eus/contenidos/recurso_tecnico/data_apirest/es_def/adjuntos/procurements.json`). Responde 200 a GET normales con cabecera de navegador y sin token.
- **24/11/2026, según la API**: 282 anuncios con `firstPublicationDate` = 2026-11-24. Solo **36** son licitaciones abiertas (estado "Abierto / Plazo de presentación"). Los otros 246 son adjudicaciones, formalizaciones, finalizados o sin estado, y 226 de los 282 son contratos menores.
- **Cruce con PLACSP feed 1044**: las 36 licitaciones abiertas de la API coinciden **36/36** con los 36 registros de Euskadi del 24/11 de la referencia (URL exacta, expediente, presupuesto sin IVA). Los dos ficheros open data de Euskadi confirman el mismo conjunto. No hay ninguna licitación abierta de Euskadi del 24/11 que falte en la referencia.
- **ICT < 70.000 EUR sin IVA entre las 36 abiertas**: 2 verificadas (962/2026 del Parlamento Vasco, 45.700 EUR; 2026/CO_SSUM/0046 del Ayuntamiento de Vitoria-Gasteiz, 44.628,09 EUR) y 1 frontera que no clasifico como ICT (2026-02, Mobility Lab, 42.000 EUR).
- **Catálogo opendata**: la búsqueda `opendata.euskadi.eus/catalogo/-/busqueda/?q=licitaciones` devuelve **403 bloqueada** con curl, con Chrome sin ventana y con Chrome con ventana. El catálogo de datasets `datu-katalogoa` sí se renderiza en Chrome y lista los conjuntos de contratación.
- **Recomendación (ai_generated)**: rol de **contraste** de PLACSP feed 1044 (no primario). La API no da CPV de las licitaciones abiertas; el CPV hay que sacarlo de la ficha HTML del anuncio o de PLACSP.

## 2. Fuentes y endpoints probados

Hora: hora de Madrid de la petición. Todas las peticiones con User-Agent del proyecto (curl) o de Chrome 130 (puppeteer). Pausa mínima de 1,1 s entre peticiones al mismo host.

| # | URL / endpoint | Método y parámetros | Resultado | Estado |
|---|---|---|---|---|
| 1 | `https://api.euskadi.eus/` y rutas adivinadas `/swagger/index.html`, `/swagger/v1/swagger.json`, `/openapi.json`, `/api-docs` | GET, curl, 09:29 | 403, 19.186 bytes (página genérica "web-orria ez da aurkitu"). Son rutas que no aparecen en ninguna documentación | Descartado. Rutas no documentadas |
| 2 | `https://api.euskadi.eus/robots.txt` | GET, 09:29 | 404 | No hay robots.txt en el host de la API |
| 3 | `https://opendata.euskadi.eus/apiak/-/open-data-euskadiko-apiak/` | GET, curl | 200. Lista las APIs; enlaza "API Rest de Contrataciones Públicas" y el "Punto Sparql" | Verificado |
| 4 | `https://opendata.euskadi.eus/api-procurements/?api=procurements` | GET, curl | 200. Swagger UI. Carga la spec desde `/contenidos/recurso_tecnico/data_apirest/es_def/adjuntos/procurements.json` (script `webopd00-apirest-docs.js`) | Verificado |
| 5 | `https://opendata.euskadi.eus/contenidos/recurso_tecnico/data_apirest/es_def/adjuntos/procurements.json` | GET | 200, 116.640 bytes, application/json. OpenAPI 3.0.0, `servers: https://api.euskadi.eus`. Muestra en `procurements-spec.json` | Verificado |
| 6 | `https://api.euskadi.eus/procurements/contracting-notices?publication-date.gt=2026-11-23&publication-date.lt=2026-11-25&itemsOfPage=50&currentPage=N` | GET, N = 1..17 | 200 en las 17 páginas. totalItems = 802 | Verificado. Dejé de usarla como universo completo (ver §4) |
| 7 | `https://api.euskadi.eus/procurements/contracting-notices?publication-date.gt=2026-11-23&itemsOfPage=50&orderBy=firstPublicationDate&orderType=DESC&currentPage=N` | GET, N = 1..45 | 200 en las 45 páginas. totalItems = 2.231. Sin duplicados (2.231 ids únicos) | Verificado. Es el universo usado |
| 8 | `https://api.euskadi.eus/procurements/contracting-notices/1424600` | GET | 200. Detalle sin CPV y sin presupuesto (solo cabecera, entidad, poder adjudicador y URL) | Verificado. El detalle no aporta lo que falta |
| 9 | `https://api.euskadi.eus/procurements/contracts/contracting-notices/1424535` (962/2026) | GET | 200, totalItems = 0. Un anuncio abierto no tiene contrato adjudicado, así que no hay CPV por esta vía | Verificado |
| 10 | `https://api.euskadi.eus/sparql/` | GET, `query=` SPARQL DCAT, `Accept: application/sparql-results+json` | 200, JSON. Seis consultas (títulos de datasets, distribuciones, formatos y fechas) | Verificado |
| 11 | `https://opendata.euskadi.eus/contenidos/ds_contrataciones/ultimas_contrataciones_admin/opendata/contratos.json` | GET | 200, 1.398.033 bytes, Last-Modified 30/11/2026 07:05:35 GMT. 536 registros, todos "Abierto / Plazo de presentación" | Verificado. Muestra en `od/ultimas90-contratos.json` |
| 12 | `https://opendata.euskadi.eus/contenidos/ds_contrataciones/contrataciones_admin_2026/opendata/kontratuak.json` | GET (cabecera Range para medir y después descarga completa, una sola vez) | 200, 254.195.591 bytes (47 s). Last-Modified 29/11/2026 08:13:41 GMT. 108.402 registros de 2026, todos los estados | Verificado. Muestra en `od/kontratuak2026.json` |
| 13 | `https://opendata.euskadi.eus/datu-katalogoa/?r01kQry=tC:euskadi;tT:ds_contrataciones` | GET, curl y Chrome headless | curl: 200, HTML sin lista (la lista la genera JS). Chrome: 200 y lista renderizada, "4.010 emaitza" en la página; 10 datasets por página, con formatos, publicador y fecha de actualización | Verificado en Chrome |
| 14 | Paginación del catálogo (`webopd00-catalogo/eu/...&r01kTgtPg=2&r01kPgCmd=2`) | Chrome, enlace "2" de la propia página | 200, 10 datasets distintos | **Incumple robots.txt** de opendata.euskadi.eus (`Disallow: /*r01kPgCmd*` y `/*r01kTgtPg*`). Es una petición mía que no debí hacer. No se repite y no se usa en las conclusiones |
| 14b | `https://opendata.euskadi.eus/webopd00-catalogo/eu/?...&r01kPgCmd=1` (paginación de búsqueda, con "12 resultados" en el HTML) | GET, curl, 09:31 | 200, 147 KB. La lista de resultados está vacía en el HTML (la genera JS) | **Incumple robots.txt** (`/*r01kPgCmd*`). Es una petición mía que no debí hacer. No se usa |
| 15 | `https://opendata.euskadi.eus/catalogo/-/busqueda/?q=licitaciones` | GET curl (1), Chrome headless (1), Chrome con ventana (`headless:false`, 1) | **403 en los tres intentos**, misma página de error (título "Barkatu, web-orria ez da aurkitu"). Captura descrita: pantalla de error de Euskadi.eus con menú y cabecera, sin resultados | **bloqueada** (dos reintentos con navegador, dentro del límite) |
| 16 | Búsquedas construidas a mano (`datu-katalogoa` con `mO:documentName.LIKE.licitaci`, `...kontratazio`) | Chrome | 404 (tres URLs). Error de sintaxis mío, no un bloqueo | Descartado |
| 17 | `https://www.contratacion.euskadi.eus/robots.txt` | GET | 200. Sitemap. Reglas que afectan: `Disallow: /*/es_*/data/*` (los XML de datos de cada anuncio quedan fuera), PDFs y expedientes concretos (expjaso34875, 10144, 10209, 36125, 9332). Ninguna regla afecta a la ficha HTML de los expedientes usados | Leído y respetado. No he pedido dataXML |
| 18 | `https://www.contratacion.euskadi.eus/inicio/` | GET, curl | 200. Enlaza la transparencia (`webkpe00-kpetrans`) y el buscador de anuncios | Verificado |
| 19 | `https://www.contratacion.euskadi.eus/webkpe00-kpetrans/es/ac70cPublicidadWar/busquedaInformesOpenData` | GET, curl | 200, 6.672 bytes. Sin lista de ficheros en el HTML | Sin datos útiles |
| 20 | `https://www.contratacion.euskadi.eus/webkpe00-kpeperfi/es/contenidos/anuncio_contratacion/expjaso766292/es_doc/index.html` (962/2026) y `.../expjaso766529/...` (2026/CO_SSUM/0046) | GET, curl | 200 (201 KB y 180 KB). Muestran fecha de publicación, expediente, presupuesto sin IVA, IVA, con IVA, valor estimado y CPV. Muestra en `notice-962.html` y `notice-0046.html` | Verificado (2 anuncios) |
| 21 | RSS de búsqueda `www.euskadi.eus/r01hSearchResultWar/r01hPresentationRSS.jsp?...tF:opendata...` | GET, curl | 200, 50 ítems, ninguno de contratación (son anuncios del tablón electrónico). No leí antes el robots.txt de www.euskadi.eus. El RSS de `tT:anuncio_contratacion` que enlaza el catálogo no lo he pedido | Sin valor para este fin |

Notas de honestidad sobre las pruebas:
- Se hicieron 5 peticiones a rutas de api.euskadi.eus que no están documentadas (todas 403).
- Se hicieron 3 búsquedas construidas por mí con sintaxis errónea (404).
- **Incumplimiento de robots.txt por mi parte**: dos peticiones (una curl, fila 14b, y una de Chrome, fila 14) a URLs con `r01kPgCmd`/`r01kTgtPg`, que el robots.txt de opendata.euskadi.eus prohíbe. No se han repetido. Sus datos no se usan en las conclusiones.
- No se han usado cookies, tokens ni sesiones de usuario. No se ha entrado en ninguna zona de acceso restringido.

## 3. Campos disponibles y mapeo a nuestros datos

| Nuestro campo | API `contracting-notices` (lista) | Open data 2026 (`kontratuak.json`) / 90 días | Ficha HTML del anuncio | Estado |
|---|---|---|---|---|
| Título | `object` (la spec dice `name`; la respuesta real trae `object`) | `contratacion_titulo_contrato` | `<title>` y "Objeto del contrato" | verified |
| Órgano | `entity.name` (nombre de la entidad) y `entity.org.name` (órgano) | `contratacion_poder_adjudicador_titulo`, `contratacion_organo_contratacion` | "Órgano contratación" | verified con matiz (ver §5, contradictory en 10 de 36) |
| Fecha de publicación | `firstPublicationDate` (ISO) | `contratacion_fecha_de_publicacion_documento` (DD/MM/AAAA) | "Fecha de publicación 24/11/2026 14:31" | verified |
| Presupuesto base sin IVA | `budgetWithoutVAT` (número; ausente o nulo en 156 de 282) | no existe | "Presupuesto del contrato sin IVA" | verified en 36 abiertas. not_available en 156 no abiertas |
| Presupuesto con IVA | no existe | no existe | "Presupuesto del contrato con IVA" | not_available en API. verified en HTML (2 casos) |
| Valor estimado | no existe | no existe | "Valor estimado" | not_available en API |
| CPV | no existe en anuncios. Endpoint de contratos: vacío para anuncios abiertos | no existe | sí, uno o varios por lote | not_available en API para abiertas. verified en HTML (2 casos) |
| Enlace | `mainEntityOfPage` | `physicalUrl` / `friendlyUrl` | es la propia página | verified |
| Expediente | `code` | `contratacion_expediente` | "Expediente" | verified (código = folder_id de referencia en 36/36) |
| Estado | `contractProcedureStatus.name` | `contratacion_estado_tramitacion` (código: "Aurkezteko epean" = abierto; "Behin-behineko / Behin betiko" = adjudicación; "Kontratua gauzatzea"; "FI"; "MO"; "DS"; "AN"; "SR") | "Tramitación" | verified |
| Contrato menor | `minorContract` | `contratacion_contrato_menor` | — | verified |
| Tipo de contrato | `contractType.name` | `contratacion_tipo_contrato` (vacío en el ejemplo) | "Tipo de contrato" | verified |
| Fecha límite | `deadlineDate` (solo 47 de 282) | `contratacion_fecha_limite_presentacion` | "Plazo" | verified |

## 4. Límites, ritmo y forma de consulta

- **API**: sin límite observado. Hice unas 75 peticiones HTTP a `api.euskadi.eus` (incluidas 6 consultas SPARQL y 5 rutas no documentadas), con 1,1 s de pausa mínima entre peticiones de paginación. No hubo ningún 429 ni cabecera de límite (`X-RateLimit` no aparece). El máximo de `itemsOfPage` es 50 (lo usé).
- **Filtro de fechas**: `publication-date.gt` y `.lt` filtran sobre **`lastPublicationDate`** (fecha de la última publicación o modificación), no sobre la fecha inicial. Lo comprobé: con la ventana 23–25/11 solo aparecen anuncios con última fecha 23/11 o 24/11. Por eso la ventana de dos días deja fuera anuncios del 24/11 que se actualizaron después (7 de 282: 2 con última fecha 25/11 y 5 con 27/11). El universo correcto es `gt=2026-11-23` sin límite superior (2.231 anuncios) ordenado por `firstPublicationDate`.
- **Chrome**: una pestaña, 1,5 s o más entre navegaciones, tres sesiones (dos headless y una con ventana). Todas cerradas. No quedó ningún proceso de Chrome de esta sesión.
- **Open data**: una descarga por fichero, sin reintentos. Un fichero de 254 MB descargado una sola vez.
- **robots.txt**: `opendata.euskadi.eus` prohíbe `/*r01kPgCmd*`, `/*r01kTgtPg*`, `/*r01kGuideCmd*` y `/*idxContent*`. Mis dos peticiones a `r01kPgCmd` (filas 14 y 14b) las incumplen, como declaro en §2. Las demás (`datu-katalogoa`, `contenidos/ds_contrataciones/...`, `contenidos/recurso_tecnico/...`, `api-procurements`) no están prohibidas. `contratacion.euskadi.eus` prohíbe `/*/es_*/data/*` (los dataXML de anuncios; no los he pedido) y algunos PDFs. Las fichas HTML que usé no están prohibidas.

## 5. Resultados del 24/11/2026

### 5.1 Conteos

| Concepto | Valor | Fuente | Estado |
|---|---|---|---|
| Anuncios con `firstPublicationDate` = 24/11/2026 | **282** | API (universo de 2.231) | verified |
| Mismo conjunto en el open data 2026 (`publication date 24/11/2026`) | **282** (282 de 282 claves coinciden) | `kontratuak.json` | verified |
| Por estado (API) | Abierto 36; Adjudicación 236; Formalizado / En ejecución 8; Finalizado 1; sin estado 1 | API | verified |
| Por procedimiento (API) | "Directo/Contrato Menor" 226; abierto 23; abierto simplificado 10; abierto supersimplificado 4; negociado sin publicidad 5; derivado de acuerdo marco 5; sistema dinámico 7; encargos a medios 2 | API | verified |
| Con presupuesto sin IVA numérico | 126 | API | verified |
| Sin presupuesto (`budgetWithoutVAT` ausente o nulo) | 156 (155 de adjudicación y 1 sin estado) | API | not_available |
| Presupuesto sin IVA < 70.000 EUR (todos los estados) | 101 | API | verified |
| Licitaciones abiertas (36) con presupuesto < 70.000 EUR | 16 | API | verified |

### 5.2 Licitaciones abiertas de ICT con presupuesto < 70.000 EUR sin IVA

| Expediente | Órgano | Objeto | Presupuesto sin IVA | Con IVA (HTML) | CPV (HTML / referencia) | Publicación | En referencia PLACSP | Criterio de encaje | Estado |
|---|---|---|---|---|---|---|---|---|---|
| 962/2026 | Parlamento Vasco (Mesa) | Servicios de mantenimiento de equipos y aplicaciones informáticas | 45.700 | 55.297 | 50323000-5, 50324000-2, 72267100-0 / solo 50323000 | 24/11/2026 14:31 | Sí, `placsp-1044-20997611` | CPV 72267100 (mantenimiento de software) y palabras clave | verified en presupuesto y fecha. **Contradictory** en CPV (la referencia guarda solo uno) |
| 2026/CO_SSUM/0046 | Ayuntamiento de Vitoria-Gasteiz | Renovación soporte y mantenimiento de 10 licencias perpetuas CA-PLEX | 44.628,09 | 54.000 | 48218000-9 / 48218000 | 24/11/2026 14:25 | Sí, `placsp-1044-20997613` | CPV 48218000 (paquetes de software) | verified en HTML y referencia |
| 2026-02 | Fundación Vitoria-Gasteiz Araba Mobility Lab | Servicio integral de comunicación, difusión y gestión del entorno digital del Mobility Lab | 42.000 | — | no consultado en HTML / 79340000 (referencia) | 24/11/2026 (open data) | Sí, `placsp-1044-20997692` | **Frontera** (ai_generated): comunicación y difusión, no ICT en sentido estricto. Pendiente de criterio humano | pending_review |

Descartadas por importe (ICT, pero > 70.000 EUR): EJIE-2026-149 (205.811,14; CPV 72212481), EJIE-2026-154 (133.391,40; CPV 48920000), 2026/0052/071/09 (190.000; CPV 79341000, gestión de webs y redes sociales). Y no ICT: OS102610.009 (88.481,37; climatización de servidores, CPV 45331000).

### 5.3 Cruce con la referencia PLACSP (archivo de solo lectura)

Identificación de los registros de Euskadi en la referencia: por el dominio de la URL (`www.contratacion.euskadi.eus`). Hay 197 registros de Euskadi, todos del feed 1044, y 36 con `initial` = 24/11/2026. Coincide con los 36 que indica SOURCES.md.

| Comparación | Resultado | Estado |
|---|---|---|
| Licitaciones abiertas API (36) con registro EU de referencia 24/11 por URL exacta (`mainEntityOfPage` = `url`, clave `expjasoNNN`) | **36 / 36** | verified |
| Código API = `folder_id` de referencia | 36 / 36 | verified |
| Presupuesto API `budgetWithoutVAT` = `budget_ex` de referencia | 36 / 36 | verified |
| Título idéntico | 35 / 36. Difiere OS102610.009 (no revisado en detalle) | pending_review |
| Órgano por prefijo (entidad API al inicio del órgano de referencia) | 26 / 36. En 10 el nombre cambia (EJIE; "Salud" frente a "Gobierno Vasco - Dirección de Régimen Jurídico"; "Organización Central (Impulsora)" frente a OSAKIDETZA; "Hospital Universitario Cruces (Impulsora)" frente a OSAKIDETZA; "Departamento de Empleo, Inclusión Social e Igualdad" frente a Diputación Foral de Bizkaia; "Departamento de Recursos Generales de EITB" frente a Grupo EITB). Son nombres de entidad distintos, no identidades distintas | contradictory (naming) |
| Open data últimos 90 días (`contratos.json`, 536 registros) con fecha 24/11: 36 | 36 / 36 mismas claves que la API | verified |
| Open data 2026 (`kontratuak.json`), fecha 24/11: 282 | 282 / 282 mismas claves que la API | verified |
| Euskadi 24/11 de la API (282) sin registro de referencia (URL, expediente o título) | **246**, todos distintos de "Abierto" (adjudicación, formalización, finalizado, sin estado) | verified. Esperado: la referencia solo guarda licitaciones iniciales y rectificaciones |
| Licitaciones abiertas de Euskadi del 24/11 que no están en la referencia PLACSP | **0** | verified |

Anuncios de Euskadi del 24/11 que no están en la referencia y que tienen perfil ICT < 70.000 EUR (solo informativo; no son licitaciones abiertas):

| Expediente | Órgano | Objeto | Presupuesto sin IVA | Estado | Criterio |
|---|---|---|---|---|---|
| Eustat_Expte_CM_31_2026 | EUSTAT - Instituto Vasco de Estadística | Compra de la licencia de la herramienta "SABI" | 9.950 | Adjudicación | Sin registro de referencia por URL, expediente o título. Palabra clave "licencia" |
| 2024.10.SDA.037 | Departamento de Sistemas de EITB | Suministro Licencias Backup Exec | 5.500 | Formalizado / En ejecución | Sin registro de referencia por URL, expediente o título. Palabra clave "licencias" |

El filtro de palabras clave tiene falsos positivos (p. ej. "red", "digital") que descarté a mano.

## 6. Recomendación (ai_generated)

- **Rol de la API de Euskadi: contraste** de PLACSP feed 1044. Aporta fecha de primera publicación, estado, presupuesto sin IVA y enlace oficial. Coincide con PLACSP en 36/36 licitaciones abiertas del 24/11. No aporta CPV de licitaciones abiertas, ni presupuesto con IVA, ni valor estimado. Eso hay que sacarlo de la ficha HTML del anuncio o de PLACSP.
- **Rol del open data de Euskadi** (`contratos.json` de 90 días y `kontratuak.json` de 2026): contraste diario ligero. El catálogo indica actualización diaria ("Egunero"), con datos desde 01/01/2026 y actualización 30/11/2026 (página del dataset de 2026, medido en HTML).
- **Página de búsqueda del catálogo** (`catalogo/-/busqueda`): descartada. Bloqueada.
- **PLACSP** sigue siendo el primario. Ningún resultado de Euskadi justifica cambiarlo para el 24/11.

## 7. Qué no pude verificar

- **Presupuesto con IVA, valor estimado y CPV** solo los he visto en la ficha HTML de 2 de las 36 licitaciones abiertas. Las otras 34 tienen CPV solo de la referencia PLACSP, sin contrastar contra Euskadi.
- **156 anuncios sin presupuesto en la API** (not_available). No he abierto sus fichas HTML para comprobar si tienen importe.
- **Si los 246 anuncios no abiertos existen en PLACSP**: no tengo acceso a PLACSP fuera de la referencia, y la referencia solo guarda licitaciones iniciales. No puedo afirmar que falten en PLACSP.
- **Cobertura total de Euskadi**: no puedo afirmar que la API o el open data tengan todos los anuncios de contratación vascos. La cifra de 3.003 expedientes de PLACSP feed 1044 en noviembre no la he podido contrastar.
- **Frecuencia y licencia** del fichero de 90 días: no he leído su ficha. La frecuencia "Egunero" y la fecha de actualización son del fichero de 2026.
- **Título de OS102610.009** (difiere entre API y referencia): no revisado en detalle.
- **Swagger UI** en navegador: no lo he abierto. Leí la spec directamente del fichero JSON que carga la página.
- **Ruta del RSS de `tT:anuncio_contratacion`**: no la he pedido. El RSS que probé devolvió ítems de tablón electrónico, no de contratación.
- **El 403 del catálogo de búsqueda** se midió en tres intentos (curl y dos navegadores) entre las 09:30 y las 09:40. No sé si cambia con el tiempo ni con otras horas.
- **robots.txt de www.euskadi.eus** no lo leí antes de la única petición al RSS (fila 21).
- **Incumplimiento de robots.txt** en dos peticiones a paginación del catálogo (filas 14 y 14b). Lo declaro como error mío; no lo he repetido.

## Ficheros de muestra (carpeta de trabajo, solo lectura para el proyecto)

Carpeta: `C:/Users/lPent/AppData/Local/Temp/claude/dae05d87f38acd3d/74c52583-720a-44c4-8a97-660300067877/scratchpad/rv2/RV2-H2/`

- `procurements-spec.json`: especificación OpenAPI de la API de contratación.
- `notices-all/page-01.json` ... `page-45.json` y `notices-all-merged.json`: anuncios de la API (2.231).
- `notices-first24.json`: los 282 anuncios del 24/11 (API).
- `open-tenders-24.json`: las 36 licitaciones abiertas con presupuesto, CPV y clave de referencia.
- `ict-triage-282.json`: clasificación de los 282 (estado, presupuesto, palabras clave, presencia en referencia).
- `od/ultimas90-contratos.json`: open data de 90 días (536 registros).
- `od/kontratuak2026.json`: open data de 2026 (108.402 registros, 254 MB).
- `od2026-24-records.json`: los 282 registros del 24/11 del open data 2026.
- `browser2-results.json`, `browser2-ds_contrataciones_p1.png`, `browser-busqueda-headful.png`: capturas y listados del catálogo en Chrome.
- `notice-962.html`, `notice-0046.html`: fichas HTML de los dos anuncios verificados.
- `eus-sparql-list.txt`, `sparql-contr4.json`: datasets de contratación en el SPARQL de Euskadi.
- `contracts-by-notice-962.json`: respuesta vacía del endpoint de contratos para un anuncio abierto.
- Scripts (en `.../rv2/tools/RV2-H2-*.cjs`): paginación, cruce, triage de ICT, navegador.
