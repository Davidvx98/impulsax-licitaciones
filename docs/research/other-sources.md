# Fuentes distintas de la sindicación principal de PLACSP (R2)

- Fecha de verificación: 2026-11-29 (fecha del sistema).
- **Revisión S1 (Sonnet), 2026-11-29**: S1 repitió con peticiones propias las comprobaciones clave de este documento (TED, BOE, Cataluña, plataformas agregadas, Hacienda). Las correcciones y los hallazgos nuevos están marcados con «**[S1]**» y resumidos en la sección «Revisión S1» al final.
- Método: peticiones HTTP reales desde esta sesión, con el User-Agent indicado en la tarea. Las peticiones a contrataciondelestado.es y a los portales autonómicos se hicieron con GET (con `-r 0-200` cuando solo hacía falta la cabecera). Ritmo: una petición cada ~0,6 s.
- Procedencia: cada cifra de este documento viene de una respuesta obtenida en esta sesión, salvo que se marque como **no verificado**. Las descargas temporales están en `scratchpad/research/R2/` (fuera del repositorio).
- SPEC.md: se consultó solo para localizar las menciones de estas fuentes (líneas 11, 59-76, 113-121). El filtro de 70.000 € es un requisito del proyecto (presupuesto inferior a 70.000 €), no un umbral legal.

## 0. Resumen

| Fuente | Acceso | Autenticación | Cubre 24/11/2026 | Agregada en PLACSP |
|---|---|---|---|---|
| TED (API v3 de búsqueda) | POST JSON | No | Sí: 35 anuncios de España con CPV 48/72 publicados el 24/11 | No (fuente separada) |
| BOE (sumario, API de datos abiertos) | GET JSON | No | Sí: 34 anuncios en la sección V-A del 24/11 (7 licitaciones, 26 formalizaciones, 1 corrección) | No |
| PLACSP agregada (Atom) | GET Atom | No | Sí, como mínimo: 230 anuncios con fecha de publicación 24/11 en las 14 páginas recorridas | Es la propia fuente de agregación |
| Cataluña (PSCP, Socrata `ybgg-dgi6`) | CSV/JSON/XML/SoQL | No | Sí: 258 filas con fecha de anuncio 24/11 | Sí (contractaciopublica.cat) |
| Euskadi | Sin dataset de licitaciones localizado | — | No verificado | Sí (www.contratacion.euskadi.eus) |
| Madrid | Sin dataset de licitaciones localizado (solo estadística) | — | No verificado | Sí |
| Galicia (CPG) | RSS (plazos abiertos) | No | No verificado (el RSS no es un feed de publicación) | Sí (en el archivo; no en la instantánea actual) |
| Andalucía | Dataset 2019 en datos.gob.es | No | No verificado (no hay dataset reciente localizado) | Sí |
| Navarra | CSV/JSON/XML diario, cobertura declarada hasta 27-11-2026 | No | Cobertura declarada, no verificada por registro | Sí |
| La Rioja | Sin dataset localizado | — | No verificado | Sí |
| Illes Balears | CSV trimestral (contratos) | No | No verificado | No observado |
| Hacienda (portal de datos abiertos) | Ficha con ZIP mensuales y Atom | No | Ver sección d | Es la documentación de PLACSP |

Fuentes con cobertura del 24/11 **verificada con registros**: TED, BOE, PLACSP agregada (mínimo) y Cataluña. El resto queda como no verificado.

---

## a) TED: API de búsqueda v3

### a.1 Endpoint y acceso
- URL: `https://api.ted.europa.eu/v3/notices/search` (POST). Documentación: `https://docs.ted.europa.eu/` (HTTP 206, verificado).
- Acceso anónimo: la petición funciona sin clave API (HTTP 200 con el cuerpo de abajo). No he comprobado un límite de peticiones publicado.
- Formato de respuesta: JSON, con `notices` (array), `totalNoticeCount`, `iterationNextToken` y `timedOut`.
- Errores encontrados: un nombre de campo inválido devuelve HTTP 400 y la lista de 1830 valores admitidos. `estimated-value-glo` no devolvió valores en esta consulta. `estimated-value-cur-proc` devuelve la moneda ("EUR"); el importe está en `estimated-value-proc`.

### a.2 Cuerpo de la petición que funciona (verificado)
```json
{
  "query": "organisation-country-buyer=ESP AND publication-date>=20261124 AND publication-date<=20261128 AND classification-cpv=(48* OR 72*)",
  "fields": ["publication-number","publication-date","notice-type","organisation-name-buyer","organisation-country-buyer","notice-title","estimated-value-proc","estimated-value-cur-proc","estimated-value-lot","classification-cpv","place-of-performance-country-proc","deadline-receipt-tender-date-lot","procedure-type","contract-nature-main-proc"],
  "page": 1, "limit": 25, "scope": "ALL", "paginationMode": "PAGE_NUMBER"
}
```
- Las fechas de la consulta usan el formato `AAAAMMDD`. El país del comprador va en ISO-3 (`ESP`).
- La sintaxis de CPV con comodín y OR entre paréntesis funciona (`classification-cpv=(48* OR 72*)`).

### a.3 Resultados (verificado)
- Total devuelto: **116 anuncios** de España con comprador ESP y CPV 48* o 72*, publicados entre el 24 y el 27 de noviembre. Recorridas las 5 páginas de 25: 116 identificadores únicos.
- Distribución por fecha: 24/11: 35; 25/11: 26; 26/11: 32; 27/11: 23. No hay anuncios el 28/11, que es sábado.
- Tipos de aviso: `can-standard` 53 (adjudicación), `cn-standard` 47 (licitación), `can-modif` 9, `veat` 2, `pin-buyer` 2, `pin-only` 1, `can-social` 1, `pin-rtl` 1.
- Tipo de contrato: servicios 86, suministros 30.
- Todos cumplen CPV 48/72 y tienen comprador ESP (comprobado registro a registro).
- Controles del filtro (verificados): sin filtro de CPV, 1115 anuncios de ESP en el periodo; solo CPV 48*: 38; solo CPV 72*: 92; CPV 48* u 72*: 116; todos los países con CPV 48* u 72*: 1277. Coherencia: 38 + 92 - 116 = 14 anuncios con ambos CPV.

### a.4 Campos útiles
`publication-number`, `publication-date`, `notice-type`, `organisation-name-buyer`, `organisation-country-buyer`, `notice-title` (objeto multilingüe con claves ISO-3 **en minúscula**: `spa`, `cat`…; **[S1]** `notice-title.spa` devuelve el título en español, verificado; R2 lo vio en húngaro por tomar la primera clave), `estimated-value-proc` (importe; **[S1]** coincide con el *valor estimado* del contrato, no con el presupuesto base: en 5 anuncios de TED del 24/11 coincide con `EstimatedOverallContractAmount` de PLACSP; si es con o sin IVA, **no verificado** en documentación de TED), `classification-cpv`, `place-of-performance-country-proc`, `deadline-receipt-tender-date-lot`, `procedure-type`, `contract-nature-main-proc`, `links` (XML y PDF por idioma).

### a.5 Extracto
Ver `docs/research/ted-sample.json` (cuerpo, controles, distribuciones y tres anuncios recortados).

### a.6 Cobertura de TED para importes inferiores a 70.000 €
- Anuncios con importe en la muestra: 62 de 116 (54 sin importe). El mínimo es **223.314 €**; ninguno baja de 70.000 € ni de 216.000 €. Ver `ted-sample.json` → `importes`.
- Umbrales (Reglamento Delegado (UE) 2025/2152, adoptado el 22/10/2025 según la página de la Comisión): la Comisión confirma el número y la fecha de adopción, pero **las cifras no están verificadas en el texto oficial**. Resúmenes de terceros (CMS y Cuatrecasas, vía búsqueda) dan 140.000 € para suministros y servicios de la Administración central, 216.000 € para entes subcentrales y 5.404.000 € para obras, aplicables desde el 1/1/2026. EUR-Lex devolvió HTTP 202 y no pude leer el texto en esta sesión.
- Conclusión: la publicación en TED es obligatoria por encima de los umbrales europeos. Por debajo, el anuncio va a la plataforma nacional, y la publicación en TED es voluntaria (según la búsqueda; la directiva 2014/24/UE no se ha consultado en esta sesión). Por tanto, **TED no es fuente para contratos inferiores a 70.000 €**; solo puede aportar lotes de menos de 70.000 € dentro de un expediente que supere el umbral europeo (ver SPEC.md, línea 121).
- La muestra confirma el patrón: ningún anuncio con importe está por debajo de 223.314 €.

---

## b) Plataformas autonómicas

### b.1 Tabla resumen (verificado salvo indicación)

| Comunidad | Plataforma / dominio (HTTP) | Datos abiertos localizados | Formato y acceso | Frecuencia declarada | Agregada en PLACSP |
|---|---|---|---|---|---|
| Cataluña | PSCP, contractaciopublica.cat (206) | `ybgg-dgi6` (publicaciones de licitación) y `8idu-wkjv` (fase de ejecución), en analisi.transparenciacatalunya.cat | CSV (export 200), JSON, XML, SoQL; sin autenticación | Diaria (metadatos) | Sí: 32 en la instantánea actual; 2.450 en el archivo |
| País Vasco | contratacion.euskadi.eus (200 en /hasiera/); opendata.euskadi.eus (200 en /hasiera/) | "Registro de contratos" (IAS 2026, nota 8) y fichas de datos.gob.es por año (p. ej. a16003011, 2023). **No hay dataset de licitaciones localizado** | No verificado | No verificado | Sí: 28 en la instantánea; 1.136 en el archivo |
| Madrid | contratos-publicos.comunidad.madrid (206); datos.comunidad.madrid (200) | Solo estadística: "Contratos administrativos de la CA por tipo / forma / procedimiento de adjudicación" (ids 1914620, 1914621, 1933725) | No verificado | No verificado | Sí: 13 en la instantánea; 634 en el archivo |
| Galicia | contratosdegalicia.gal (200); abertos.xunta.gal (200) | Dataset 0288 "últimos días de presentación de ofertas": **RSS verificado** (200, application/xml, con ítems) | RSS (XML), sin autenticación; licencia CC BY-SA 4.0 (datos.gob.es) | No verificado | No en la instantánea; 145 en el archivo |
| Andalucía | juntadeandalucia.es (206) | datos.gob.es a01002820 "Licitaciones publicadas en el año 2019" (200; excluye contratos menores). No hay equivalente posterior localizado | No verificado (ficha de datos.gob.es) | No verificado | Sí: 8 en la instantánea; 795 en el archivo |
| Navarra | datosabiertos.navarra.es (200); hacienda.navarra.es (redirige a navarra.es; error TLS en curl) | `anuncios-licitaciones` (cobertura declarada 01-01-2026 a 27-11-2026) y `anuncios-licitaciones-2025` (anual) | CSV, JSON y XML; licencia CC BY 4.0 | Diaria (2026); anual (2025) | Sí: 3 en la instantánea; 130 en el archivo |
| La Rioja | web.larioja.org (200; antes www.larioja.org) | La IAS 2026 (nota 8) cita "Datos Abiertos de la CA de La Rioja"; **no localicé el dataset** | No verificado | No verificado | Sí: 1 en la instantánea; 47 en el archivo |
| Illes Balears | intranet.caib.es (200) | "Contractes Públics Govern Illes Balears" (CSV, CC BY, actualización trimestral); descripción truncada, no analizado | CSV | Trimestral | No observado |
| Canarias, C. Valenciana, Aragón, Castilla y León | No localizadas en esta sesión | — | — | — | No observadas en las 14 páginas |

### b.2 Notas por comunidad
- **Cataluña.** Dataset `ybgg-dgi6` ("Contractació pública a Catalunya: publicacions a la Plataforma de serveis de contractació pública"): 67 columnas; la fecha de anuncio es `data_publicacio_anunci`; la unidad es el lote (una fila por lote, según la ficha). Consultas SoQL verificadas: 258 filas con fecha de anuncio el 24/11 y 900 entre el 24 y el 28/11; el valor máximo es 2026-11-28T12:00. La descarga CSV completa no se terminó (más de 60 s y 838 MB recibidos en una prueba de rango). El dataset `8idu-wkjv` cubre solo la fase de ejecución (modificaciones, cesiones, prórrogas) y remite al de publicaciones. Metadatos: frecuencia "Diària"; licencia "See Terms of Use".
- **País Vasco.** La IAS 2026 (nota 8) cita el "Registro de Contratos del Gobierno Vasco" como dato abierto; es un registro de contratos y no un feed de licitaciones. La búsqueda de opendata.euskadi.eus devolvió 403 a curl; `/catalogo/-/` devolvió 404. No he podido recorrer el catálogo. **No verificado** cómo se publican las licitaciones en datos abiertos.
- **Madrid.** En el catálogo `datos.comunidad.madrid/dataset/?q=contratos` (67 resultados) no hay dataset de licitaciones: los conjuntos de contratos son estadística de empleo y de contratos administrativos agregados. La IAS 2026 (nota 8) cita un "Portal de datos abiertos del Portal de Contratación de la Comunidad de Madrid", cuya URL no he localizado.
- **Galicia.** El RSS del dataset 0288 lista los concursos con plazo de presentación abierto en los últimos días. No es un feed de publicación y **no sirve para contar anuncios del 24/11**. Según la búsqueda, la plataforma tiene más feeds que no he verificado.
- **Andalucía.** El único conjunto de datos.gob.es que he verificado es de 2019 (excluye contratos menores). El buscador de licitaciones de la Junta cubre los últimos cinco años de sus perfiles (según la web de transparencia), pero no es una descarga masiva. Existe también un "Registro de Contratos" desde 2023 (no verificado en detalle).
- **Navarra.** `anuncios-licitaciones` (diaria; cobertura declarada hasta el 27-11-2026; CSV, JSON y XML; CC BY 4.0). No descargué el recurso, así que la cobertura del 24/11 **no está verificada a nivel de registro**.
- **Illes Balears.** El CSV (trimestral) está en el catálogo de datos abiertos del Govern. No lo he analizado. No aparece en la agregación de PLACSP.

### b.3 Sindicación agregada de PLACSP: órganos y plataformas que aparecen (verificado)
- Fuente: `https://contrataciondelestado.es/sindicacion/sindicacion_1044/PlataformasAgregadasSinMenores.atom` (HTTP 200, 851.823 bytes, 85 entradas, 134 `deleted-entry`). Feed titulado "Plataformas Agregadas **Sin Menores**": excluye los contratos menores.
- Cadena de archivo: el feed tiene enlaces `rel="next"` y `rel="prev"`. Se recorrieron 14 ficheros: la instantánea actual, las 6 páginas `next` iniciales y 7 más hasta la instantánea del 23/11. Cada página tiene hasta 500 entradas. Instantáneas diarias encontradas: 28/11 (3 páginas), 27/11 (2), 26/11 (5), 24/11 (2) y 23/11 (1 página recogida).
- No aparece ninguna instantánea del 25/11 en la cadena. Los anuncios actualizados el 25/11 sí aparecen en las páginas del 26/11, así que no hay un hueco de datos, sino ausencia de ese fichero diario concreto en la cadena.
- Dominios (5.337 entradas únicas en las 14 páginas): contractaciopublica.cat 2.450; www.contratacion.euskadi.eus 1.136; www.juntadeandalucia.es 795; contratos-publicos.comunidad.madrid 634; www.contratosdegalicia.gal 145; hacienda.navarra.es 130; www.larioja.org 47.
- Órganos y plataformas de la instantánea actual (85 entradas), por región:

**Cataluña (contractaciopublica.cat)**: 32 anuncios, 24 identificadores de plataforma (ID_OC_PLAT), 24 órganos distintos:
- Institut Municipal Parcs i Jardins de Barcelona (3)
- Ajuntament de Castellterçol (2)
- Ajuntament de Martorelles (2)
- Ajuntament de Pau (2)
- Departament de la Presidència (2)
- Fundació Barcelona Mobile World Capital Foundation (2)
- ICFO - Institut de Ciències Fotòniques (2)
- Agència Catalana del Patrimoni Cultural (1)
- Ajuntament d'Albesa (1)
- Ajuntament de Canyelles (1)
- Ajuntament de Mataró (1)
- Ajuntament de Santa Coloma de Cervelló (1)
- Ajuntament de Vila-sacra (1)
- Consorci Institut Català d'Arqueologia Clàssica (1)
- Consorci Institut de Física d'Altes Energies (1)
- Consorci Port de Mataró (1)
- Consorci Sanitari Integral (1)
- Departament d'Agricultura, Ramaderia, Pesca i Alimentació (1)
- Departament d'Educació i Formació Professional (1)
- Entitat Municipal Descentralitzada de Bescaran (1)
- Foment de Ciutat SA (1)
- Fundació de Recerca Clínic Barcelona - Institut d'Investigacions Biomèdiques August Pi i Sunyer (1)
- Universitat de Barcelona (1)
- Àrea Metropolitana de Barcelona (1)

**País Vasco (www.contratacion.euskadi.eus)**: 28 anuncios, 20 identificadores de plataforma (ID_OC_PLAT), 19 órganos distintos:
- OSAKIDETZA - Servicio Vasco de Salud -Director General (5)
- Ayuntamiento de Mungia-Alcalde (3)
- Bilbao Zerbitzuak-Dirección (3)
- OSAKIDETZA - Servicio Vasco de Salud -Director Gerente (2)
- Abanto-Zierbena Zerbitzuak, S.L.-Consejo de Administración (1)
- Ayuntamiento de Amorebieta-Etxano-Alcaldía (1)
- Ayuntamiento de Eskoriatza-Pleno (1)
- Ayuntamiento de Galdakao-Alcalde (1)
- Ayuntamiento de Irun -Junta de Gobierno Local (1)
- Ayuntamiento de Lasarte-Oria -Alcaldía (1)
- Ayuntamiento de Oñati-Alcalde (1)
- Centro Kursaal S.A.-Gerencia (1)
- Gobierno Vasco-Consejero/a de Gobernanza Pública y Autogobierno (1)
- Gobierno Vasco-Secretaría General de Acción Exterior y Euskadi Global (1)
- ITELAZPI, S.A.-Consejo de Administración - ITELAZPI, S.A. (1)
- LANTIK-Diputado Foral y Presidente/a (1)
- Sociedad Fomento de San Sebastián, S.A.-Gerente (1)
- Tabakalera - Centro Internacional de Cultura Contemporánea-Gerencia y/o Director de Cultura, Presidente ó Vicepresidente del Consejo de Administración (1)
- UPV/EHU - Universidad del País Vasco-La Gerente de la UPV/EHU (1)

**Comunidad de Madrid (contratos-publicos.comunidad.madrid)**: 13 anuncios, 9 identificadores de plataforma (ID_OC_PLAT), 9 órganos distintos:
- Hospital Universitario La Paz (3)
- Hospital General Universitario Gregorio Marañón (2)
- Hospital Universitario del Tajo (2)
- Agencia de Seguridad y Emergencias Madrid 112 (1)
- Gerencia Asistencial de Atención Primaria (1)
- Hospital Asociado Universitario Virgen de la Poveda (1)
- Hospital Universitario Clínico San Carlos (1)
- Metro de Madrid, S.A. (1)
- Organismo Autónomo Mercantil Boletín Oficial de la Comunidad de Madrid (1)

**Andalucía (www.juntadeandalucia.es)**: 8 anuncios, 4 identificadores de plataforma (ID_OC_PLAT), 4 órganos distintos:
- Servicio Andaluz de Salud (5)
- Delegación Territorial de Justicia, Administración Local y Función Pública en Cádiz (1)
- Delegación Territorial de Sostenibilidad y Medio Ambiente en Jaén (1)
- Empresa Pública para la Gestión del Turismo y el Deporte de Andalucía, S.A. (1)

**Navarra (hacienda.navarra.es)**: 3 anuncios, 3 identificadores de plataforma (ID_OC_PLAT), 3 órganos distintos:
- Director Gerente del SNS-Osasunbidea (1)
- Junta General de la Mancomunidad de Valdizarbe - Izarbeibarko Mankomunitateko Batzar Nagusia (1)
- Tracasa Instrumental, S.L. (1)

**La Rioja (www.larioja.org)**: 1 anuncios, 1 identificadores de plataforma (ID_OC_PLAT), 1 órganos distintos:
- Instituto de la Vivienda de La Rioja, S.A. (1)

**Galicia (www.contratosdegalicia.gal)**: 0 anuncios en la instantánea actual de 85 entradas. Sí aparece en las páginas de archivo (145 anuncios distintos, ver sección b.3).

**Otros dominios**: ninguno de Canarias, Comunitat Valenciana, Aragón, Castilla y León ni Illes Balears aparece en la instantánea actual ni en las 14 páginas de archivo recorridas.


### b.4 Cobertura del 24/11 en la sindicación agregada
- La fecha de publicación inicial se toma de `cac-place-ext:AdditionalPublicationDocumentReference/cbc:IssueDate` (medio "Perfil del contratante" en 220 casos y "PCPCM - Perfil contratante" en 10), y no del `<updated>` de la entrada (CLAUDE.md, sección 4).
- Recuento de anuncios únicos con esa fecha: **24/11: 230** (Cataluña 97, Euskadi 53, Andalucía 50, Madrid 11, Navarra 8, Galicia 7, La Rioja 4). **25/11: 219**. **[S1] Estas cifras no se pueden reproducir y quedan sustituidas**: S1 contó sobre el ZIP completo de 202611 de la agregada (14.873 expedientes únicos): fecha **inicial** de licitación en perfil = 24/11 en **161** expedientes (Cataluña 83, Euskadi 36, Andalucía 24, Galicia 8, Madrid 4, Navarra 4, La Rioja 2); con algún anuncio de licitación (`DOC_CN`, rectificaciones incluidas) fechado 24/11: 339; con cualquier tipo de anuncio fechado 24/11: 767. Ver `placsp-feeds.md` sección 11.
- Es un **mínimo**: solo cuenta lo que aparece en las 14 páginas recorridas, y no sé si el feed completo tiene más. No está comparado con el feed principal de PLACSP (cubierto por otra fuente). **[S1]** Los expedientes de la agregada (1044) y del feed principal (643) no se solapan: 0 `<id>` comunes ni pares expediente+título comunes en el mes completo.
- Galicia aparece solo en el archivo, no en la instantánea actual.

---

## c) BOE: API de sumario

- URL: `https://www.boe.es/datosabiertos/api/boe/sumario/20261124` (GET con `Accept: application/json`): HTTP 200, `application/json`, 283.943 bytes, `status.code` "200". La del 25/11 también responde (HTTP 200).
- Documentación de la API: `https://www.boe.es/datosabiertos/api/api.php` (HTTP 200; `https://www.boe.es/datosabiertos/` redirige a ella).
- Sección V-A: "V. Anuncios. - A. Contratación del Sector Público" (código `5A`), 11 departamentos y **34 anuncios** el 24/11/2026 (BOE-S-2026-292):
  - 7 "Anuncio de licitación de"
  - 26 "Anuncio de formalización de contratos de"
  - 1 "Anuncio de corrección de errores de"
- Los anuncios aparecen en `item` bajo cada departamento, con `identificador`, `titulo`, `url_html`, `url_pdf` y `url_xml`. Verificado: `https://www.boe.es/diario_boe/txt.php?id=BOE-B-2026-38736` (HTML) y `https://www.boe.es/diario_boe/xml.php?id=BOE-B-2026-38736` (XML), ambos HTTP 200.
- Limitación: el BOE solo recoge los anuncios que los órganos envían al boletín, no todas las licitaciones. Frecuencia del sumario: no verificada en esta sesión.

---

## d) Ministerio de Hacienda: portal de datos abiertos de PLACSP

- Página de licitaciones (perfiles del contratante): `https://www.hacienda.gob.es/es-ES/GobiernoAbierto/Datos%20Abiertos/Paginas/LicitacionesContratante.aspx` (HTTP 200, verificado). Dice: "Este conjunto de datos se actualiza diariamente." Máximo de 500 entradas por fichero (la siguiente está en `atom:link rel="next"`). ZIP anuales desde 2012 hasta el año anterior y mensuales del año en curso. Patrón del ZIP mensual: `https://contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3_AAAAMM.zip`. El ZIP de 202611 responde HTTP 200 en `contrataciondelsectorpublico.gob.es` y en `contrataciondelestado.es` (verificado).
- Página de agregación: `https://www.hacienda.gob.es/es-ES/GobiernoAbierto/Datos%20Abiertos/Paginas/LicitacionesAgregacion.aspx` (HTTP 200). Excluye menores desde el 1/1/2016. Actualización diaria. ZIP mensual `https://contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_1044/PlataformasAgregadasSinMenores_AAAAMM.zip` (202611: HTTP 200).
- Página general: `https://www.hacienda.gob.es/es-ES/GobiernoAbierto/Datos%20Abiertos/Paginas/licitaciones_plataforma_contratacion.aspx` (HTTP 200). Declara **6 conjuntos de datos abiertos**:
  1. Licitaciones en perfiles del contratante, excluyendo contratos menores.
  2. Licitaciones por agregación, excluyendo contratos menores (desde 1/1/2016).
  3. Contratos menores publicados en perfiles (desde 1/1/2018).
  4. Encargos a medios propios (desde 1/7/2021).
  5. Consultas preliminares de mercado (desde 1/4/2022).
  6. Perfiles de contratante de los órganos de contratación alojados (relación de órganos, en XLSX).
- Documentación técnica de la sindicación: `https://www.hacienda.gob.es/DGPatrimonio/plataforma_contratacion/especificacion-sindicacion-1-3.pdf` (HTTP 200, 2,1 MB; PDF "Mecanismos de Sindicación de la Plataforma de Contratación del Sector Público", metadatos de 2020-08-06). La URL que aparece en la búsqueda con `/Documentacion/Publico/D.G.%20PATRIMONIO/` redirige a esta.
- Cobertura del 24/11: R2 no la verificó. **[S1] Verificada**: los ZIP de 202611 de 643, 1044 y 1143 se descargaron y se leyeron enteros; contienen el 24/11 (643: 414 expedientes con licitación inicial; 1044: 161; 1143: 14 menores con anuncio de licitación). Ver `placsp-feeds.md` sección 11.
- Avisos de usuarios (no verificados): en la ficha de datos.gob.es de la sindicación (e05250001), usuarios comentan enlaces ZIP rotos y datos desfasados, y el Ministerio responde que el incidente está corregido. Lo comprobado: el ZIP de 202611 responde 200 en esta sesión.
- Informe de supervisión OIReScon (IAS 2026, módulo 5, pág. 21 y nota 8): afirma que "todas las plataformas autonómicas ofrecen determinada información en datos abiertos", que esos conjuntos no han sido analizados, y que PLACSP distribuye sus datos abiertos en formato Atom. Verificado en el PDF con `pdftotext`.

---

## Tabla resumen (fuentes para el proyecto)

| Fuente | URL verificada (HTTP) | Formato | Autenticación | Cobertura | Frecuencia declarada | Agregada en PLACSP | Cubre 24/11 |
|---|---|---|---|---|---|---|---|
| TED v3 | `https://api.ted.europa.eu/v3/notices/search` (POST 200) | JSON | No | Anuncios por encima de umbral (ver a.6) | No verificado | No | Sí (35 de ESP con CPV 48/72) |
| BOE sumario | `https://www.boe.es/datosabiertos/api/boe/sumario/20261124` (200) | JSON | No | Sección V-A (34 anuncios el 24/11) | Diaria (no verificado) | No | Sí (34) |
| PLACSP agregada | `https://contrataciondelestado.es/sindicacion/sindicacion_1044/PlataformasAgregadasSinMenores.atom` (200) | Atom | No | 7 dominios autonómicos; excluye menores | Diaria | Es la agregación | Sí, mínimo 230 |
| Hacienda (contratante) | `.../LicitacionesContratante.aspx` (200); ZIP 202611 (200) | Atom/ZIP | No | Perfiles de PLACSP, excluye menores | Diaria | No | No verificado |
| Cataluña PSCP | `analisi.transparenciacatalunya.cat/d/ybgg-dgi6` (SoQL 200) | CSV/JSON/XML | No | Filas por lote | Diaria | Sí | Sí (258 filas) |
| Galicia CPG | `abertos.xunta.gal/.../acceso-aos-datos.rss` (200) | RSS | No | Plazos abiertos | No verificado | Sí (archivo) | No verificado |
| Navarra | `datosabiertos.navarra.es/dataset/anuncios-licitaciones` (200) | CSV/JSON/XML | No | Declarada 01-01 a 27-11-2026 | Diaria | Sí | Declarada |
| Andalucía | `datos.gob.es/.../a01002820` (200) | Ficha de datos.gob.es | No | Solo 2019 | — | Sí | No |
| Euskadi | `opendata.euskadi.eus/hasiera/` (200); búsqueda 403 | No verificado | No | No localizado | No verificado | Sí | No verificado |
| Madrid | `datos.comunidad.madrid/dataset/?q=contratos` (200) | Estadística | No | Sin licitaciones | — | Sí | No |

---

## Limitaciones de cobertura

1. **TED** solo recoge la publicación obligatoria por encima de los umbrales europeos. Por debajo, la publicación en TED es voluntaria. En la muestra no hay ningún anuncio con importe inferior a 223.314 €. TED no sirve para buscar contratos inferiores a 70.000 € salvo lotes dentro de expedientes grandes.
2. **Umbrales de TED 2026-2027**: el número del reglamento y su fecha están verificados; las cifras (140.000 € / 216.000 € / 5.404.000 €) vienen de resúmenes de terceros. No pude leer el DOUE en esta sesión (HTTP 202).
3. **El importe de TED** (`estimated-value-proc`) equivale al valor estimado del contrato de PLACSP (**[S1]** verificado por cruce en 5 anuncios); si incluye o no IVA, no verificado en la documentación de TED (el valor estimado es, por definición legal, sin IVA, pero no se consultó el texto de la ley en esta sesión).
4. **Sin datos de TED el 28/11**: es sábado.
5. **PLACSP agregada**: es el feed "Sin Menores", así que excluye los contratos menores. Los menores están en un dataset aparte de Hacienda (desde 2018).
6. **PLACSP agregada**: solo recoge a las entidades que publican por agregación. En los 14 ficheros recorridos aparecen 7 dominios; faltan Canarias, Comunitat Valenciana, Aragón, Castilla y León e Illes Balears.
7. **Cifra de 24/11 en la agregada (230)** es un mínimo: solo cuenta las páginas recorridas. El feed se ordena por fecha de actualización y no hay una instantánea de 25/11 en la cadena.
8. **Cataluña**: la unidad es el lote (fila). Las cifras de 258 y 900 son filas, no anuncios. La descarga CSV completa no se hizo.
9. **Galicia**: el RSS solo lista concursos con plazo abierto, no publicaciones. No sirve para contar anuncios del 24/11.
10. **Madrid**: en su catálogo no hay dataset de licitaciones; el dato abierto es estadística agregada. El portal de datos abiertos citado por la IAS no se ha localizado.
11. **Euskadi**: el catálogo de opendata.euskadi.eus no es accesible con curl en la búsqueda (403). No se ha localizado un dataset de licitaciones.
12. **Andalucía**: el dataset de licitaciones en datos.gob.es es de 2019. No se han localizado los posteriores.
13. **La Rioja**: la IAS la cita con datos abiertos, pero no se ha localizado el dataset.
14. **hacienda.navarra.es** (dominio que aparece en PLACSP) redirige a navarra.es con un error TLS en curl (schannel). No es un fallo de la fuente, pero puede afectar a un cliente automático.
15. **Avisos de usuarios** sobre ZIP rotos en la sindicación de Hacienda: no verificados; el ZIP de 202611 responde en esta sesión.
16. **Frecuencias** de TED y del BOE: no verificadas en documentación en esta sesión.

## Pendientes (no verificado)
- Texto oficial de los umbrales 2026-2027 (EUR-Lex 2025/2152, DOUE): HTTP 202, sin texto.
- Recorrer el catálogo de Euskadi para localizar un dataset de licitaciones (403 a la búsqueda).
- Localizar el portal de datos abiertos de Madrid citado por la IAS 2026 y el de La Rioja.
- Canarias, Comunitat Valenciana, Aragón y Castilla y León: no se localizó ninguna fuente en esta sesión.
- Cobertura del 24/11 en Navarra, Euskadi, Galicia y Andalucía a nivel de registro.
- Descarga completa del CSV de Cataluña (`ybgg-dgi6`) para contar los anuncios del 24/11 sin SoQL.


---

## Revisión S1 (Sonnet): comprobaciones independientes y correcciones

Todas con peticiones propias de S1 el 2026-11-29.

| # | Afirmación de R2 | Resultado de S1 |
|---|---|---|
| 1 | TED: POST `https://api.ted.europa.eu/v3/notices/search` sin clave, 35 anuncios de ESP con CPV 48/72 el 24/11 | **Confirmado**: HTTP 200, `application/json`, `totalNoticeCount` 35, `notices` 35, `iterationNextToken` null, `timedOut` false (consulta con `publication-date=20261124`, `limit` 50). Tipos: `cn-standard` 15, `can-standard` 14, `can-modif` 3, `veat` 1, `pin-only` 1, `can-social` 1. 21 con importe; el menor, 223.314 EUR |
| 2 | Título de TED en húngaro, idioma no controlable | **Corregido**: `notice-title` es un objeto con claves ISO-3 en minúscula; `notice-title.spa` da el español. Los `links.pdf` usan claves en mayúscula (`SPA`). Formato de `publication-date`: `2026-11-24+01:00` |
| 3 | `estimated-value-proc` sin saber qué es | **Aclarado**: coincide con el valor estimado (`EstimatedOverallContractAmount`) de PLACSP en 5 anuncios cruzados (634.176; 1.277.655,12; 2.604.672; 468.949,80; 256.724). Cruce hecho por importe y por el número de expediente que algunos títulos de TED incluyen (p. ej. `AMT-2027-0017`) |
| 4 | BOE: sumario del 24/11, 34 anuncios en V-A (7 licitaciones, 26 formalizaciones, 1 corrección) | **Confirmado**: `GET https://www.boe.es/datosabiertos/api/boe/sumario/20261124` con `Accept: application/json` → HTTP 200, `status.code` "200", `metadatos.fecha_publicacion` "20261124"; sección `5A` ("V. Anuncios. - A. Contratación del Sector Público"), 34 `item` (cada uno con `identificador`, `titulo`, `url_pdf`, `url_html`, `url_xml`); 26 «Anuncio de formalización de contratos», 7 «Anuncio de licitación de», 1 «Anuncio de corrección de errores». Con `Accept: application/xml` devuelve XML (HTTP 200, 155.481 B). `xml.php?id=BOE-B-2026-38736` → HTTP 200 `application/xml` |
| 5 | BOE como fuente de la fecha de publicación | **Matiz importante**: la fecha del BOE no es la de PLACSP. `BOE-B-2026-38738` (licitación del 24/11, «Suministro de una herramienta software para el sistema de facturación del Hospital Central de la Defensa…») está en el feed principal con `DOC_CN` en perfil el **13/11/2026**; `BOE-B-2026-38736` (gestión documental, `ASE/2026/143`), el **20/11/2026**. El BOE publica después. No usar el BOE para fijar la fecha inicial |
| 6 | Cataluña `ybgg-dgi6`: 258 filas con fecha de anuncio 24/11 | **Confirmado** (SoQL `count(*)` = 258). Además: **128 expedientes distintos** (`codi_expedient`) y por fase: «Anunci de licitació» 120 expedientes (247 filas), «Adjudicació» 3, «Expedient en avaluació» 3, «Anul·lació» 1, «Formalització» 1. Cruce con la agregada (1044): de los 120 expedientes con «Anunci de licitació», **117 están en el ZIP de 1044** por `ContractFolderID` (los 3 ausentes —dos «Contracte menor obres» y un curso de monitor de comedor escolar— no se encuentran por `ContractFolderID` en ningún ZIP de noviembre de 643, 1044 ni 1143; causa no determinada); los 8 expedientes con CPV 48/72 están todos en 1044. De los 117, 75 tienen su primer `DOC_CN` el 24/11 y el resto tiene una fecha inicial anterior (el dataset catalán registra también la fecha de la rectificación). El campo `es_agregada` vale `NO` en todas las filas del 24/11: **no** indica que el anuncio llegue a PLACSP |
| 7 | Agregada de PLACSP: 7 dominios en 14 páginas | **Confirmado en el mes completo** (14.873 expedientes únicos): exactamente esos 7 dominios, ningún otro (cifras por dominio en `placsp-feeds.md` 11.5). Ningún dominio de Canarias, Comunitat Valenciana, Aragón, Castilla y León ni Illes Balears |
| 8 | Páginas de Hacienda, especificación, ZIP | **Confirmado**: `licitaciones_plataforma_contratacion.aspx`, `LicitacionesContratante.aspx`, `LicitacionesAgregacion.aspx` → 200; `https://contrataciondelsectorpublico.gob.es/datosabiertos/especificacion-sindicacion.pdf` → 200, `application/pdf`, 2.359.604 B, `%PDF-`; `https://www.hacienda.gob.es/DGPatrimonio/plataforma_contratacion/especificacion-sindicacion-1-3.pdf` → 206 (con `Range`), `%PDF-`; `OrganosContratacion.xlsx` → 200, 1.525.012 B, `PK`. No se leyó el contenido de la especificación |
| 9 | Galicia RSS, Navarra, TED docs, BOE doc | Páginas `datosabiertos.navarra.es/dataset/anuncios-licitaciones` (200), Galicia 0288 (200), `docs.ted.europa.eu` (206), `boe.es/datosabiertos/api/api.php` (206): responden. Contenido de datos de Navarra y Galicia **no** revisado por S1 |

Sin verificar por S1 (heredado de R2, no repetido): umbrales 2026-2027 del DOUE (siguen siendo cifras de terceros); Euskadi, Madrid, La Rioja, Canarias, Valencia, Aragón y Castilla y León sin dataset de licitaciones localizado; cobertura a nivel de registro de Navarra, Euskadi, Galicia y Andalucía en sus datasets propios; `hacienda.navarra.es` con error TLS en curl.

Conclusión práctica para el extractor: las fuentes distintas de PLACSP **no añaden** cobertura verificada del 24/11 para el filtro de menos de 70.000 €: TED no tiene ningún anuncio de ESP por debajo de 223.314 € en la muestra, el BOE reproduce anuncios que ya están en PLACSP con fecha posterior, y el dataset de Cataluña queda cubierto por la agregada (117 de 120). Su uso queda como **contraste** (TED: valor estimado y CPV; Cataluña: comprobar que no falta ningún expediente catalán).
