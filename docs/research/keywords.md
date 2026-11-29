# Léxico de palabras clave multilingüe (R4)

Archivo generado: `data/reference/keywords.json` (contrato `version: 1`).
Este documento resume cómo se construyó, qué evidencia lo respalda, qué se revisó a mano y qué queda pendiente.

## 1. Resumen

- Léxico positivo: **397 términos** (es 144, en 138, ca 58, gl 27, eu 30) y negativo: **138** (es 106, en 13, ca 9, gl 4, eu 6), tras la revisión S2 (sección 10). R4 entregó 328 y 124 sin gl ni eu.
- Gallego y euskera: añadidos por S2 solo con formas verificadas en Wikipedia (sección 8).
- Evidencia: 3.271 entradas únicas de PLACSP (3 feeds, 9 páginas). Tras S2 (recuento por título único): 70 positivos y 92 negativos aparecen al menos una vez en la muestra.
- Revisión manual: 20 títulos que casan con términos positivos ambiguos (peso 1). Resultado: 8 TIC, 9 no TIC, 3 dudosos. A partir de esa revisión se ajustaron pesos y se añadieron negativos (sección 6).
- Validación técnica: los 535 términos (397 + 138) cumplen el esquema (campos, slugs de taxonomía, pesos 1–3). Las regex del archivo compilan con el `RegExp` de Node 24 (sintaxis compatible con TypeScript).

## 2. Archivos

- `data/reference/keywords.json`: léxico final.
- `docs/research/keywords.md`: este documento.
- Descargas de investigación (fuera del repo): `C:/Users/lPent/AppData/Local/Temp/claude/dae05d87f38acd3d/76be6988-d62e-4faf-bba7-1d83fe664173/scratchpad/research/R4/` (9 ficheros `f643_p1..3.atom`, `f1044_p1..3.atom`, `f1143_p1..3.atom` y `titles_extract.json`).
- Script de construcción y recuento (fuera del repo): `.../scratchpad/R4_build/build_keywords.py` y `extract_titles.py`.

## 3. Fuentes y evidencia

Las 9 páginas se descargaron en esta sesión con GET (no HEAD), con el User-Agent de navegador indicado en las reglas del proyecto y pausas de ~1 s entre peticiones. Todas respondieron **HTTP 200** con `application/atom+xml`.

| Feed | Página | URL (publicada por PLACSP) | Entradas |
|---|---|---|---|
| 643 (licitaciones, perfil completo) | 1 (principal) | `https://contrataciondelestado.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3.atom` | 81 |
| 643 | 2 (`rel="next"`) | `.../licitacionesPerfilesContratanteCompleto3_20261128_200244.atom` | 500 |
| 643 | 3 (`rel="next"`) | `.../licitacionesPerfilesContratanteCompleto3_20261127_201859.atom` | 498 |
| 1044 (plataformas agregadas sin menores) | 1 | `https://contrataciondelestado.es/sindicacion/sindicacion_1044/PlataformasAgregadasSinMenores.atom` | 85 |
| 1044 | 2 | `.../PlataformasAgregadasSinMenores_20261128_030105.atom` | 500 |
| 1044 | 3 | `.../PlataformasAgregadasSinMenores_20261128_030105_1.atom` | 500 |
| 1143 (contratos menores) | 1 | `https://contrataciondelestado.es/sindicacion/sindicacion_1143/contratosMenoresPerfilesContratantes.atom` | 114 |
| 1143 | 2 | `.../contratosMenoresPerfilesContratantes_20261128_031124.atom` | 498 |
| 1143 | 3 | `.../contratosMenoresPerfilesContratantes_20261128_031124_1.atom` | 500 |

- Entradas brutas: 3.276. Únicas por (ContractFolderID, título): **3.271**.
- Se extrajeron los `<title>` y los `cbc:Name` de `cac:ProcurementProject`: 5.919 nombres en total (643: 1.889; 1044: 2.910; 1143: 1.120).
- Las páginas 2 y 3 de cada feed son más antiguas que la 1. Esta muestra **no es el universo completo** de licitaciones, sino un corte de unos 3.271 expedientes.
- Procesado de la evidencia: cada término se normaliza (NFD, sin diacríticos, minúsculas, no alfanuméricos → espacio) y se cuenta en cuántos títulos únicos aparece (`evidence_count`). El recuento se hizo sobre el `<title>`, como pide la tarea. Los nombres de objeto se extrajeron, pero no se usaron para contar.

## 4. Método de comparación (para quien implemente el filtro)

1. **Normalización** del texto (título, nombre de objeto, etc.): descomposición NFD y eliminación de marcas diacríticas, minúsculas, cualquier carácter que no sea `a-z0-9` pasa a espacio, espacios colapsados, y se añade un espacio al principio y al final. Consecuencias: `ñ` → `n`, `ç` → `c`, `·` (intel·ligència) → espacio, `Node.js` → `node js`, `e-commerce` → `e commerce`.
2. **`phrase` y `word`**: el término se normaliza igual y se busca como subcadena delimitada por espacios (` término `).
3. **`regex`**: el patrón se aplica sobre el texto normalizado. Usa solo `\b`, `\w`, grupos, `?`, `|` (compatible con JavaScript y Python). Por eso las palabras llevan `\b` y no hay tildes ni mayúsculas en los patrones.
4. **Pesos positivos**: 3 = término TIC inequívoco; 2 = probable, suficiente junto con otro término; 1 = ambiguo, nunca basta por sí solo y necesita revisión semántica (IA sobre el objeto del contrato).
5. **Pesos negativos**: 3 = exclusión fuerte; 2 = señal negativa; 1 = leve. `reason`: `hardware`, `telecom`, `licencias_sin_servicios`, `no_tic` o `ambiguo`. Según la SPEC, un negativo no descarta por sí solo: el filtro debe dejar constancia del motivo.
6. Las categorías de cada positivo incluyen las categorías padre de sus subcategorías (p. ej. `chatbots` → `inteligencia_artificial`).

## 5. Léxico positivo y negativo

> Las tablas de esta sección y la 6 describen el léxico tal como lo entregó R4 (328 + 124 términos). Los cambios de S2 están en las secciones 8 y 10.

### 5.1 Positivos por idioma y categoría (nº de términos que lleva cada categoría)

| Categoría | es | ca | en |
|---|---|---|---|
| desarrollo_web | 31 | 10 | 33 |
| software | 59 | 23 | 53 |
| inteligencia_artificial | 19 | 8 | 12 |
| automatizacion | 12 | 4 | 10 |
| mantenimiento | 7 | 2 | 1 |
| datos | 34 | 10 | 34 |
| saas_integraciones | 11 | 7 | 22 |

Por subcategoría (total de positivos, todos los idiomas): wordpress 2 · cms 10 · aplicaciones_web 10 · aplicaciones_moviles 13 · erp 12 · crm 9 · chatbots 5 · llm 10 · rag 3 · agentes_ia 4 · machine_learning 12 · api 10 · rpa 6 · bases_datos 21 · etl 10 · scraping 6 · accesibilidad 5 · digitalizacion 9 · mantenimiento_evolutivo 8. Todas las subcategorías y categorías de la taxonomía tienen al menos un término.

Pesos positivos: 159 con peso 3, 141 con peso 2, 28 con peso 1. Tipos de coincidencia: 194 regex, 93 word, 41 phrase.

### 5.2 Negativos por motivo e idioma

| Motivo | es | en | ca | Total |
|---|---|---|---|---|
| hardware (ordenadores, impresoras, periféricos, cableado, SAI, switches, servidores físicos, material TIC, contadores) | 25 | 6 | 0 | 31 |
| telecom (telefonía, fibra, 4G/5G, NB-IoT, Wi-Fi, centralitas, conectividad) | 14 | 4 | 0 | 18 |
| licencias_sin_servicios (renovación/suministro de licencias, antivirus, dominios, certificados, acceso a bases de datos) | 10 | 3 | 1 | 14 |
| no_tic (falsos amigos: plataforma elevadora/logística, aplicación de fitosanitarios/pintura, mantenimiento de edificios, climatización, obras, limpieza…) | 51 | 0 | 3 | 54 |
| ambiguo (servidores, monitores, CMS como unidad…) | 6 | 0 | 1 | 7 |

Totales: 106 es, 13 en, 5 ca = 124. Los negativos en inglés (en) son sobre todo siglas (switch, router, NAS, Wi-Fi, 4G, Microsoft 365, antivirus).

### 5.3 Términos con más evidencia (títulos únicos que contienen el término)

| Positivos (nº de títulos) | Negativos (nº de títulos) |
|---|---|
| plataforma(s) (35, peso 1) · software (31, peso 3) · informática/o (25, peso 1) · aplicación (22, peso 2, tras ajuste) · web (12, peso 1) · programari (10, peso 3) · base(s) de datos (8, peso 3) · sistemas de información (7, peso 2) · mantenimiento correctivo/adaptativo (6) · SaaS (6) · administración electrónica (5) · mantenimiento evolutivo (5) · SAP (5) | limpieza (98) · conciertos/espectáculos/fiestas (92) · vehículos/flota (75) · obras de construcción/reforma (67) · redacción de proyectos (56) · mobiliario/muebles (43) · vigilancia (37) · eficiencia energética/placas solares (31) · climatización (28) · alimentos/comedor (26) · jardinería/zonas verdes (23) |

Términos sin ninguna aparición en la muestra: 100 es, 116 en, 43 ca (y 36 negativos). Se mantienen porque son formas estándar del idioma, pero su peso no está respaldado por esta muestra.

## 6. Revisión manual de 20 títulos (términos ambiguos, peso 1)

Muestra fijada con semilla (`random.seed(20261129)`) sobre 148 coincidencias únicas de términos de peso 1, tomada antes de los ajustes. Juicio manual sobre el título:

| # | Título (recortado) | Término que casa | Juicio | Acción |
|---|---|---|---|---|
| 1 | Mantenimiento web Teatro Escalante 3er. T. | web | TIC | Sin cambio (peso 1) |
| 2 | Desarrollo, mto. y soporte de aplicaciones para las Subdirecciones… | aplicación | TIC | Subido a peso 2 |
| 3 | Suministro de una plataforma tecnológica de gestión de eventos | plataforma | TIC (dudoso) | Sin cambio |
| 4 | Equipo informático para el grupo de Oncología de la FIBHGM | informática | No TIC (hardware) | Cubierto por negativo hardware (peso 3) |
| 5 | Servicios de comunicación, publicidad y marketing: web VLC-Bioclinic | web | No TIC | Añadido negativo «servicios de comunicación/publicidad/marketing» (peso 2) |
| 6 | Suministro de software de sistema, desarrollo y aplicación (SDA 25/2022) | aplicación | TIC | Subido a peso 2 |
| 7 | Suministro de licencias de la plataforma Backup Commvault (con soporte y mantenimiento evolutivo) | plataforma | Dudoso (licencia + servicio) | Resuelve la coexistencia negativo licencias (3) vs positivo mantenimiento evolutivo (3); la regla la aplica el filtro |
| 8 | Mantenimiento evolutivo de los sistemas de gestión de inserción laboral de Lanbide | sistemas de gestión | TIC | Sin cambio |
| 9 | Renovación y mantenimiento de la web del Mapa Cultural de Alicante | web | TIC | Sin cambio |
| 10 | Accesibilidad. Cambio de bañera por plato de ducha | accesibilidad | No TIC | Término genérico «accesibilidad» eliminado; añadido negativo bañera/plato de ducha/rampas (peso 2) |
| 11 | Acceso a Base de datos para medir la afectación del accidente del tren | datos | No TIC (suscripción a datos) | Genérico «datos» eliminado; añadido negativo «acceso a base de datos» (licencias, peso 2) |
| 12 | Equipamiento Informático 2026 | informática | No TIC (hardware) | Cubierto por negativo hardware |
| 13 | Obras de conservación y mejora en edificio de centro social… | accesibilidad | No TIC | Eliminado genérico; añadido «obras de conservación» (peso 3) |
| 14 | Suministro de una plataforma integrada de gestión de vulnerabilidades | plataforma | TIC (software de seguridad) | Sin cambio |
| 15 | Asistencia especializada… en la aplicación GPA del Ayuntamiento de Oviedo | aplicación | TIC | Subido a peso 2 |
| 16 | Renovación de switches de red en los centros de procesos de datos | datos | No TIC (hardware) | Genérico eliminado; añadido negativo switches/routers (hardware, peso 3) |
| 17 | Obtención de datos relativos a la contratación de obras por las AAPP | datos | Dudoso (datos/estadística) | Genérico eliminado; sin positivo propio |
| 18 | Asistencia técnica, documental, informática y administrativa a la inspección tributaria | informática | Dudoso (servicio mixto) | Sin cambio (peso 1) |
| 19 | Suministro de 20 licencias de software de trabajo colaborativo en entorno Web | software / web | No TIC (solo licencias) | Negativo «suministro de licencias» (peso 3) domina |
| 20 | Servicio de consultoría… Delegado de Protección de Datos (DPD) | dades | No TIC (DPD jurídico) | Genérico eliminado; añadido negativo «delegado/delegat de protección de datos» (peso 2) |

Balance de la muestra: 8 TIC, 9 no TIC, 3 dudosos. Con ese resultado se eliminaron los genéricos «accesibilidad», «datos» y «dades» (0 de 2 y 0 de 3 TIC), y subió «aplicación» a peso 2 (3 de 3 TIC). «Web» (2 de 4 TIC) y «plataforma» (3 de 4 TIC, con casos no TIC resueltos por negativos) se mantienen en peso 1. La revisión se hizo antes de los ajustes; no se volvieron a revisar los 20 títulos después.

## 7. Falsos positivos detectados y corregidos

- **CMS**: «Centros Municipales de Salud Comunitaria (CMS)» (suministro de gases medicinales) y «… 183x76 cms…» (unidad de centímetros) casaban con el término CMS (peso 3). Corregido: CMS pasa a peso 2; se añade negativo «centros municipales de salud / centros de apoyo a diagnóstico» (no_tic, 3) y negativo de la unidad «N cms» (ambiguo, 3).
- **Seguro (adjetivo)**: el negativo «seguros» (seguros de vida, etc.) casaba con «intercambio seguro» en un título de software. Corregido: el negativo se limita a tipos de seguro concretos.
- **Plataforma** (peso 1) en contextos de obra y laboratorio: «construcción de plataforma de la Línea de Alta Velocidad» y «adquisición de plataforma de espectroscopía infrarroja». Se añaden negativos por ferrocarril, espectroscopía, carga, etc.
- **Base de datos** (peso 3) en suscripciones de datos: «Suscripción anual acceso base de datos…», «Base de datos Aranzadi-La Ley». El positivo sigue casando; el negativo «acceso/suscripción a base de datos» (licencias_sin_servicios, peso 2) compite con él.
- **Licencias + software** (conflictos): 56 títulos casan a la vez con algún positivo y algún negativo, y 35 con ambos de peso ≥2. La resolución (servicios reales vs solo licencia) depende de la regla del filtro, no del léxico.
- **Mantenimiento de ascensores / zonas verdes**: el negativo «mantenimiento de…» casa con 2 títulos («Servicio de mantenimiento de ascensores»; «máquina para el mantenimiento de zonas verdes»), sin ningún positivo que compita. No hay más casos verificados de este tipo.

## 8. Gallego y euskera (añadidos en la revisión S2)

R4 dejó gl y eu fuera por falta de evidencia en los títulos. La SPEC §6 exige equivalentes en gallego y euskera, así que S2 los añadió **solo cuando la forma está atestiguada en una fuente real consultada en esta sesión**: la búsqueda de texto exacto (`list=search`, frase entre comillas, `totalhits`) de la API de la Wikipedia en gallego (`gl.wikipedia.org`) y en euskera (`eu.wikipedia.org`). Es evidencia de que la forma existe y se usa en ese idioma, no de que aparezca en pliegos; por eso `evidence_count` sigue contando solo los títulos de la muestra de PLACSP (0 en casi todos).

Formas verificadas (nº de páginas con la frase exacta). Gallego: intelixencia artificial 444, aprendizaxe automática 104, aprendizaxe profunda 51, desenvolvemento de software 82, desenvolvemento web 20, aplicación móbil 54 / aplicacións móbiles 26, páxinas web 219, servizos informáticos 7, dixitalización 135, transformación dixital 52, xestión documental 8, xestor de contidos 4 / sistema de xestión de contidos 4, tecnoloxías da información 189, código aberto 241, computación na nube 19, modelo de linguaxe 25, rede neuronal 20 / redes neuronais 62, procesamento da linguaxe natural 42, accesibilidade web 11, tenda en liña 23, plataforma dixital 70, servizo web 23 / servizos web 19, interface de programación de aplicacións 21, planificación de recursos empresariais 3, aloxamento web 8, análise de datos 77, datos abertos 16, interoperabilidade 31, licenzas de software 8, equipamento informático 3, limpeza 822, telefonía móbil 121. Euskera: adimen artifiziala 298, ikasketa automatikoa 72, ikasketa sakona 12, datu-base 563, webgune 30.768, web orri 290, aplikazio mugikorra 13, softwarea 903, software garapena 27, programa informatikoa 28, aplikazio informatikoa 13, zerbitzu informatikoak 5, sistema informatikoa 10, informazioaren teknologiak 12, digitalizazioa 84, eraldaketa digitala 42, administrazio elektronikoa 12, egoitza elektronikoa 3, datu-zientzia 8 / datuen zientzia 9, hodeiko konputazioa 3, automatizazioa 79, txatbot 19, sare neuronal 23, hizkuntza naturalaren prozesamendua 16, hizkuntza-eredu 64, software librea 307, kode irekia 29, datuen analisia 36, datu irekiak 43, web zerbitzu 21, merkataritza elektronikoa 40, lizentzia 2.353, ordenagailua 2.729, inprimagailua 42, telefonia mugikorra 37, zuntz optikoa 54, garbiketa 754.

Formas **descartadas por no tener evidencia** (0-2 páginas). Gallego: «mantemento evolutivo» (0), «mantemento de software» (1), «mantemento de aplicacións» (1), «robotización de procesos» (0), «xestión de relacións cos clientes» (0), «mineración de datos» (0), «dixitalización de documentos» (2). Euskera: «mantentze ebolutiboa» (0), «eboluzio-mantentze» (0), «kudeaketa dokumentala» (0), «datu-biltegia» (1), «edukien kudeatzaile» (1), «hodi konputazioa» (0), «sarbidetasun» (0), «kontsumitzaileekiko harremanen kudeaketa» (0). Quedan **pendientes**, sobre todo el mantenimiento evolutivo (una categoría de la SPEC): hay que buscarlos en pliegos reales en gallego o euskera.

Resultado: gl 27 positivos y 4 negativos; eu 30 positivos y 6 negativos. Muchas formas gallegas son idénticas al castellano una vez normalizadas (base de datos, ciencia de datos, sede electrónica, administración electrónica, comercio electrónico, software libre, automatización de procesos); esas no se duplican, las cubre el término `es`. El euskera es aglutinante: las regex llevan sufijo `\w*` (por ejemplo `\bdatu base\w*\b` cubre «datu-basea», «datu-baseak» y «datu-basearen»). Prueba con 16 frases sintéticas (no con pliegos) en gl, eu y ca: 15 dan la coincidencia esperada; el caso que falló era una frase mal construida (castellano con «móbiles»). El negativo gallego «limpeza» casa con un título real de la muestra («Servizo de limpeza e arranxo da trompeta…»).

Avisos: una forma en Wikipedia no garantiza que se use en contratación; los términos gl y eu son hipótesis de partida que conviene validar con la primera descarga real de licitaciones de Galicia y del País Vasco. Euskadi publica en su propia plataforma, no en el agregado de PLACSP analizado.

## 9. Limitaciones

- La evidencia viene de 3.271 títulos de 9 páginas de 3 feeds. No es el universo ni un histórico completo. Los recuentos sirven para ordenar términos, no como estimación de frecuencia.
- Los términos sin evidencia (es, en, ca) se mantienen por ser formas estándar. Su peso es de criterio, no de muestra.
- Los pesos 1 (ambiguos) son insuficientes por sí solos. El filtro necesita el análisis semántico de la SPEC §6 para decidir.
- Las categorías se asignan por el término, no por el objeto completo del contrato. La SPEC pide asignar categorías por el objeto real: esto es solo un primer filtro.
- Quedan sin cubrir abreviaturas frecuentes en pliegos («mto.», «ud.», «informát.»), que se valorarán en una iteración posterior.

## 10. Revisión S2 (Sonnet, 2026-11-29)

Script de validación `scratchpad/research/S2/val_kw.js` (fuera del repo): comprueba claves exactas, `lang`, `match`, `weight`, `reason`, slugs de categoría y subcategoría, duplicados, que los términos `phrase` y `word` estén ya normalizados, que todas las regex compilen con `new RegExp` (Node 24) y recalcula `evidence_count` sobre los 3.240 títulos únicos de `titles_extract.json`. Resultado final: 397 positivos y 138 negativos, 0 errores, todas las categorías y subcategorías cubiertas.

Correcciones:
1. **Regex catalanas que no casaban con el singular** (verificado con títulos y frases): `\bpagines? web\b` no reconocía «pàgina web»; `programes? informat…` no reconocía «programa informàtic»; `aplicacions? informatiques?` no reconocía «aplicació informàtica»; `plataformes? web/digitals` no reconocía «plataforma»; `sistemes? d informacio` no reconocía «sistema d'informació»; el negativo `licencies?` no reconocía «llicències» (con «ll»): 11 títulos reales sin detectar, ahora detectados. Para no sumar dos veces el mismo texto, los términos `ca` se limitaron a las formas que el término `es` no cubre (por ejemplo «pàgines web» en plural).
2. **Determinantes**: `desarrollo/diseño/rediseño (de|del) (la|las|el|los) (página|sitio|portal) web` y los equivalentes catalanes («desenvolupament de la pàgina web», «del lloc web») ya casan (prueba con frases).
3. **Pesos** bajados por falsos positivos o ambigüedad: `angular` 2 a 1 (título real sobre un seguidor solar con «resolución angular»), `api` 3 a 2 (título real «señales api movilidad»), `rag` 3 a 2 (siglas de 3 letras). Negativos: vehículos/flota 3 a 2 (hay software de gestión de flotas), papel 2 a 1, conectividad 2 a 1, digitalización de fondos/archivos/documentos 2 a 1 (digitalización es tema de la SPEC), «limpieza» sigue en 3 con la excepción «limpieza de datos».
4. **Corregido**: se quitó la alternativa «linguaje» de modelos de lenguaje (no existe en español ni en catalán).
5. **Añadidos** (SPEC §6 sin cubrir): gestor de expedientes y expediente electrónico (sedes electrónicas), sistemas de información geográfica, ChatGPT, desarrolladores y programadores; catalán: diseño web, gestor de continguts, comerç electrònic, programari/software lliure, codi obert, gestió d'expedients; negativos catalanes de hardware y licencias (ordinadors, impressores, equips informàtics, renovació de llicències). Más 67 términos gl y eu (sección 8).
6. **`evidence_count`** recalculado para todos con una única definición: nº de títulos únicos (texto del título) de la muestra que contienen el término. Difiere en 1 a 3 unidades de R4 en 5 términos, porque R4 deduplicaba por (expediente, título). 373 de los 535 términos tienen 0 apariciones (equivalentes estándar sin cobertura en la muestra).

Revisión de conflictos: los 41 títulos que casan a la vez con un positivo de peso mayor o igual a 2 y con algún negativo se leyeron uno a uno. Son de tres tipos: licencias de software sin trabajos (el negativo debe pesar), mantenimiento de licencias con soporte (conflicto real, lo decide el filtro) y falsos positivos del positivo («cms» como unidad o siglas de centros de salud, «aplicación de la directiva»), compensados por el negativo. Ningún negativo elimina por sí mismo una licitación válida porque solo restan puntos.

Límites de la revisión S2: no se repitió la revisión manual de 20 títulos; no se consultó ninguna fuente de pliegos reales en gallego o euskera; la validación de regex se hizo con la sintaxis de JavaScript (los patrones usan `\b`, `\w`, grupos, `?`, `|` y, en un caso, una anticipación negativa `(?! …)` válida también en Python). Se probaron con frases «sistema d'informació» e «intel·ligència artificial» (la normalización separa el apóstrofo y el punto medio).
