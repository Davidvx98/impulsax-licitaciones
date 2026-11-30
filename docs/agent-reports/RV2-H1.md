# RV2-H1: datos.gob.es (API oficial, SPARQL y descargas directas)

Agente: RV2-H1 (Haiku), supervisor RV2-S. Ronda RV2. Fecha de ejecución: 30/11/2026, entre las 09:28 y las 09:50 (hora de Madrid). Solo lectura: no se ha modificado código, datos ni PROGRESS.md.

## 1. Resumen

- **Método que funcionó:** API Linked Data oficial de datos.gob.es (`/apidata/...`, HTTP 200 con el User-Agent del proyecto), endpoint SPARQL oficial (`/virtuoso/sparql`, HTTP 200) y descargas directas de los portales de origen. **No hizo falta Chrome ni puppeteer**: ningún endpoint de datos.gob.es devolvió el desafío de Incapsula en esta ejecución. La ronda anterior (respuesta de 212 bytes con curl/WebFetch) no se ha reproducido; no sé la causa exacta (puede que fuera una petición sin User-Agent de navegador).
- **Parámetro `q=` del API:** el Swagger oficial no documenta `q=`. Las búsquedas válidas son `/catalog/dataset/title/{title}`, `/keyword/{keyword}`, `/publisher/{id}`, `/theme/{id}`, `/format/{format}`, `/modified/begin/{b}/end/{e}`. El error "unknown shortname" de la ronda anterior no se ha vuelto a probar con `q=`.
- **Resultado principal para 24/11/2026:** la única fuente de tipo (b) actualizada en 2026 con registros de esa fecha es **Navarra, "Anuncios licitaciones"** (CKAN datastore): **4 registros**. Los 4 ya están en la referencia PLACSP (feed 1044, URL `hacienda.navarra.es/sicpportal`). **0 registros fuera de PLACSP; 0 ICT < 70.000 EUR.**
- **Las "Relación de licitaciones" de EPRINSA** (48 municipios cordobeses y la Diputación de Córdoba) tienen `modified` = 02/11/2026, pero **sus datos terminan en 2022-11-30** (Diputación: 2023-04-28). Son históricas aunque el metadato diga 2026.
- **Los 4 URLs pendientes de la ronda anterior:** Hacienda (a, PLACSP), Añora (c, histórica), Conquista (c, histórica), Cáceres 2025 (c, solo 2025). Detalle en el apartado 5.

## 2. Endpoints probados

| # | URL / operación | Método | HTTP | Hora | Resultado y estado |
|---|---|---|---|---|---|
| 1 | https://datos.gob.es/es/apidata | GET (curl, UA proyecto) | 200 (66.506 B, text/html) | 09:29 | Página de documentación con Swagger. verified |
| 2 | https://datos.gob.es/swagger/api.json | GET | 200 (56.853 B) | 09:30 | Swagger 2.0, `basePath=/apidata`. Operaciones: `/catalog/dataset`, `/title/{title}`, `/publisher/{id}`, `/theme/{id}`, `/keyword/{keyword}`, `/format/{format}`, `/modified/begin/{b}/end/{e}`, `/distribution/...`, `/catalog/publisher`, `/catalog/theme`. Parámetros: `_sort`, `_pageSize` (máx. 200), `_page` (base 0). verified |
| 3 | https://datos.gob.es/apidata/catalog/dataset.json?_pageSize=1 | GET | 200 (3.326 B) | 09:29 | Formato `linked-data-api` 0.2. verified |
| 4 | https://datos.gob.es/apidata/catalog/dataset/title/licitaci.json?_pageSize=200 | GET | 200 (512 KB) | 09:30 | **98 datasets en 1 página** (sin `next`). Búsqueda por subcadena, sin distinguir mayúsculas ni tildes. verified |
| 5 | .../dataset/title/perfil.json?_pageSize=200 | GET | 200 | 09:33 | 218 datasets en 2 páginas. verified |
| 6 | .../dataset/title/contrat.json?_pageSize=200 | GET | 200 | 09:34 | Cortado a 10 páginas (2.000 items). **No exhaustivo.** not_available (por mi límite) |
| 7 | .../dataset/keyword/licitaciones.json?_pageSize=200 | GET | 200 | 09:32 | Cortado a 10 páginas (2.000 items). **No exhaustivo.** |
| 8 | .../dataset/{slug}.json (198 slugs candidatos) | GET | 198 × 200 | 09:37–09:41 | Metadatos y distribuciones de cada dataset. verified |
| 9 | .../catalog/publisher.json?_pageSize=200 | GET | 200 (2 páginas) | 09:34 | Devuelve solo URIs de organismo (239), **sin nombre**. Los nombres se han resuelto con SPARQL. |
| 10 | https://datos.gob.es/es/sparql (página del punto SPARQL) | GET | 200 (65.452 B) | 09:31 | Grafos: `http://datos.gob.es/catalogo` y `http://datos.gob.es/nti`. Endpoint del formulario: `/virtuoso/sparql`. verified |
| 10b | https://datosabiertos.navarra.es/api/3/action/resource_show?id=dda1af7c-0dcd-4992-9852-ded6b1e7625d | GET (CKAN) | 200 (1.929 B) | 09:41 | `coverage-date-from-1` 2026-01-01, `coverage-date-to-1` 2026-11-28, `last_modified` 2026-11-29, `datastore_active` true, formato CSV. verified |
| 11 | https://datos.gob.es/virtuoso/sparql (SELECT, `format=application/sparql-results+json`) | GET | 200 (0,3–1,9 MB según consulta) | 09:31–09:48 | Ver apartado 4. verified |
| 12 | https://datos.gob.es/robots.txt | GET | 200 (8.390 B) | 09:29 | No prohíbe `/apidata/` ni `/virtuoso/sparql`. Prohíbe `*/catalogo/*.csv`, `*/catalogo/*.rdf`, `*/catalogo/*.jsonld` y `*/node/*`; no he pedido ninguna página `/catalogo/` ni esos formatos. |

**Paginación (importante):** el enlace `next` que devuelve la API **no incluye `_pageSize`**. Si se sigue tal cual, la página vuelve a tamaño por defecto (unos 10-15 items). Hay que añadir `&_pageSize=200` a cada `next`. Lo he corregido en mi script tras una primera pasada incorrecta.

**Límites observados:** ~1 petición por segundo al API de datos.gob.es, unas 220 peticiones en total, sin HTTP 429 ni 503 ni cabeceras de límite. No he medido cabeceras de cuota.

## 3. Campos disponibles y mapeo

Dataset (API `/apidata/catalog/dataset/{slug}.json`): `_about` (URI), `title`, `description`, `publisher` (URI de organismo), `modified`, `issued`, `accrualPeriodicity`, `keyword`, `theme`, `distribution[]` (`accessURL`, `format.value`, `title`), `identifier`.

Mapeo a nuestro modelo (ai_generated, orientativo):

| Campo datos.gob.es | Campo del proyecto | Nota |
|---|---|---|
| `title` | título del anuncio | solo a nivel de dataset; el registro se obtiene del distribution |
| `publisher` + foaf:name (SPARQL) | `org` | nombre por SPARQL, no por el API |
| `modified` | fecha de metadato | **no** es la fecha de los datos (ver EPRINSA) |
| `accessURL` / `format` | enlace a la fuente | |
| base sin IVA | no existe en el dataset | depende del recurso (Navarra: `PrecioLicitacion`, IVA no especificado → not_specified) |
| CPV | sí en Navarra (`CPV`), no en EPRINSA ni Bilbao | |

## 4. Catálogo de candidatos (títulos sobre licitaciones)

**Cobertura de la búsqueda:** SPARQL con REGEX sobre `dct:title` (`licitaci|perfil.*contratante|anuncio.*licit|plataforma de contrat|contratos? (menores|mayores|publicad)|adjudicaci|contratante`) devuelve 2.069 filas, sin llegar al LIMIT 5000 (cobertura completa de títulos). Búsqueda sobre `dct:description` con "licitaci" (no título): 337 datasets, casi todos "Adjudicatarios" de EPRINSA, Euskadi o Navarra (ya cubiertos o no relevantes). Hay 198 datasets candidatos con metadatos del API (`api-ds-summary.json`).

**Clasificación.** (a) = PLACSP redundante; (b) = fuente regional/local que quizá está fuera de PLACSP; (c) = histórica. "Vigente 2026" se comprueba abriendo los datos, no con `modified`.

| Publicador | Dataset | `modified` (metadato) | Distribuciones (formato, host) | Datos reales | Clase | Estado |
|---|---|---|---|---|---|---|
| Comunidad Foral de Navarra | Anuncios licitaciones (DAILY) | 13/11/2026 | CKAN datastore (csv, json, xlsx...), datosabiertos.navarra.es | Cobertura 2026-01-01 a 2026-11-28; 1.791 registros; 24/11/2026: 4 | (b), solapado con PLACSP feed 1044 | verified |
| Comunidad Foral de Navarra | Adjudicaciones licitaciones (DAILY) | 13/11/2026 | CKAN datastore | 2.348 registros; sin campo de fecha de publicación | (b) adjudicaciones, no anuncios | verified (no filtrable por fecha) |
| Comunidad Foral de Navarra | Anuncios / Adjudicaciones licitaciones 2025 (ANNUAL) | 10/06/2026 | CKAN | Año 2025 | (c) | pending_review (no descargado) |
| Ministerio de Hacienda | 6 datasets de PLACSP (licitaciones perfiles, agregación, contratos menores, consultas preliminares, encargos, perfiles) | sin fecha | zip + Atom `contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_643/...` | No descargado (tamaño no medido) | (a) | verified por metadatos |
| 48 ayuntamientos cordobeses (incl. Añora y Conquista) + Diputación de Córdoba (EPRINSA) | Relación de licitaciones (49 datasets) y Adjudicaciones (43 datasets); los 92 JSON descargados | 02/11/2026 (todos) | JSON, XML, CSV, XLSX; `enlaza.eprinsa.es` | **Máx. fecha 2022-11-30** (Diputación: 2023-04-28). 4.546 registros; **0 con fecha de 2026** | (c) | verified |
| Ayuntamiento de Lorca | Perfil del contratante 2013–2021 | 17/07/2024 y 13/11/2026 | JSON, XML, CSV, XLS, HTML (`datos.lorca.es`) | 2014–2021; máx. 2022-02-28 (2021); 2013 vacío | (c) | verified |
| Diputación Foral de Gipuzkoa | Perfil del contratante | 11/11/2026 | XML (`api.gipuzkoairekia.eus`) | Fechas 2011–2017 | (c) | verified |
| Gobierno de Aragón | Anuncios del Perfil del Contratante | 10/03/2026 | JSON/XML/CSV (`opendata.aragon.es`) | Preview (10 filas, todas 2021-02-12). No descargué el fichero completo | (c) | not_available (solo preview) |
| Xunta de Galicia | Próximas mesas de contratación / Últimos días de presentación de ofertas (Plataforma de Contratos Públicos de Galicia) | 06/11/2026 | RSS (`abertos.xunta.gal`) | Items hasta 30/11/2026. **Sin items de 24/11/2026.** Son eventos (mesas, plazos), no anuncios iniciales | (b) de contexto | verified |
| Ayuntamiento de Terrassa | Contratos i licitaciones (CSV, feed de contractaciopublica.cat) | sin fecha | CSV (`opendata.terrassa.cat`) | 463 filas; estados formalized/awarded/void; start_date máx. 2026-11-08; **0 filas de 24/11** | (b) (adjudicaciones y formalizaciones) | verified |
| Ayuntamiento de Terrassa | Perfil de contratante | sin fecha | CSV | Fechas 2006–2015 | (c) | verified |
| Ayuntamiento de Bilbao | Licitaciones en plazo abierto | 29/05/2024 | CSV (`bilbao.eus/opendata`, estados=3) | 7 licitaciones abiertas con expedientes 2026-xxxxxx. **Sin columna de fecha de publicación** | (b) vigente 2026, sin fecha | verified (contenido) / not_available (fecha) |
| Ayuntamiento de Arganda del Rey | Contratos publicados en PLACSP. Ayuntamiento | 12/11/2026 | CSV con `;`/tab (`datosabiertos.ayto-arganda.es`) | 2026, "Fecha actualización" máx. 2026-11-20; 0 de 24/11 | (a) derivado de PLACSP | verified |
| Ayuntamiento de Arganda del Rey | Licitaciones perfil contratante 2015–2017 | 23/04/2018 | XLS/JSON/CSV | Histórica | (c) | pending_review (no descargado) |
| Ayuntamiento de San Lorenzo de El Escorial | Licitaciones en Plataforma de contratación del Estado (ANNUAL) | 05/02/2026 | XLSX/CSV | Título "Plataforma de contratación del Estado", año 2025 | (a) | pending_review (no descargado) |
| Ayuntamiento de Cáceres | Licitaciones del Ayto de Cáceres año 2025 | 25/05/2026 (emitido 13/03/2026) | CSV con `;` (`opendata.caceres.es`) | 121 filas; ANUALIDAD 2025 (105 filas válidas); 0 fechas de 2026 | (c) | verified (ver apartado 6) |
| Ayuntamiento de Cáceres | Perfil del Contratante Cáceres | 13/09/2019 | CSV/JSON | 2019 | (c) | pending_review (no descargado) |
| Ayuntamiento de Ponferrada | Licitaciones (2018–2023) | 15/12/2024 | XLSX (`opendata.ponferrada.org`) | Nombre del fichero "2018-a-2023"; no se han podido leer las fechas (xlsx sin años legibles) | (c) | not_available |
| Ayuntamiento de Pozuelo de Alarcón | Contratación y licitación pública | 29/02/2024 | CSV | Contratos menores 1T 2023 | (c) | verified |
| Ayuntamiento de Málaga | Perfiles del contratante (14 RSS) | 2014 | RSS (`rss.malaga.eu`) | 2014 | (c) | pending_review (no descargado) |
| Diputación Provincial de Málaga | Registro de Licitaciones | sin fecha | JSON/XML/XLSX (`opendata.malaga.es`) | GET devuelve HTTP 202 con cuerpo vacío | — | not_available |
| Universidades (UCM, UVA, UAM, UC3M, UHU, URJC) | UniversiDATA "Licitaciones de contratos mayores" | jul-2026 y feb-2026 (algunos) | HTML en universidata.es (no CSV directo) | UCM: "semestre-1-2025"; UC3M: página "Cuenta de usuario" | (c) | not_available |
| Junta de Andalucía | Licitaciones publicadas 2018–2023 (zip); Contratación menor 2025/2026 | 2022–2025 | zip, juntadeandalucia.es | Histórica o contratos menores (no son licitaciones) | (c) | pending_review |
| Generalitat, Madrid, Murcia, Cantabria, Baleares, Canarias, Euskadi, Senado, Asturias, ICO, autoridades portuarias, Zenodo/NextProcurement | Estadísticas, adjudicaciones, perfiles antiguos | varias | varias | Excluidos (no son anuncios de licitación) o históricos | (c) o fuera de alcance | pending_review |

## 5. Los 4 URLs pendientes de la ronda anterior

| URL | Publicador | Clase | Qué he comprobado |
|---|---|---|---|
| https://datos.gob.es/es/catalogo/e05250001-licitaciones-publicadas-en-los-perfiles-del-contratante-ubicados-en-la-plataforma-de-contratacion-del-sector-publico-excluyendo-los-contratos-menores | Ministerio de Hacienda | **(a) PLACSP** | API 200. Distribuciones: `hacienda.gob.es/.../LicitacionesContratante.aspx` (zip) y `contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3.atom` (el feed 643 del proyecto). No descargado (tamaño no medido). |
| https://datos.gob.es/es/catalogo/l01140060-relacion-de-licitaciones1 | Ayuntamiento de Añora | **(c)** | API 200, modificado 02/11/2026. JSON 2.410 B (`enlaza.eprinsa.es/file/datahub/55f11ca2-....json`, HTTP 200): **11 registros; entity_ts de 2022-02-01 a 2022-11-30**. Sin registros de 2026. |
| https://datos.gob.es/es/catalogo/l01140207-relacion-de-licitaciones1 | Ayuntamiento de Conquista | **(c)** | API 200, modificado 02/11/2026. JSON 2.171 B (HTTP 200): **10 registros, máx. 2022-11-30**. |
| https://datos.gob.es/ca/catalogo/l01100377-licitaciones-del-ayto-de-caceres-ano-2025 | Ayuntamiento de Cáceres | **(c)** | API 200, modificado 25/05/2026. Un recurso CSV/XLSX en `opendata.caceres.es`. Intento 1 (Node fetch): "fetch failed". Intento 2 (curl, mismo recurso): **HTTP 200, 56.186 B**, CSV con BOM y `;`, 15 columnas, 121 filas. ANUALIDAD = 2025 en 105 filas válidas (el resto son filas desplazadas). No hay fecha de 2026. Columna `PCSP` con enlaces a PLACSP (indica que el contrato también está en PLACSP). |

El segundo recurso de Cáceres (`dataset=pproc:Contract&format=csv`, perfil del contratante) falló con "fetch failed" en un único intento, y no lo he reintentado.

## 6. Cruce de 24/11/2026

### 6.1 Navarra, "Anuncios licitaciones" (fuente de tipo b)

- Llamada: `https://datosabiertos.navarra.es/api/3/action/datastore_search?resource_id=dda1af7c-0dcd-4992-9852-ded6b1e7625d&filters={"FechaPublicacion":"24/11/2026"}&limit=32000`. HTTP 200 (4.704 B), 09:43. Estado: verified.
- Recuento: **4 registros** (`total` = 4). La fecha de publicación es el campo `FechaPublicacion` (formato dd/mm/aaaa). Muestra en `RV2-H1/nav-2026-11-24.json`.
- Campos: Entidad, Organo, Modalidad, TipoContrato, Procedimiento, CriterioAdjudicacion, BreveDescripcion, PrecioLicitacion, ValorEstimado, FechaPublicacion, codigoNUTS, LugarEjecucion, Estado, Motivo, PlazoEjecucion, CPV. **No hay campo de expediente ni de IVA**: `PrecioLicitacion` = not_specified en cuanto a IVA.

| `_id` | Entidad | Objeto (resumen) | PrecioLicitacion | ValorEstimado | CPV | ICT | < 70.000 sin IVA |
|---|---|---|---|---|---|---|---|
| 656 | Ayto. Tudela | Obras de reforma de instalación de climatización de la casa consistorial | 422.221,43 | 464.443,57 | 45331000 | No (CPV de climatización, sin palabras clave ICT) | No |
| 657 | Ayto. Tudela | Suministro de plantas para los jardines (2027) | 67.526,25 | 74.278,88 | 03121100 | No | Sí (IVA no especificado) |
| 766 | Ayto. Artajona | Gestión del bar del polideportivo y piscinas | 2.000,00 | 2.000,00 | 55100000 | No | Sí (IVA no especificado) |
| 1354 | Cendea de Olza | Conservación y renovación del parque infantil de Arazuri | 74.382,14 | 74.382,14 | 43325000 | No | No |

**ICT (CPV 48*/72* o palabras clave): 0. ICT < 70.000 EUR: 0.**

### 6.2 Cruce con la referencia PLACSP (`placsp-2026-11-24-reference.json`)

Los 4 registros de Navarra están en la referencia. Criterios usados: importe exacto (`budget_ex`) + órgano + CPV + objeto. No hay expediente en Navarra, así que el `folder_id` no se puede cruzar directamente.

| Navarra `_id` | Clave en referencia | `budget_ex` | Órgano (referencia) | CPV | Objeto (referencia) | `file` / `reason` | Criterios |
|---|---|---|---|---|---|---|---|
| 656 | placsp-1044-20987030 | 422.221,43 | Junta de Gobierno Local | 45331000 | "Reforma deinstalación de climatización pra la Casa Consistorial de Tudela" | discarded / sin_senal_tic | importe exacto + órgano + CPV + objeto |
| 657 | placsp-1044-20997622 | 67.526,25 | Junta de Gobierno del Ayuntamiento de Tudela | 03121100 | "Suministro de Plantas para el Ayuntamiento de Tudela 2027" | discarded / sin_senal_tic | importe exacto + órgano + CPV + objeto |
| 766 | placsp-1044-20997759 | 2.000 | Ayuntamiento de Artajona | 55100000 | "Gestión bar piscinas polideportivo municipal de Artajona" | discarded / sin_senal_tic | importe exacto + órgano + CPV + objeto |
| 1354 | placsp-1044-20997621 | 74.382,14 | Alcalde del Ayuntamiento de Cendea de Olza/Oltza Zenea | 43325000 | "Conservación, mantenimiento y renovación integral del parque infantil ... Arazuri" | discarded / sin_senal_tic | importe exacto + órgano + CPV + objeto |

- Feed 1044 de la referencia: sus URLs son `hacienda.navarra.es/sicpportal/mtoAnunciosModalidad.aspx?...`, es decir, la plataforma de Navarra. **Los 4 registros de Navarra del 24/11 no son "fuera de PLACSP": ya están en la referencia.** Lo que sí queda claro es que el dataset de datos.gob.es replica el feed 1044 de Navarra, no añade anuncios nuevos.
- **Registros de Navarra fuera de la referencia: 0 de 4.**

### 6.3 Otras fuentes de tipo (b) sin registros de 24/11

- **Bilbao (CSV "plazo abierto"):** 7 licitaciones abiertas con expedientes 2026, sin fecha de publicación. Ninguna cumple ICT y < 70.000 sin IVA: la de 40.431,20 (asistencia técnica para protocolo contra la violencia machista) y las de 27.371,07 (veterinaria) y 43.879,63 (medios de cultivo) no son ICT. Cruce: no aplicable con 24/11 (fecha no disponible). not_available.
- **Terrassa (contratos):** 0 filas con `start_date` = 2026-11-24 (máx. 2026-11-08). Son adjudicaciones y formalizaciones, no anuncios iniciales. verified.
- **Galicia (RSS):** 0 items de 24/11/2026 (busqué "24 nov. 2026" y "2[345] nov. 2026" en los dos feeds). verified.
- **Arganda (PLACSP derivado):** 0 registros de 24/11 (Fecha actualización máx. 2026-11-20). verified.

## 7. Fallos y bloqueos

| Recurso | Método | HTTP / error | Cuerpo (extracto) | Reintentos | Estado |
|---|---|---|---|---|---|
| datosabiertos.navarra.es `datastore_search_sql` | GET con SQL | **403** | Página WAF "Contenido Bloqueado", "Incident Id: ..." | 1 (no reintentado ni eludido) | bloqueada (WAF del portal). Propuesta: usar `datastore_search` con `filters` (ya funciona) |
| datosabiertos.navarra.es `datastore_search` sobre el recurso de Adjudicaciones | GET con filters | **409** | `{"error":{"filters":["invalid value \"FechaPublicacion\""]}}` | 2 (la segunda sin filtros, 200 con 2.348 registros) | no hay campo de fecha en ese recurso |
| opendata.caceres.es (CSV 2025) | Node fetch | "fetch failed" | — | 1 + 1 con curl (200) | verified con curl |
| opendata.caceres.es (GetData CSV, perfil) | Node fetch | "fetch failed" | — | 1 | not_available |
| opendata.malaga.es (Registro de Licitaciones) | GET | **202**, cuerpo vacío | — | 1 | not_available |
| universidata.es (6 recursos) | GET | 200 text/html | página de recurso, sin CSV directo; la de UC3M es "Cuenta de usuario" | 1 | not_available. No he intentado ninguna sesión ni login |
| datos.lorca.es perfil 2013 | GET | 200, 2 bytes (`[]`) | vacío | 1 | verified (sin datos) |

Sin HTTP 429, sin captchas, sin desafíos de Incapsula. No he usado técnicas de evasión, ni proxies, ni puppeteer.

## 8. Tamaño de descargas (ficheros > 50 MB)

Ninguno. El mayor fichero descargado: Gipuzkoa XML (656 KB) y Arganda/Terrassa CSV (≈330 KB). El Atom de PLACSP (Hacienda) no se ha descargado: su tamaño no lo he medido.

## 9. Recomendación de rol (ai_generated, propuesta de RV2-S)

| Fuente | Rol propuesto | Motivo |
|---|---|---|
| Navarra "Anuncios licitaciones" (CKAN datastore) | **contrast** | Vigente 2026 y filtrable por `FechaPublicacion`. Replica el feed 1044 de PLACSP: útil para comprobar la cobertura del feed 1044 de Navarra, no para ampliar el universo |
| Navarra "Adjudicaciones licitaciones" | discard | Adjudicaciones, sin campo de fecha de publicación |
| EPRINSA "Relación de licitaciones" / "Adjudicaciones" (92 datasets descargados) y "Adjudicatarios" (no descargados, mismo host) | discard | Datos hasta 2022-2023 aunque el metadato diga 2026 |
| Galicia RSS (mesas y plazos) | discard | No son anuncios iniciales |
| Terrassa contratos | contrast (futuro) | Vigente, pero adjudicaciones y formalizaciones; no hay 24/11 |
| Bilbao "plazo abierto" | contrast | Vigente 2026, pero sin fecha de publicación: no se puede usar para el universo del 24/11 |
| Hacienda PLACSP (6 datasets) | discard (redundante) | Clase (a) |
| Cáceres 2025, Lorca, Gipuzkoa, Aragón, universidades, Terrassa perfil | discard | Históricas |

## 10. Qué no pude verificar

- **Bilbao:** no tiene columna de fecha de publicación; no puedo decir si alguna de las 7 es del 24/11.
- **Aragón:** solo he visto la preview (10 filas, todas de 2021-02-12). El fichero completo no lo he descargado.
- **Universidades (UniversiDATA):** las páginas que he obtenido son HTML de recurso; no he conseguido los CSV. No he intentado login.
- **Ponferrada (xlsx):** no he podido leer las fechas del fichero.
- **Málaga (Registro de Licitaciones):** HTTP 202 sin cuerpo. No lo he reintentado.
- **Terrassa:** `start_date` no es la fecha de publicación del anuncio; no puedo afirmar nada sobre la publicación inicial.
- **Navarra:** `PrecioLicitacion` no dice si incluye IVA; no hay expediente. El cruce se apoya en importe + órgano + CPV + objeto.
- **Cobertura del catálogo:** `title/contrat` y `keyword/licitaciones` están cortados a 2.000 items. El SPARQL por título sí es completo (no llegó al LIMIT), pero los datasets que solo nombran "licitación" en la descripción son 337, y no los he revisado uno a uno.
- **Consultas de 24/11 en todos los datasets (b):** solo he comprobado los que tienen registros con fecha. Galicia y Terrassa tienen fechas, pero no 24/11. Bilbao no tiene fecha.
- **Acceso:** no he probado puppeteer ni Chrome. El desafío de Incapsula de la ronda anterior no se ha reproducido.

## Muestras guardadas

Carpeta: `C:/Users/lPent/AppData/Local/Temp/claude/dae05d87f38acd3d/74c52583-720a-44c4-8a97-660300067877/scratchpad/rv2/RV2-H1/`

- `swagger.json`, `apidoc.html`, `sparqlpage.html`: documentación oficial.
- `ds1.json`, `t1.json` (title licitaci), `title-licitaci-p0.json`, `kw-licitaciones-p0.json`: respuestas del API.
- `api-ds/*.json` (198 datasets), `api-ds-summary.json`, `api-groups.txt`, `candidates-all.json`, `candidates-filtered.json`, `ds-sparql-selected.json`.
- `sp-dist.json`, `sp-datasets.json`, `sp-desc.json`, `sp-pubnames.json`: SPARQL.
- `nav-2026-11-24.json` (4 registros), `nav-total.json`, `nav-adj-fields.json`, `nav-adj-2026-11-24.json` (cuerpo del 409), `nav-sql-nov.json` (cuerpo del 403, WAF).
- `dl/`: descargas (EPR-* 92 JSON, ARG-99, BIL-110, TER-4/5, GAL-2/3, GIP-113, LORCA-*, POZ-100, PON-98, UNI-*, `cac-retry.bin`).
- `crawl-log.txt`, `api-ds-log.txt`, `dl-log-fetch-list2.txt`: logs con hora, HTTP y tamaño.
- Scripts en `C:/Users/lPent/AppData/Local/Temp/claude/dae05d87f38acd3d/74c52583-720a-44c4-8a97-660300067877/scratchpad/rv2/tools/RV2-H1-*.cjs`.
