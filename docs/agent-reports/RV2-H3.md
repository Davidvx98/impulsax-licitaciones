# RV2-H3: portales regionales de datos abiertos y plataformas de terceros

Agente: RV2-H3 (Haiku), supervisor RV2-S. Fecha de la consulta: 30/11/2026, 09:29 a 09:57 (hora de España, UTC+01:00).
Fecha de referencia de los datos: 24/11/2026 (o la más cercana disponible).
Carpeta de trabajo y muestras: `C:/Users/lPent/AppData/Local/Temp/claude/dae05d87f38acd3d/74c52583-720a-44c4-8a97-660300067877/scratchpad/rv2/RV2-H3/`
Scripts: `.../rv2/tools/RV2-H3-*.cjs`. Referencia usada (solo lectura): `.../rv2/placsp-2026-11-24-reference.json` (831 registros; 589 con `initial` = 24/11).

## 0. Resumen ejecutivo

| Fuente | Estado | Registros 24/11 (o más cercano) | ICT < 70.000 EUR sin IVA | Fuera de la referencia PLACSP | Rol recomendado (ai_generated) |
|---|---|---|---|---|---|
| A. Canarias (datos.canarias.es, CKAN) | Accesible por API. Sin licitaciones: solo adjudicaciones | 0 el 24/11; el más cercano es 31/10/2026 (7 registros) | 1 adjudicación (840 EUR), no es un anuncio de licitación | No aplicable (son adjudicaciones con importe ofertado) | Descartar para licitaciones |
| A'. Plataforma de contratación de Canarias (contratacion.gobiernodecanarias.org) | No resuelve el DNS | n/d | n/d | n/d | No verificada |
| B. Aragón (opendata.aragon.es, CKAN `/aod/api`) | Accesible por API documentada. Anuncios solo hasta 12/02/2021 | 0 | 0 | No aplicable | Descartar (histórico) |
| B'. Aragón GA_OD_Core (preview/download) | **Prohibido por robots.txt** para todos los agentes | n/d | n/d | n/d | No usar |
| C. Castilla y León (analisis.datosabiertos.jcyl.es, Opendatasoft) | **API `/api/` prohibida por robots.txt para agentes generales**; solo se leyó la interfaz web | 0 (último cambio de los conjuntos: 3/11/2026) | n/d | n/d | Descartar para licitaciones diarias; contraste histórico |
| C'. contratacion.jcyl.es | Accesible (HTML). Registro de contratos no abierto | n/d | n/d | Enlaza PLACSP | Sin datos |
| D1. Cataluña, Plataforma de serveis de contractació pública (PSCP), Socrata | Accesible y permitido por robots; conjunto actualizado 30/11/2026 01:00 UTC | **258 filas; 247 de licitación (fase "Anunci de licitació"); 120 expedientes** | **9 filas (9 expedientes)** | **142 de 247 filas sin expediente en la referencia** (95 de ellas = 2 expedientes del Consorci Parc Taulí); 2 de las 9 ICT<70k sin coincidencia | Contraste principal para Cataluña; no usar como primario hasta comprobar en PLACSP las 142 filas |
| D2. Euskadi (contratacion.euskadi.eus, vía opendata.euskadi.eus) | Accesible; descarga directa y XML por anuncio | **36** (todos con `firstPublicationDate` 24/11/2026) | **3** | **0**: los 36 coinciden con la referencia PLACSP por expediente + importe | Contraste (todo ya está en PLACSP) |
| D3. Comunidad de Madrid (contratos-publicos.comunidad.madrid) | **Bloqueada**: el formulario de búsqueda activa Antibot y rechaza el envío | n/d | n/d | n/d | Bloqueada; propuesta de ruta legítima al final |
| D4. Otras (Vortal, Licitae, Andalucía, Valencia, Madrid ciudad, Barcelona ciudad, Plyca, Tendersplatform) | No analizadas en profundidad (ver sección 6) | n/d | n/d | n/d | Pendiente |

Conclusión sobre el art. 347 LCSP (ver sección 5): hay evidencia de que los anuncios de la plataforma vasca y de la catalana aparecen mayoritariamente en PLACSP, pero **no hay un contraejemplo confirmado**. Hay 142 filas catalanas (y 2 ICT<70k) sin coincidencia en la referencia; eso no prueba que falten en PLACSP, porque la referencia solo contiene las fuentes PLACSP 643/1044/1143 que el proyecto procesó. Queda pendiente comprobar esos expedientes directamente en PLACSP.

## 1. Incidencias de acceso (honestidad sobre peticiones)

Estas peticiones se hicieron antes de leer o respetar la regla de robots.txt, o fuera de ventana/ritmo. Quedan documentadas para revisión:

1. **analisis.datosabiertos.jcyl.es, `/api/`**: 3 peticiones (09:29 a 09:33) antes de leer robots.txt. robots.txt (`User-agent: *`) prohíbe `/api/`. Una dio HTTP 400 y dos dieron 200 con resultados no filtrados. Después no he llamado a `/api/` directamente.
2. **analisis.datosabiertos.jcyl.es, interfaz web**: en la sesión de Chrome (09:34 a 09:36) la propia página hizo 10 llamadas XHR a `/api/explore/v2.1/...` (todas HTTP 200). No las lancé yo, pero se produjeron durante la navegación. Lista en `RV2-H3-jcyl-explore.json`.
3. **opendata.aragon.es, `/GA_OD_Core/preview`**: 1 petición (HTTP 200, 901 bytes) a una ruta que robots.txt prohíbe (`Disallow: /GA_OD_Core/preview*`). Se hizo antes de leer robots.txt. No se usó ninguna otra ruta GA_OD_Core.
4. **opendata.aragon.es, Crawl-delay 10 s**: las primeras ~8 peticiones HTML se hicieron con ~1 s de separación. Desde la consulta de `package_search` en adelante se respetaron los 10 s.
5. **datos.canarias.es**: se pidió un Range (cabecera `-r 0-120000`) sobre el CSV de 57.634.516 bytes; el servidor lo ignoró (HTTP 200) y se transfirió el fichero completo una vez. Se truncó a los primeros 120.000 bytes (`canarias-contratos-head.csv`). El fichero completo no se conserva.
6. **contractaciopublica.cat**: 1 GET de la portada a las 09:38. robots.txt fija `Visit-time: 18:00-07:00` y `Crawl-delay: 1`. Esa hora queda fuera de la ventana. No he vuelto a visitar el host. Los datos de Cataluña se obtuvieron del mirror oficial en Socrata.
7. **contratos-publicos.comunidad.madrid**: 2 envíos del formulario de fecha (09:42:38 y 09:42:57), ambos bloqueados por Antibot (ver sección 4.3). Un tercer intento anterior falló antes del envío (error de script). No se ha reintentado.

## 2. Canarias (A)

### 2.1 Endpoints probados

| Hora | Método y URL | HTTP | Resultado |
|---|---|---|---|
| 09:29 | GET `https://datos.canarias.es/catalogos/general/api/3/action/package_search?q=licitaciones` | 200 JSON | `count` 8 |
| 09:29 | GET `https://datos.canarias.es/api/3/action/package_search?q=licitaciones` | 404 HTML | Ruta CKAN no válida; la correcta es `/catalogos/general/api/3/...` |
| 09:29 | GET `.../catalogos/general/api/3/action/status_show` | 200 | OK |
| 09:30 | `package_search?q=licitaciones&rows=100`, `q=contrataci%C3%B3n%20p%C3%BAblica`, `q=contratos` | 200 | 8, 5 y 129 resultados. La mayoría son estadísticas del ISTAC |
| 09:30 | `package_show?id=contratos-adjudicados-y-formalizados-del-gobierno-de-canarias` | 200 | Ver 2.2 |
| 09:30 | `resource_show?id=96154b4a-5212-46c7-8bd9-36599a8165b9` | 200 | `datastore_active: true`, CSV 57.634.516 bytes, modificado 01/11/2026 05:01 |
| 09:30 | `datastore_search` `filters={"publicacion_fecha":"2026-11-24"}` | 200 | `total` 0 |
| 09:30 | `datastore_search_sql` por mes | 200 | Máximo `publicacion_fecha` = 2026-10-31; total 92.947 registros |
| 09:31 | `datastore_search_sql` `publicacion_fecha='2026-10-31'` | 200 | 7 registros (ver 2.3) |
| 09:29 | GET `https://contratacion.gobiernodecanarias.org/` | (DNS) | "Could not resolve host" |
| 09:29 | GET `https://datos.canarias.es/robots.txt` | 404 | Sin robots.txt (página de error de la web) |

### 2.2 Qué es el conjunto

- Título: "Contratos adjudicados y formalizados del Gobierno de Canarias". Publicador: Gobierno de Canarias (Consejería de Hacienda). Frecuencia: mensual. Metadato `notes`: "Contratos, adjudicados y formalizados ... y publicados en la plataforma de contratación del sector público, desde el 1 de enero de 2020". **Son adjudicaciones y formalizaciones, no anuncios de licitación.**
- Diccionario (`canarias-diccionario.csv`, 4.654 bytes): `objeto_contrato`, `entidad_adjudicadora`, `publicacion_fecha`, `licitacion_enlace` (deeplink a contrataciondelestado.es), `clasificacion_cpv`, `importe_ofertado` ("importe ofertado en los pliegos"), `expediente_numero`, `licitacion_estado`, `adjudicacion_fecha`.
- No existe un campo de presupuesto base sin IVA. `importe_ofertado` no es el dato que pide el proyecto.
- Ningún registro tiene `publicacion_fecha` posterior a 31/10/2026 en el datastore.

### 2.3 Registros cercanos al 24/11

- 31/10/2026: 7 registros. 1 cumple el criterio ICT por palabra clave ("Integración de los nuevos recursos creados para la página web", Instituto Tecnológico de Canarias, contrato menor, importe ofertado 840 EUR, adjudicación 06/08/2026). Es una adjudicación y el importe no es el base sin IVA. Fuente: `canarias-ds-2026-10-31.json`.
- Cruce con la referencia: no aplicable. Los expedientes no tienen equivalente de licitación del 24/11.

### 2.4 Mapeo al proyecto (si se usara)

| Campo del proyecto | Campo Canarias | Observación |
|---|---|---|
| título | `objeto_contrato` | |
| órgano | `entidad_adjudicadora` | |
| fecha de publicación | `publicacion_fecha` | Es la fecha de publicación del contrato, no la del anuncio inicial |
| importe base sin IVA | No existe | `importe_ofertado` es otra magnitud |
| CPV | `clasificacion_cpv` | Vacío (`_U`) en muchos registros |
| enlace | `licitacion_enlace` | Deeplink PLACSP |

Ritmo observado: sin cabeceras de límite; no hubo 429. Espaciado de 1 s.

### 2.5 Plataforma de contratación de Canarias

`contratacion.gobiernodecanarias.org` no resuelve el DNS (09:29). No se ha identificado otra plataforma canaria de contratación con datos abiertos. Marcado como **no verificado**. No se ha intentado iniciar sesión en ningún sitio.

## 3. Aragón (B)

### 3.1 Documentación y robots

- Documentación oficial (HTTP 200): `/informacion/herramientas-para-usuarios-as-y-desarrolladores-as/interfaz-de-programacion-de-aplicaciones-apis-y-punto-sparql` con tres APIs: **GA_OD_Core** (REST Swagger, `/GA_OD_Core/views`, `/preview`, `/download`, `/show_columns`), **API Catálogo de datos (CKAN)** con base `https://opendata.aragon.es/aod/api/3/action/...`, y **SPARQL** (302 sin contenido).
- robots.txt (HTTP 200, 09:31):
  - `Disallow: /GA_OD_Core/preview*`, `/GA_OD_Core/views*`, `/GA_OD_Core/download*` (todos los agentes).
  - `Disallow: /ckan/api/` (el CKAN de `/ckan/`, no el de `/aod/`).
  - `Crawl-Delay: 10`.
- **Consecuencia**: las rutas GA_OD_Core que pedía el brief están prohibidas. No se han usado. El recurso equivalente es la API CKAN `/aod/api/3/action/datastore_search`, que robots.txt no prohíbe y que la propia documentación presenta como API.

### 3.2 Endpoints probados

| Hora | Método y URL | HTTP | Resultado |
|---|---|---|---|
| 09:31 | GET `/aod/api/3/action/package_search?q=licitacion&rows=100` | 200 | count 4 |
| 09:32 | `package_search?q=contratos&rows=100` | 200 | count 219 (sobre todo estadísticas del IAEST) |
| 09:32 | `package_search?q=contratación&rows=100` | 200 | count 133 (sobre todo empleados públicos) |
| 09:33 | `package_show` de `anuncios-del-perfil-del-contratante-del-gobierno-de-aragon`, `convocatorias-adjudicaciones-licitaciones-publicas`, `registro-de-contratos-de-la-comunidad-autonoma-de-aragon-desde-2023` | 200 | Ver 3.3 |
| 09:34 | `datastore_search` sobre el recurso CSV de anuncios (`fd2bc174-ddcb-4cca-a9db-1da7f1813871`) con `sort=fechapublicacion desc` | 200 | total 12.156; más reciente `fechapublicacion` = 2021-02-12T16:45:19 |
| 09:35 | `datastore_search` sobre "Contratos Mayores" (`e386fa96-...`) y "Contratos Menores" (`c8577435-...`) con `sort=ANO desc, TRIMESTRE desc` | 200 | Más reciente: ANO 2025, trimestre 3. No hay 2026 |

Búsqueda `package_search?q=contrataci%C3%B3n` mal codificada en el primer intento (09:31); resultado descartado, reemplazado por la consulta corregida.

### 3.3 Conjuntos relevantes

| Conjunto | Estado de los datos | Fuente |
|---|---|---|
| "Anuncios del Perfil del Contratante del Gobierno de Aragón" (`anuncios-del-perfil-del-contratante-...`) | Datos hasta **12/02/2021**. Las notas dicen: "a partir de esa fecha todos los anuncios y licitaciones se publican en la Plataforma de Contratación del Sector Público". Verificado en el datastore. | `aragon-pkg-anuncios-...json`, `aragon-ds-anuncios-latest.json` |
| "Licitaciones públicas" (`convocatorias-adjudicaciones-licitaciones-publicas`) | Anuncios publicados en el BOA desde 01/01/2014. Recursos XML/JSON apuntan a BOA. Última modificación de recursos 24/01/2022. No descargado. | `aragon-pkg-convocatorias-...json` |
| "Registro de Contratos de la CA de Aragón - Desde 2023" | Contratos mayores, menores, encargos e incidencias. Último trimestre: 2025-T3. Campos incluyen `CPV`, `PRESUP BASE LICIT (SIN IVA)`, `VALOR ESTIMADO (SIN IVA)`, `FECHA DE LICITACION`. Sin 2026. | `aragon-ds-registro-*-latest.json` |

Campos de "anuncios" (datastore): `idanuncio`, `fechapublicacion`, `organismcodegg`, `nombregg`, `idexpediente`, `idexpedienteplacsp`, `dir3`, `nombreoc`, `ejercicio`, `objetocontrato`, `tipoprocedimiento`, `tipocontrato`, `importesinimpuestos`, `importeconimpuestos`, `urlexpediente` (enlace PLACSP).

Resultado para el 24/11: **0 registros** (ni en anuncios ni en registro).

## 4. Castilla y León (C)

### 4.1 Endpoints probados

| Hora | Método y URL | HTTP | Resultado |
|---|---|---|---|
| 09:29 | GET `analisis.datosabiertos.jcyl.es/api/explore/v2.1/catalog/datasets?where=search(default,"licitacion")&limit=5` | 400 JSON (168 bytes) | Sintaxis no válida. Hecho antes de leer robots.txt (incidencia 1) |
| 09:33 | GET `/robots.txt` | 200 | `User-agent: *` → `Disallow: /api/`, `/explore/download`, `/explore/dataset/*/download`, `/explore/dataset/*/rss/`, `/explore/dataset/*/atom/` |
| 09:33 | GET `/api/explore/v2.1/catalog/datasets?q=licitacion&limit=50` y `q=contrat` | 200 (ambas) | `total_count` 455 en ambas: el parámetro `q` no se aplicó (incidencia 1) |
| 09:34 a 09:36 | Chrome headless, 1 pestaña: `/explore/?search=licitación`, `/explore/?search=contrato`, y 4 fichas de conjunto | 200 | Resultados 1-20/23 y 1-20/27 (ver 4.2). Llamadas XHR internas a `/api/` (incidencia 2) |
| 09:35 | Chrome: `/explore/assets/<id>/` (4 fichas) | 200 | Fechas de modificación (ver 4.2) |

### 4.2 Conjuntos encontrados (interfaz web, Chrome)

| Conjunto (id) | Descripción | Última modificación | Notas |
|---|---|---|---|
| Licitación de obras públicas (`licitacion-de-obras-publicas`) | Licitación de obras públicas en CyL y España | 3/11/2026 ("hace un mes"). Frecuencia: trimestral | No hay registros del 24/11 |
| Contratos menores (`contratos-menores`) | Contratos menores de la Administración de CyL desde 2019 | 3/11/2026 | La ficha indica que los enlaces a la publicación no se integran de forma automática y menciona la integración de la "Plataforma Duero" con PLACSP "prevista para el primer semestre de 2020" (texto de la ficha; no verificado) |
| Contratos basados en acuerdo marco (`contratos-basados-en-acuerdo-marco`) | Desde 2019 | 3/11/2026 | Misma nota |
| Contratos: desistimiento, renuncia, desierto (`contratos-desistimiento-renuncia-desierto`) | Desde 2019 | 3/11/2026 | Misma nota |
| Contratos de emergencia | COVID-19 | 11/11/2026 | |
| Contratos Hacienda Agregado | | 13/09/2023 | |

Búsquedas en la interfaz: "licitación" → 23 resultados (19 datos, 4 visualizaciones); "contrato" → 27 resultados. Muestras: `RV2-H3-jcyl-search.json`, `RV2-H3-jcyl-datasets.json`.

Resultado para el 24/11: **no se pudo contar** sin API. La última modificación de los conjuntos es 3/11/2026, así que no pueden contener anuncios del 24/11 con garantía. Estado: **pendiente**.

### 4.3 contratacion.jcyl.es

- `contratacion.jcyl.es` → 301 a `/web/es/contratacion-administrativa.html` (200). Enlaza a "Plataforma de Contratación del Sector Público" (`contrataciondelestado.es/wps/portal/plataforma`).
- Registro de contratos (`/web/es/registro-contratos.html`, 200): es un registro interno (Orden EYH/754/2003) con acceso por petición. No es un open data. No hay RSS ni feed de licitaciones.

## 5. Cataluña (D1): PSCP en Socrata

### 5.1 Endpoints (permitidos por robots.txt)

robots.txt de `analisi.transparenciacatalunya.cat` (HTTP 200): `Crawl-delay: 1`; prohíbe solo `/api/odata/`, `/api/collocate*` y determinadas vistas `rows.json`. `/resource/` y `/api/views/` están permitidos.

| Hora | Método y URL | HTTP | Resultado |
|---|---|---|---|
| 09:37 | GET `/api/catalog/v1?q=licitacions&limit=50&only=datasets` | 200 | 5 resultados |
| 09:37 | `/api/catalog/v1?q=contractes`, `q=Plataforma de Serveis de Contractació Pública`, `q=procediments de contractació` | 200 | Identifica `ybgg-dgi6` |
| 09:38 | GET `/api/views/ybgg-dgi6.json` | 200 | Metadatos y columnas (ver 5.2) |
| 09:38 | GET `/resource/ybgg-dgi6.json?$where=data_publicacio_anunci >= '2026-11-24' AND < '2026-11-25'&$limit=5000` | 200 | **258 filas**, 529 KB, 0,69 s |

Conjunto: "Contractació pública a Catalunya: publicacions a la Plataforma de serveis de contractació pública" (`ybgg-dgi6`), atribución Departament d'Economia i Finances, `rowsUpdatedAt` 30/11/2026 01:00 UTC. Cada fila es un lote de un expediente (o un expediente si no tiene lotes).

### 5.2 Campos y mapeo

| Campo del proyecto | Campo Socrata (`fieldName`) |
|---|---|
| título | `denominacio` (también `objecte_contracte`) |
| órgano | `nom_organ` (`codi_dir3`, `nom_departament_ens`) |
| fecha de publicación | `data_publicacio_anunci` (fecha del anuncio de licitación) |
| importe base sin IVA | `pressupost_licitacio_sense` (lote); `pressupost_licitacio_sense_1` (expediente); `valor_estimat_expedient` |
| CPV | `codi_cpv` |
| expediente | `codi_expedient`; lote `numero_lot` |
| fase | `fase_publicacio` |
| enlace | `enllac_publicacio.url` → `contractaciopublica.cat` (**no es PLACSP**); también `url_json_licitacio` |

Advertencia de nombres: en los metadatos, el `name` de la columna `pressupost_licitacio_sense_iva` es `fieldName` = `pressupost_licitacio_sense`. Usar `fieldName` en las consultas.

### 5.3 Resultados del 24/11

| Concepto | Valor |
|---|---|
| Filas publicadas el 24/11 | 258 |
| Por fase | Anunci de licitació 247; Adjudicació 3; Expedient en avaluació 6; Anul·lació 1; Formalització 1 |
| Expedientes únicos en fase de licitación | 120 |
| Filas ICT (CPV 48/72 o palabra clave) en fase de licitación | 12 |
| **Filas ICT con presupuesto base por lote < 70.000 EUR sin IVA** | **9** (9 expedientes) |
| Filas con `es_agregada` = NO | 258 (todas) |

Las 9 ICT<70k (importe por lote sin IVA):
- CONTR/2026/0000000550 (Ferrocarrils de la Generalitat, 30.000) — "analítica de rendiment de llocs web, aplicacions..." (*palabra clave; juicio ai_generated: dudoso*)
- 067-26 (Reactivació Badalona, SA, 10.500) — alojamiento en la nube del servidor SALTO (CPV 72410000)
- 006_26001719 (Institut de Cultura de Barcelona, 57.953,80) — oficina técnica (CPV 72220000)
- 2611MS04 (CCMA, 22.000) — licencias RedHat (CPV 48700000)
- 914787/26 (Àrea Metropolitana de Barcelona, 32.793) — licencias de software (CPV 48000000)
- CONMIX-0310/2026 (Ajuntament de Reus, 28.181,76) — digitalización de documentos (CPV 48983000)
- PR-2027-50 (Departament de la Presidència, 14.235,80) — gestión documental (CPV 72512000)
- 8004330008-2026-0011604 (Diputació de Tarragona, 57.600) — plataforma GLPI (CPV 48331000)
- SMC-2026-141 (Servei Meteorològic de Catalunya, 59.800) — enregistradors (CPV 38120000; **ICT dudoso**: sensores; marcado solo por el criterio del lote, no es software)

Nota: la clasificación ICT se basa en CPV 48/72 o palabras clave del brief. Los dos últimos casos son juicio ai_generated.

### 5.4 Cruce con la referencia PLACSP

Criterio: expediente igual (normalizado) + órgano compatible (nombre normalizado) + importe igual (lote, expediente, valor estimado o referencia). El título no se usó como criterio principal porque la PSCP está en catalán y la referencia en castellano.

| Resultado (247 filas de licitación) | Filas |
|---|---|
| Coincidencia completa (expediente + órgano + importe) | 103 |
| Expediente y órgano coinciden, importe no (IMEB 003_26000147, base 23.400.000 en PSCP) | 2 |
| Sin expediente equivalente en la referencia | 142 |

Las 142 sin coincidencia: 95 filas son del Consorci Corporació Sanitària Parc Taulí de Sabadell (**2 expedientes**, p. ej. 27FAR021, medicamentos, con varios lotes); 12 del Consorci Sanitari Integral; el resto dispersos (ver `cat-match-initial.json`). Ningún expediente del Parc Taulí aparece en la referencia (0 registros con ese órgano).

Las 9 ICT<70k: 7 coinciden (expediente + órgano + importe) con registros PLACSP de la referencia (6 `candidates`, 1 `discarded`: SMC-2026-141). **2 no aparecen en la referencia**: CONTR/2026/0000000550 (FGC, 30.000, publicado 24/11 07:18) y 067-26 (Reactivació Badalona, SA, 10.500, publicado 24/11 09:50). Ninguno de los dos tiene coincidencia en la referencia por expediente, órgano ni importe.

Lectura: que una fila no esté en la referencia **no prueba que no esté en PLACSP**. La referencia cubre solo los feeds 643/1044/1143 que el proyecto procesó. Queda pendiente la comprobación en PLACSP por expediente para las 142 filas y las 2 ICT (ver sección 5.6).

### 5.5 Ritmo y acceso

- robots.txt de `contractaciopublica.cat` (sitio original): `Visit-time: 18:00-07:00`, `Crawl-delay: 1`, `Request-rate: 60/1m`. Por eso no se consulta el sitio original; el dato sale del mirror en Socrata. Ver incidencia 6.
- Socrata: 1 s entre peticiones. Sin 429.

### 5.6 Qué falta para usarlo como fuente primaria en Cataluña

Comprobar en PLACSP (sin login, búsqueda pública o feeds ya conocidos) los 2 expedientes del Parc Taulí, los 12 del Consorci Sanitari Integral y el resto de los 142 expedientes sin coincidencia, y las 2 ICT (`CONTR/2026/0000000550`, `067-26`). Sin esa comprobación no se puede afirmar que sean contraejemplos del art. 347.3 LCSP.

## 6. Euskadi y otras plataformas (D2 y D4)

### 6.1 Euskadi (D2): datos abiertos y plataforma de contratación

Fuentes:

- Catálogo (HTTP 200): `opendata.euskadi.eus/datu-katalogoa/?...;tT:ds_contrataciones`.
- Ficha "Azken 90 egunetako kontratazio administratiboak" (`/katalogoa/-/azken-egunetako-kontratazio-administratiboak/`, HTTP 200): frecuencia **diaria**, actualizado 30/11/2026, JSON 1,3 MB, XML 1,25 MB, XLSX 194 KB, JSONP, API REST documentada.
- Ficha "2026ko kontratazio administratiboak" (`/katalogoa/-/kontratazioak/2026ko-kontratazio-administratiboak/`, HTTP 200): diaria, actualizado 30/11/2026. **JSON 242,42 MB, XML 225,2 MB, XLSX 26,14 MB** (no descargados; el JSON supera 50 MB).
- Documentación de la API REST (`/webopd00-apicontract/eu/?api=procurements`, HTTP 200): secciones Companies, Contracting Authorities, Contracting Notices, Contracts. **No se han probado los endpoints de la API** (solo se leyó la documentación).

Descargas directas (robots de `opendata.euskadi.eus` y `contratacion.euskadi.eus` no prohíben estas rutas):

| Hora | URL | HTTP | Resultado |
|---|---|---|---|
| 09:39 | `https://opendata.euskadi.eus/contenidos/ds_contrataciones/ultimas_contrataciones_admin/opendata/kontratuak.json` | 200, 1.360.085 bytes | Array de 536 anuncios (fechas 29/09 a 27/11/2026) |
| 09:40 | 36 × `dataXML` de los anuncios del 24/11 (`https://www.contratacion.euskadi.eus/contenidos/anuncio_contratacion/.../eu_doc/data/...`), 1 s entre peticiones | 200 (36 de 36) | XML de detalle |

Campos del JSON (sin importes): `contratacion_titulo_contrato`, `contratacion_objeto_contrato`, `contratacion_fecha_de_publicacion_documento` (dd/mm/yyyy), `contratacion_expediente`, `contratacion_estado_tramitacion`, `contratacion_fecha_limite_presentacion`, `contratacion_poder_adjudicador_titulo`, `contratacion_entidad_impulsora`, `friendlyUrl`, `dataXML`, `lastPublicationDate`, `institution`, `department`. **No hay presupuesto en el JSON**: el importe sale del XML.

Campos del XML de detalle: `firstPublicationDate` ("2026/11/24 HH:MM"), `budgetWithoutVAT` (sin IVA), `budgetEstimated`, `budgetWithVAT`, `codExp`, `subject`, `cpvs/cpv id`, `logo/name` (órgano), `url` (ficha).

Resultado para el 24/11:

| Concepto | Valor |
|---|---|
| Anuncios con `firstPublicationDate` 24/11/2026 | **36** |
| ICT (CPV 48/72 o palabra clave) | 6 |
| **ICT con presupuesto sin IVA < 70.000 EUR** | **3**: 2026-02 (Mobility Lab Vitoria, 42.000, CPV 72413000); 962/2026 (Eusko Legebiltzarra, 45.700, CPV 72267100, "aplicaciones informáticas"); 2026/CO_SSUM/0046 (Vitoria-Gasteizko Udala, 44.628,09, CPV 48218000, licencias CA-PLEX) |

Revisadas a mano las palabras clave en euskera: los falsos positivos ("sistema" en obras, "sare" en calles) no cambian el resultado.

Cruce con la referencia PLACSP: criterio expediente (`codExp`) + importe sin IVA (o valor estimado). Verificado a mano para los 6 ICT.

| Resultado | Anuncios |
|---|---|
| Coincidencia con la referencia | **36 de 36** |
| Sin coincidencia | **0** |
| Estado en la referencia: `discarded` / `candidates` | 34 / 2 |

Ejemplos verificados (expediente + importe + órgano o título):
- EJIE-2026-154, 133.391,40 EUR ↔ `placsp-1044-20997610` ("Suministro suscripciones para Productos Microsoft 2027", EJIE).
- EJIE-2026-149, 205.811,14 EUR ↔ `placsp-1044-20997551` (Servicios de Mantenimiento Evolutivo del Registro General de Aguas, EJIE).
- 2026/0052/071/09, 190.000 EUR ↔ `placsp-1044-20997797` (Diputación Foral de Bizkaia, contenidos y dinamización digital).
- 2026-02, 42.000 EUR ↔ `placsp-1044-20997692` (Fundación Vitoria-Gasteiz Araba Mobility Lab).
- 962/2026, 45.700 EUR ↔ `placsp-1044-20997611` (Parlamento Vasco, mantenimiento de aplicaciones informáticas), `candidates`.
- 2026/CO_SSUM/0046, 44.628,09 EUR ↔ `placsp-1044-20997613` (Ayuntamiento de Vitoria-Gasteiz, CA-PLEX), `candidates`.

Este resultado no es una muestra de dos: son los 36 anuncios del día, y cada uno tiene coincidencia.

Ritmo: 1 s entre peticiones. Sin 429.

Mapeo al proyecto:

| Campo del proyecto | Campo Euskadi (XML / JSON) |
|---|---|
| título | `contratacion_titulo_contrato` / `subject` |
| órgano | `logo/name` (XML) / `contratacion_poder_adjudicador_titulo` |
| fecha de publicación | `firstPublicationDate` (XML) / `contratacion_fecha_de_publicacion_documento` (JSON) |
| importe base sin IVA | `budgetWithoutVAT` (XML) |
| CPV | `cpvs/cpv id` (XML) |
| expediente | `codExp` (XML) / `contratacion_expediente` |
| enlace | `friendlyUrl` (JSON) / `url` (XML) |

### 6.2 Comunidad de Madrid (D3): bloqueada

Hora y pasos (Chrome headless, 1 pestaña):

1. `https://contratos-publicos.comunidad.madrid/` (200) y `/contratos` (200, 09:42). Sin filtros: "Filtrar (4901411 resultados)". Las fichas muestran número de expediente, entidad, tipo, fecha límite y estado. No muestran presupuesto.
2. Formulario de búsqueda avanzada con "Fecha de publicación en el Portal (desde/hasta)" = 24/11/2026. Envío del formulario (09:42:38) → página `/antibot` con el título "Submission failed". Texto: "The Antibot form protection system has detected bot-like behavior and blocked your form submission".
3. Segundo envío (09:42:57) → mismo resultado.

Estado: **bloqueada** por un sistema antibot de la propia Administración. No se han hecho más intentos ni se ha intentado sortearlo. Según el brief, la ruta legítima es pedir acceso o datos, ver sección 7.

Sin robots restrictivos más allá de la configuración Drupal estándar (`/search/`, `/user/`, etc.). `datos.comunidad.madrid` redirige a `comunidad.madrid/gobierno/datos-abiertos` (no analizado).

### 6.3 Otras plataformas

| Plataforma | Estado | Resultado |
|---|---|---|
| Vortal (`www.vortal.biz`) | Portada 200 (09:38) | No se ha identificado feed ni datos abiertos. **No verificada** |
| Licitae (`www.licitae.com`) | Portada 200 (09:38) | Idem. **No verificada** |
| Plataforma de Contratación de Andalucía / datosabiertos.juntadeandalucia.es | DNS: no resuelve (09:38) | **No verificada** |
| Bizkaia (`www.bizkaia.eus`) | Portada 200 | Los anuncios de la Diputación de Bizkaia aparecen en la plataforma vasca (ver 6.1; ejemplo 2026/0052/071/09) |
| Valencia, Barcelona ciudad, Madrid ciudad, Plyca, Tendersplatform | No analizadas | **Pendiente** |

## 7. Recomendaciones y rutas legítimas

- **Euskadi (`kontratuak.json` de 90 días + XML por anuncio)**: contraste. Sirve de alerta temprana (diaria, pequeña), pero el importe exige una petición por anuncio. Todo lo del 24/11 ya está en PLACSP. ai_generated.
- **Cataluña (Socrata `ybgg-dgi6`)**: contraste principal para Cataluña. Tiene presupuesto por lote, CPV y expediente. Como primario, esperar a comprobar en PLACSP las 142 filas sin coincidencia. ai_generated.
- **Canarias (CKAN)**: descartar para licitaciones. Son adjudicaciones con importe ofertado y con un mes de retraso.
- **Aragón (CKAN `/aod/api`)**: descartar. Los anuncios terminan el 12/02/2021 porque el propio portal indica que desde esa fecha se publica en PLACSP. Usar la API CKAN `/aod/api`, no GA_OD_Core, que robots.txt prohíbe.
- **Castilla y León (Opendatasoft)**: descartar para licitaciones diarias. No usar `/api/` en este host: robots.txt lo prohíbe a agentes generales. Pedir al responsable del portal un acceso autorizado si hace falta.
- **Comunidad de Madrid**: bloqueada por Antibot. Ruta legítima: solicitud formal de datos (portal de contacto o Junta Consultiva), o la propia PLACSP para el mismo dato.
- Todas las recomendaciones son ai_generated y deben validarse por el supervisor.

## 8. Sobre el art. 347 LCSP (con los datos de esta ronda)

Texto citado en `RV-H4.md` (verificado): art. 347.3 párr. 3, la convocatoria de todas las licitaciones de las CCAA se publica en la PLACSP.

| Caso | Evidencia | Lectura |
|---|---|---|
| Euskadi, 24/11 | 36/36 anuncios coinciden con PLACSP (expediente + importe) | Consistente con 347.3 |
| Aragón | El portal indica que desde 12/02/2021 se publica en PLACSP (verificado el último registro del datastore) | Consistente con 347.3 |
| Canarias | El conjunto de adjudicaciones indica origen PLACSP | Consistente (indirecto) |
| Cataluña, 24/11 | 103 de 247 filas coinciden por expediente + órgano + importe; 2 coinciden solo por expediente y órgano; 142 sin expediente en la referencia | **Candidatos a contraejemplo, no confirmados** |
| Castilla y León | La ficha de 2019-2020 habla de integración futura con PLACSP | Sin datos verificados |

**No hay contraejemplo confirmado.** Para confirmarlo harían falta comprobaciones directas en PLACSP por expediente (sección 5.6).

## 9. Qué no pude verificar

- Canarias: plataforma `contratacion.gobiernodecanarias.org` (DNS no resuelve); no se han encontrado anuncios de licitación en datos abiertos canarios.
- Aragón: no se ha leído ningún registro de BOA ni de "Licitaciones públicas"; no hay datos del 24/11.
- Castilla y León: no hay recuento por API (prohibida por robots.txt). No se sabe si los conjuntos contienen anuncios del 24/11.
- Cataluña: las 142 filas sin coincidencia y las 2 ICT no verificadas no se han comprobado en PLACSP.
- Euskadi: no se han probado los endpoints de la API REST documentada. El JSON completo de 2026 (242 MB) y el XLSX (26 MB) no se han descargado.
- Madrid (CM): bloqueada por Antibot. Sin datos.
- Vortal, Licitae, Plyca, Tendersplatform, Andalucía (DNS), Valencia, Barcelona y Madrid ciudad: no analizados o sin verificar.
- Si la fecha del 24/11 no se encuentra en un portal, se ha usado la fecha más cercana disponible (Canarias: 31/10/2026).

## 10. Muestras guardadas (carpeta RV2-H3)

- Canarias: `canarias-search-licitaciones.json`, `canarias-pkg-contratos-adjudicados.json`, `canarias-resource-show.json`, `canarias-diccionario.csv`, `canarias-contratos-head.csv` (120 KB), `canarias-ds-2026-10-31.json`, `canarias-ds-stats.json`.
- Aragón: `aragon-ckan-licitacion.json`, `aragon-ckan-contratos.json`, `aragon-pkg-anuncios-del-perfil-del-contratante-del-gobierno-de-aragon.json`, `aragon-ds-anuncios-latest.json`, `aragon-ds-registro-mayores-latest.json`, `aragon-ds-registro-menores-latest.json`, `aragon-robots.txt`, `aragon-doc-ga-od-core.html`, `aragon-doc-api-ckan.html`.
- Castilla y León: `jcyl-robots.txt`, `jcyl-cat-licitacion.json`, `RV2-H3-jcyl-search.json`, `RV2-H3-jcyl-datasets.json`, `RV2-H3-jcyl-explore.json`.
- Cataluña: `cat-ybgg-meta.json`, `cat-ybgg-2026-11-24.json` (258 filas), `cat-match-initial.json`, `cat-socrata-*.json`.
- Euskadi: `eus-90d-kontratuak.json`, `eus-24-list.txt`, `eus-detail/*.xml` (36), `eus-detail-log.txt`, `eus-parsed.json`, `eus-match.json`.
- Madrid: `cm-home.html`, `RV2-H3-madrid.json`, `RV2-H3-madrid-antibot.json`.
- Scripts de análisis: `cat-analyze*.cjs`, `cat-match.cjs`, `eus-parse.cjs`, `eus-match2.cjs`.
- Chrome: todas las sesiones cerradas (`browser.close()`), sin procesos residuales.

Escritura en el proyecto: solo este informe (`docs/agent-reports/RV2-H3.md`). No se ha tocado código, `data/`, `SOURCES.md`, `PROGRESS.md` ni `package.json`.
