# SOURCES.md: fuentes oficiales de contratación pública (versión final, verificada)

Fecha de verificación: **2026-11-29** (hora de España). Redactado y verificado por S1 (Sonnet) a partir de la investigación de R1 (sindicación de PLACSP) y R2 (otras fuentes), repitiendo por su cuenta las comprobaciones clave.

El 30/11 se incorporó el contraste autonómico de RV-S y RV2 en las secciones 2, 6.4 y 9, junto con la [guía de captura manual](docs/captura-manual.md).

**Convención de veracidad.** «Verificado» = comprobado con una petición o lectura real en esta sesión (se indica cómo). «No verificado» = no se pudo comprobar o no se intentó; no hay que darlo por cierto. Los detalles, cifras y muestras están en `docs/research/placsp-feeds.md` (sección 11 = revisión de S1), `docs/research/other-sources.md` y `data/raw/samples/`. Los informes de los agentes están en `docs/agent-reports/` (R1, R2, S1).

---

## 1. Resumen ejecutivo

1. **La fuente principal es la sindicación de datos abiertos de PLACSP** (ATOM + XML CODICE): 643 (perfiles del contratante, sin menores), 1044 (plataformas autonómicas agregadas, sin menores) y 1143 (contratos menores). El 24/11/2026 está en ellos **para lo que PLACSP sindica** (no se declara cobertura total, ver sección 9): verificado leyendo los ZIP completos de noviembre (643: 414 expedientes con anuncio de licitación inicial el 24/11; 1044: 161; 1143: 14 menores con anuncio de licitación).
2. **Cada feed trae el expediente completo** (importes sin y con IVA, valor estimado, CPV, NUTS, lotes, plazo, criterios, enlaces a PCAP/PPT con hash). No hace falta HTML ni navegador para los datos básicos; los PDF se descargan con GET.
3. **La fecha de publicación inicial** del anuncio de licitación = mínimo de `IssueDate` de los `ValidNoticeInfo` con `NoticeTypeCode=DOC_CN` (preferentemente medio «perfil»). Un `DOC_CN` posterior es una **rectificación** (verificado con el HTML del expediente).
4. **TED y BOE no añaden cobertura verificada** para el filtro de importe < 70.000 €: TED solo publica por encima de los umbrales europeos (menor importe en la muestra del 24/11: 223.314 €) y el BOE republica con fecha posterior anuncios que ya están en PLACSP. Sirven de **contraste**.
5. **El servidor de PLACSP es frágil**: WAF por User-Agent, respuestas `HTTP 200` con cuerpo de error, ZIP sin soporte `Range`, un documento con HTTP 500 persistente. Ver sección 7.
6. Resultado orientativo del 24/11 (CPV 48*/72* y base sin IVA < 70.000 €, **antes de la clasificación semántica**): 8 en 643 y 8 en 1044 (más 1 expediente de 643 con un lote < 70.000 € dentro de uno ≥ 70.000 €). Ver sección 11. **No es el resultado final.**

---

## 2. Tabla de fuentes

Resultado: **OK** = verificado y usable; **parcial** = verificado con reservas; **contraste** = útil solo para cotejar; **no localizado**.

| Fuente | URL (verificada) | Formato | Acceso | Cobertura | Frecuencia | Limitaciones | Verificada el | Resultado |
|---|---|---|---|---|---|---|---|---|
| PLACSP 643: licitaciones de perfiles del contratante, **sin menores** | `https://contrataciondelestado.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3.atom` | ATOM + CODICE (UTF-8) | Público; GET con User-Agent de navegador | Perfiles de contratante alojados en PLACSP; desde 1/1/2012 (texto de Hacienda). Nov 2026: 38.006 expedientes únicos | Página viva actualizada varias veces al día; ZIP mensual regenerado a diario ≈05:00 (Last-Modified). Hacienda: «se actualiza diariamente» | 500 entradas/página (≈18 MB, sin gzip); no incluye menores; tamaño | 2026-11-29 | **OK** (GET 200, `application/atom+xml`, 81 entradas en la página viva; ZIP leído entero) |
| PLACSP 1044: licitaciones **por agregación** (plataformas autonómicas), sin menores | `https://contrataciondelestado.es/sindicacion/sindicacion_1044/PlataformasAgregadasSinMenores.atom` | ATOM + CODICE | Público | 7 plataformas (sección 5), desde 1/1/2016. Nov 2026: 14.873 expedientes únicos | Instantánea diaria ≈03:00; ZIP diario ≈05:00 | Datos más pobres (sin criterios, solvencia, garantías, NIF del órgano ni importe con IVA; lotes sin importe ni CPV; PCAP sin hash); los enlaces van a la plataforma autonómica | 2026-11-29 | **OK** con reservas de contenido |
| PLACSP 1143: **contratos menores** | `https://contrataciondelestado.es/sindicacion/sindicacion_1143/contratosMenoresPerfilesContratantes.atom` | ATOM + CODICE | Público | Perfiles de contratante; desde 1/1/2018. Nov 2026: 46.174 menores únicos | Instantánea diaria ≈03:00; ZIP diario ≈05:00 | Casi todos ya resueltos (46.166 `RES`, 8 `ADJ`); solo ≈4,4 % tiene anuncio de licitación (`DOC_CN`) | 2026-11-29 | **OK** |
| PLACSP 1383: encargos a medios propios | `https://contrataciondelestado.es/sindicacion/sindicacion_1383/EMP_SectorPublico.atom` | ATOM + CODICE | Público | Desde 1/7/2021 | No determinada | No son licitaciones (`DOC_FORM_ENC`) | 2026-11-29 | OK; **fuera de alcance** |
| PLACSP 1403: consultas preliminares de mercado | `https://contrataciondelestado.es/sindicacion/sindicacion_1403/CPM_SectorPublico.atom` | ATOM + CODICE (raíz distinta) | Público | Desde 1/4/2022 | No determinada | No son licitaciones | 2026-11-29 | OK; **fuera de alcance** |
| ZIP mensuales de 643, 1044, 1143 | `https://contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3_AAAAMM.zip`; `.../sindicacion_1044/PlataformasAgregadasSinMenores_AAAAMM.zip`; `.../sindicacion_1143/contratosMenoresPerfilesContratantes_AAAAMM.zip` (el mismo patrón funciona en `contrataciondelestado.es`) | ZIP de ficheros `.atom` | Público; sin `Range` | Todas las páginas del mes | Mes en curso regenerado a diario ≈05:00 («hasta el día previo»); mes anterior congelado el día 1 | 643: 182 MB; 1044: 13 MB; 1143: 26 MB. Respuestas `200` con HTML de error de forma intermitente | 2026-11-29 | **OK** (202611 de los tres abierto y leído; 202610 con firma `PK`) |
| ZIP anuales | `.../licitacionesPerfilesContratanteCompleto3_AAAA.zip` (2025: 208.570.432 B, `PK`); `.../EMP_SectorPublico_2026.zip` (1.988.649 B) | ZIP | Público | Año completo | Anual | Muy grandes; contenido no abierto | 2026-11-29 | existencia verificada (firma `PK`) |
| PLACSP: detalle HTML del expediente (deeplink) | enlace de cada `<entry>`: `https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=<token>` | HTML (portal) | Público; seguir redirecciones; usar `Accept-Language: es-ES` | Un expediente | Tiempo real | El `idEvl` no se deriva del XML: usar el enlace tal cual; estabilidad en el tiempo no verificada | 2026-11-29 | **OK** (3 expedientes: HTTP 200, importes y plazo idénticos al XML) |
| PLACSP: documentos (PCAP/PPT/anexos) | `https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?cifrado=…&DocumentIdParam=…` (URI del XML) | PDF y otros | Público, GET | Documentos del perfil | — | Un caso con HTTP 500 persistente (`NullPointerException`) | 2026-11-29 | **OK** (4 de 5 documentos de 643 descargados; hash SHA-1 coincide en 4 de 4 comprobados) |
| Hacienda: ficha de datos abiertos | `https://www.hacienda.gob.es/es-es/gobiernoabierto/datos%20abiertos/paginas/licitaciones_plataforma_contratacion.aspx` y fichas `LicitacionesContratante.aspx`, `LicitacionesAgregacion.aspx` | HTML | Público | Documenta 6 conjuntos | — | — | 2026-11-29 | **OK** (HTTP 200) |
| Especificación de sindicación | `https://contrataciondelsectorpublico.gob.es/datosabiertos/especificacion-sindicacion.pdf` | PDF (2.359.604 B) | Público | Mecanismos de sindicación | — | **Contenido no leído** | 2026-11-29 | existe (HTTP 200, `%PDF-`) |
| Listas de códigos CODICE | `listURI` de cada código (p. ej. `http://contrataciondelestado.es/codice/cl/2.04/SyndicationContractFolderStatusCode-2.04.gc`) | genericode XML **ISO-8859-1** | Público | Estados, procedimientos, tipos… | — | Servidas como `text/html`; sin versión posterior de `SyndicationTenderingProcessCode` (2.08–2.11 dan 404) | 2026-11-29 | **OK** (29 descargadas en `data/raw/samples/codelists/`) |
| TED (Tenders Electronic Daily), API de búsqueda v3 | `POST https://api.ted.europa.eu/v3/notices/search` | JSON | Público, sin clave (no se comprobó un límite) | Anuncios europeos; España: 35 con CPV 48*/72* el 24/11 | No verificada | Solo publicación por encima de umbral europeo; el importe es el valor estimado | 2026-11-29 | **contraste** (HTTP 200) |
| BOE: API de sumarios | `GET https://www.boe.es/datosabiertos/api/boe/sumario/AAAAMMDD` (`Accept: application/json` o `application/xml`) | JSON / XML | Público | Sección V-A «Contratación del Sector Público»: 34 anuncios el 24/11 | Diaria (no verificada en documentación) | Solo lo que los órganos envían al BOE; fecha **posterior** a la de PLACSP | 2026-11-29 | **contraste** (HTTP 200) |
| Cataluña: datos abiertos de contratación (`ybgg-dgi6`) | `https://analisi.transparenciacatalunya.cat/resource/ybgg-dgi6.json` (SoQL) | JSON/CSV/XML | Público | Una fila por lote; 24/11: 258 filas, 128 expedientes (120 con «Anunci de licitació») | «Diària» (metadatos) | Redundante con 1044 (117 de 120 ya están) | 2026-11-29 | **contraste** (SoQL 200) |
| Navarra: `anuncios-licitaciones` | `https://datosabiertos.navarra.es/dataset/anuncios-licitaciones` | CSV/JSON/XML | Público | Cuatro registros del 24/11 en el CSV | Diaria (declarada) | Los cuatro figuran en 1044 | 2026-11-30 (RV-S) | **contraste** |
| Galicia: últimas publicaciones (0252) | [Ficha oficial](https://abertos.xunta.gal/catalogo/administracion-publica/-/dataset/0252/actualidade-plataforma-contratos-publicos) · [RSS](https://www.contratosdegalicia.gal/rss/ultimas-publicacions.rss) | RSS, ISO-8859-1 | Público | Últimas publicaciones de los últimos 15 días según el catálogo. 69 elementos en la consulta | No determinada | De 35 publicaciones con fecha del 24 al 29/11, 32 coinciden con 1044 por identificador gallego; las 3 restantes quedan fuera del objeto de la prueba | 2026-11-30 | **OK como contraste** |
| Galicia: últimos días para presentar ofertas (0288) | [Ficha oficial](https://abertos.xunta.gal/catalogo/administracion-publica/-/dataset/0288/ultimos-dias-presentacion-ofertas-plataforma) · [RSS](https://www.contratosdegalicia.gal/rss/ultimos-dias.rss) | RSS, ISO-8859-1 | Público | 29 elementos en la consulta | No determinada | Ventana de plazos; la muestra incluye un expediente adjudicado y no sirve como serie de publicaciones iniciales | 2026-11-30 | **contraste** |
| Euskadi: KontratazioA | [API de contratación](https://opendata.euskadi.eus/api-procurements/?api=procurements) | JSON | Público | 36 licitaciones del 24/11; todas figuran en 1044 | No determinada | El filtro de fecha de la API usa la última publicación. El contraste usa la primera publicación del registro | 2026-11-30 (RV2-H2, D-026) | **OK** para el contraste autonómico |
| Madrid: Portal de la Contratación Pública | [Buscador](https://contratos-publicos.comunidad.madrid/contratos) | HTML | Público; consulta manual | Las convocatorias ordinarias se agregan a 1044 | No determinada | El envío automático del filtro falló durante la revisión | 2026-11-30 (RV2-H3) | **parcial** |
| La Rioja, Andalucía (posterior a 2019), C. Valenciana, Canarias, Aragón, Castilla y León | — | — | — | — | — | Sin fuente autonómica de anuncios iniciales validada para la fecha | 2026-11-30 | **no localizado** (ver sección 6.4) |

---

## 3. PLACSP: feeds ATOM y ZIP

### 3.1 Los cinco feeds (verificados con GET el 2026-11-29)

| ID | HTTP | Tipo | Bytes (página viva) | Entradas | Tombstones | `<updated>` del feed | `rel="next"` |
|---|---|---|---|---|---|---|---|
| 643 | 200 | `application/atom+xml` | 2.307.078 | 81 | 0 | 2026-11-28T20:02:44.483+01:00 | `…licitacionesPerfilesContratanteCompleto3_20261128_200244.atom` |
| 1044 | 200 | idem | 851.823 | 85 | 67 | 2026-11-29T03:00:43.149+01:00 | `…PlataformasAgregadasSinMenores_20261128_030105.atom` |
| 1143 | 200 | idem | 1.150.885 | 114 | 0 | 2026-11-29T03:02:09.717+01:00 | `…contratosMenoresPerfilesContratantes_20261128_031124.atom` |
| 1383 | 200 | idem | 4.052.649 | 440 | 2 | 2026-11-28T01:01:13.227+01:00 | `…EMP_SectorPublico_20261027_010133.atom` |
| 1403 | 200 | idem | 4.990.376 | 501 | 0 | 2026-11-28T02:13:08.165+01:00 | `…CPM_SectorPublico_20260123_020827.atom` |

Los tamaños y cuentas coinciden con los de R1: dos mediciones independientes. El servidor responde `Transfer-Encoding: chunked`, sin `Content-Length` ni compresión (verificado: con `Accept-Encoding: gzip` no hay `Content-Encoding`).

### 3.2 Cadena de páginas (`rel="next"`)

- La página viva (`<nombre>.atom`) contiene lo último; cada página enlaza con la anterior en el tiempo mediante `<link rel="next">`. Las páginas archivadas se llaman `<nombre>_AAAAMMDD_HHMMSS[_n].atom`, donde `AAAAMMDD_HHMMSS` es la hora local de España en que se archivó (coincide con el `<updated>` de la página que la enlaza) y `_n` desambigua páginas del mismo instante. **El nombre no es predecible**: hay que seguir `rel="next"` desde la página viva (por ejemplo, no hay instantánea del 25/11 en 643 ni en 1044).
- Las entradas se reparten por `updated` **descendente y sin solaparse**; el límite es de ≈500 entradas por página (643: 500, 1044: 500, 1383: 440, 1403: 501).
- Cada modificación de un expediente genera una **entrada nueva** con el mismo `<id>` y distinto `<updated>`; las versiones antiguas permanecen en páginas archivadas.
- Cobertura continua verificada en los ZIP de 202611: sin huecos entre páginas consecutivas (los intervalos de `updated` son contiguos, con diferencias de segundos).

### 3.3 ZIP mensuales

- URL: `https://contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_<ID>/<nombre>_<AAAAMM>.zip`. Verificado: **202611 existe para 643, 1044 y 1143** (GET 200, `application/zip`, `PK`); **202610** también (firma `PK`: R1 para los tres, S1 para 1044); 202612 (mes futuro) devolvió HTML en lugar de ZIP.
- Tamaños (202611, 2026-11-29 05:00): 643 = 181.930.179 B (116 ficheros, 1.665 MB descomprimidos); 1044 = 13.382.514 B (50 ficheros); 1143 = 26.305.302 B (94 ficheros).
- **Contenido verificado abriéndolos**: la página viva y **todas las páginas archivadas del mes** como ficheros `.atom` independientes, con los mismos nombres que en HTTP. Los `rel` (`self`, `first`, `next`, `prev`) son **relativos** (solo el nombre de fichero). El `next` de la página más antigua apunta al mes anterior (su ZIP).
- El mes en curso se regenera a diario hacia las 05:00 (Last-Modified del 29/11 a las 05:00:22–05:00:50) con datos «hasta el día previo»: la última entrada del ZIP de 643 del 29/11 es del 28/11 20:01.
- **Cuándo usar el ZIP**: para cualquier fecha anterior a ≈2 días (>≈10 páginas, ≈18 MB cada una en 643). Para el día de hoy o el anterior, la cadena `rel="next"`.
- El servidor **ignora `Range`** (devuelve 200 con el cuerpo entero): no se puede sondear un ZIP con rangos. Para comprobar su existencia, leer solo la cabecera y cortar la transferencia (`curl … | head -c 4`), nunca `-r`.
- Respuesta intermitente: en ráfagas cortas, el servidor devolvió `HTTP 200` con `Content-Type: text/html` y un cuerpo «Redireccionando… Se ha producido u…» en lugar del ZIP. Validar siempre la firma `PK\x03\x04` y reintentar con espera.

### 3.4 Qué incluye cada feed

| | 643 | 1044 | 1143 |
|---|---|---|---|
| `ContractFolderStatusCode` | PRE, PUB, EV, ADJ, RES, ANUL | idem | RES (46.166) y ADJ (8) |
| Procedimientos (`ProcedureCode`) | 1, 2, 3, 4, 5, 7, 8, 9, 13, 14, 100, 999 | 1, 2, 3, 4, 5, 8, 9, 10, 13, 100, 999 (y 6 expedientes sin código); el `999` es frecuente (1.849) | 6 (contrato menor) |
| Anuncio de licitación (`DOC_CN`) | en todos los `PUB` | en todos los `PUB` | ≈4,4 % (2.043 de 46.174) |
| Importe sin IVA (`TaxExclusiveAmount`) | 100 % | 100 % (20 sin) | 100 % |
| Importe con IVA (`TotalAmount`) | 100 % | **0 %** | 100 % |
| Valor estimado | 100 % (2 sin) | 99,7 % | 67,9 % |
| Lotes con importe y CPV | sí (27.140 lotes: todos con importe) | **no** (0 de 18.313) | casi sin lotes |
| Criterios de adjudicación | 91 % de los `PUB` | 0 % | 0 % |
| Solvencia, garantías | 58–70 % | 0 % | 0 % |
| PCAP / PPT con enlace | 98 % / 98 % | 84 % / 83 % | 5 % |
| Hash del PCAP (`DocumentHash`) | 98 % | 0 % | 5 % |
| NIF / DIR3 / ID_PLATAFORMA del órgano | 100 / 78 / 100 % | 0 / 10,5 / 0 % (aparece `AgentParty`) | 100 / 75 / 100 % |
| NUTS del objeto | 100 % | 99,8 % | 100 % |

(Cobertura calculada sobre los expedientes únicos en estado `PUB` del ZIP de 202611, salvo 1143 que usa `RES`. 643: 8.023 `PUB`; 1044: 2.917 `PUB`; 1143: 46.166 `RES`.)

---

## 4. Estructura CODICE: rutas reales

Prefijos tal como vienen en el XML (verificados en la cabecera de los feeds y en 14 muestras). Los espacios de nombres:

- sin prefijo = `http://www.w3.org/2005/Atom`
- `cbc` = `urn:dgpe:names:draft:codice:schema:xsd:CommonBasicComponents-2`
- `cac` = `urn:dgpe:names:draft:codice:schema:xsd:CommonAggregateComponents-2`
- `cbc-place-ext` = `urn:dgpe:names:draft:codice-place-ext:schema:xsd:CommonBasicComponents-2`
- `cac-place-ext` = `urn:dgpe:names:draft:codice-place-ext:schema:xsd:CommonAggregateComponents-2`
- `at` = `http://purl.org/atompub/tombstones/1.0`

**Un parser debe resolver los espacios de nombres por URI, no por el texto del prefijo** (algunos parsers renombran los prefijos).

Rutas relativas a `<entry>`. `CFS` = `cac-place-ext:ContractFolderStatus`.

| Dato | Ruta | Notas |
|---|---|---|
| Clave del expediente | `id` | `…/licitacionesPerfilContratante/<n>` (643), `…/PlataformasAgregadasSinMenores/<n>` (1044), `…/datosAbiertosMenores/<n>` (1143). El número `<n>` es único entre los tres feeds (0 solapes) |
| Versión | `updated` | Con offset (`+01:00` invierno, `+02:00` verano) |
| Enlace oficial | `link/@href` | 643, 1143: deeplink de PLACSP. 1044: URL de la plataforma autonómica |
| Título | `title` | Normalmente igual a `CFS/cac:ProcurementProject/cbc:Name` |
| Resumen | `summary` | `Id licitación: <exp>; Órgano de Contratación: <nombre>; Importe: <sin IVA> EUR; Estado: <texto>` |
| Nº de expediente | `CFS/cbc:ContractFolderID` | **No único** entre órganos |
| Estado | `CFS/cbc-place-ext:ContractFolderStatusCode` | PRE, PUB, EV, ADJ, RES, ANUL |
| UUID TED | `CFS/cbc:UUID[@schemeName='TED']` | 18 % |
| Órgano (nombre) | `CFS/cac-place-ext:LocatedContractingParty/cac:Party/cac:PartyName/cbc:Name` | |
| Identificadores del órgano | `…/cac:Party/cac:PartyIdentification/cbc:ID` con `@schemeName` = `DIR3`, `NIF` o `ID_PLATAFORMA` | No en 1044 |
| Jerarquía / administración | `…/cac-place-ext:ParentLocatedParty` (recursivo, `cac:PartyName/cbc:Name`) | Del órgano hacia arriba: p. ej. «Yésero > Ayuntamientos > Huesca > Aragón > ENTIDADES LOCALES > Sector Público». Da administración, CCAA y a veces provincia |
| Tipo de poder adjudicador | `…/LocatedContractingParty/cbc:ContractingPartyTypeCode` | No en 1044 |
| Agente que publica | `…/cac:Party/cac:AgentParty/cac:PartyName/cbc:Name` | Solo 1044: «Generalitat de Catalunya», «Gobierno Vasco», «Gobierno de Navarra»… |
| Perfil del contratante | `…/LocatedContractingParty/cbc:BuyerProfileURIID` | |
| Dirección del órgano | `…/cac:Party/cac:PostalAddress` (`cbc:CityName`, `cbc:PostalZone`, `cac:AddressLine/cbc:Line`) | Sin provincia |
| Tipo de contrato | `CFS/cac:ProcurementProject/cbc:TypeCode` y `cbc:SubTypeCode` | |
| Presupuesto sin IVA | `CFS/cac:ProcurementProject/cac:BudgetAmount/cbc:TaxExclusiveAmount` | = «Presupuesto base de licitación sin impuestos» (HTML) |
| Presupuesto con IVA | `…/cac:BudgetAmount/cbc:TotalAmount` | No en 1044 |
| Valor estimado | `…/cac:BudgetAmount/cbc:EstimatedOverallContractAmount` | = «Valor estimado del contrato» (HTML) |
| CPV | `CFS/cac:ProcurementProject/cac:RequiredCommodityClassification/cbc:ItemClassificationCode` (repetible) | 98,7 % en 643 |
| Lugar | `…/cac:ProcurementProject/cac:RealizedLocation/cbc:CountrySubentityCode` (NUTS-2021) y `cbc:CountrySubentity` | NUTS de 5 caracteres = provincia; 4 = CCAA; `ES` = país |
| Duración | `…/cac:PlannedPeriod/cbc:DurationMeasure/@unitCode` (`DAY`, `MON`, `ANN`); `cbc:StartDate`, `cbc:EndDate` | 93 % en 643 |
| Prórrogas | `…/cac:ContractExtension/cac:OptionValidityPeriod/cbc:Description` (texto libre) | 31 % en 643 |
| Lotes | `CFS/cac:ProcurementProjectLot` (`cbc:ID`, `cac:ProcurementProject/cbc:Name`, `…/cac:BudgetAmount/cbc:TaxExclusiveAmount`, `…/cbc:TotalAmount`, `…/cac:RequiredCommodityClassification/cbc:ItemClassificationCode`, `…/cac:RealizedLocation/cbc:CountrySubentityCode`) | Sin importe ni CPV en 1044 |
| Procedimiento | `CFS/cac:TenderingProcess/cbc:ProcedureCode` | Ver tablas |
| Plazo de presentación | `CFS/cac:TenderingProcess/cac:TenderSubmissionDeadlinePeriod/cbc:EndDate` y `cbc:EndTime` | Sin zona horaria (hora de España; verificado contra el HTML); 99,9 % en 643 `PUB` |
| Presentación electrónica | `CFS/cac:TenderingProcess/cbc:SubmissionMethodCode` (1 electrónica, 2 manual) y `CFS/cac:TenderingTerms/cac:TenderRecipientParty/cbc:EndpointID` | `EndpointID` = `https://contrataciondelestado.es` (83 % en 643; no en 1044) |
| Criterios de adjudicación | `CFS/cac:TenderingTerms/cac:AwardingTerms/cac:AwardingCriteria` (`cbc:AwardingCriteriaTypeCode`, `cbc:AwardingCriteriaSubTypeCode`, `cbc:Description`, `cbc:WeightNumeric`, `cbc:Note`) | También por lote. **Solo una orientación**: el baremo real está en el PCAP |
| Garantías | `…/cac:TenderingTerms/cac:RequiredFinancialGuarantee` (`cbc:GuaranteeTypeCode`, `cbc:AmountRate`, `cbc:LiabilityAmount`) | |
| Solvencia | `…/cac:TendererQualificationRequest/cac:FinancialEvaluationCriteria`, `…/cac:TechnicalEvaluationCriteria`, `…/cac:SpecificTendererRequirement` | |
| PCAP | `CFS/cac:LegalDocumentReference` (`cbc:ID` = nombre del fichero; `cac:Attachment/cac:ExternalReference/cbc:URI`; `…/cbc:DocumentHash`) | |
| PPT | `CFS/cac:TechnicalDocumentReference` (misma forma) | |
| Anexos | `CFS/cac:AdditionalDocumentReference` (misma forma) | |
| Documentos del expediente | `CFS/cac-place-ext:GeneralDocument/cac-place-ext:GeneralDocumentDocumentReference` (`cbc:DocumentTypeCode`, `cac:Attachment/cac:ExternalReference/cbc:FileName`, `cbc:URI`) | Memoria justificativa, acuerdo de inicio, aprobación… |
| Anuncios | `CFS/cac-place-ext:ValidNoticeInfo` → `cbc-place-ext:NoticeTypeCode`; `cac-place-ext:AdditionalPublicationStatus/cbc-place-ext:PublicationMediaName`; `…/cac-place-ext:AdditionalPublicationDocumentReference/cbc:IssueDate` | Un `ValidNoticeInfo` puede tener varios `AdditionalPublicationStatus` (varios medios) y falta `IssueDate` en algunos |
| Resultado | `CFS/cac:TenderResult` (`cbc:ResultCode`, `cbc:AwardDate`, `cac:WinningParty`, `cac:AwardedTenderedProject/cac:LegalMonetaryTotal/cbc:TaxExclusiveAmount`, `cbc:ReceivedTenderQuantity`) | Adjudicaciones |
| Tombstone | `at:deleted-entry/@ref`, `@when`, `at:comment/@type` | Hijos de `<feed>`, no de `<entry>` |

### 4.1 Códigos imprescindibles

Todas las listas están en `data/raw/samples/codelists/` (genericode **ISO-8859-1**).

- **Estado** (`SyndicationContractFolderStatusCode-2.04`): `PRE` Anuncio Previo · `PUB` EN PLAZO · `EV` PENDIENTE DE ADJUDICACION · `ADJ` Adjudicada · `RES` Resuelta · `ANUL` Anulada.
- **Procedimiento** (`SyndicationTenderingProcessCode-2.07`): `1` Abierto · `2` Restringido · `3` Negociado sin publicidad · `4` Negociado con publicidad · `5` Diálogo competitivo · `6` Contrato menor · `7` Derivado de acuerdo marco · `8` Concurso de proyectos · `9` Abierto simplificado · `10` Asociación para la innovación · `11` Derivado de asociación para la innovación · `12` Basado en sistema dinámico de adquisición · `13` Licitación con negociación · `100` Normas internas · `999` Otros. **`14` no está en la lista y existe en el feed** (verificado en el HTML: «Abierto simplificado abreviado»).
- **Tipo de contrato** (`ContractCode-2.08`): `1` Suministros · `2` Servicios · `3` Obras · `7` Administrativo especial · `8` Privado · `21` Gestión de servicios públicos · `22` Concesión de servicios · `31` Concesión de obras públicas · `32` Concesión de obras · `40` Colaboración público-privada · `50` Patrimonial. En 1044 aparece además `999` (160 expedientes) sin figurar en la lista.
- **Tipo de anuncio** (`TenderingNoticeTypeCode-2.11`): `DOC_PIN` previo · `DOC_CN` licitación · `DOC_CD` pliegos · `DOC_CAN_ADJ` adjudicación · `DOC_FORM` formalización · `DOC_MOD` modificación · `DOC_CCN` finalización · `RENUNCIA` · `DESISTIMIENTO` · `ANUL_CN`, `ANUL_PIN`, `ANUL_CAN_ADJ`, `ANUL_FORM` (anulaciones) y otros 17 (30 en total).
- **Resultado** (`TenderResultCode-2.09`): `3` Desierto · `8` Adjudicado · `9` Formalizado (la lista tiene 11; 1383 usa `11`).

---

## 5. Plataformas agregadas a PLACSP (feed 1044)

Todo noviembre de 2026 (14.873 expedientes únicos) contiene **exactamente 7 dominios** (verificado leyendo el ZIP):

| Plataforma (dominio del enlace) | Expedientes nov. 2026 | Con licitación inicial el 24/11 | `AgentParty` observado |
|---|---|---|---|
| Cataluña: `contractaciopublica.cat` | 7.078 | 83 | Generalitat de Catalunya |
| País Vasco: `www.contratacion.euskadi.eus` | 3.003 | 36 | Gobierno Vasco |
| Andalucía: `www.juntadeandalucia.es` | 2.183 | 24 | no revisado |
| Comunidad de Madrid: `contratos-publicos.comunidad.madrid` | 1.477 | 4 | no revisado |
| Galicia: `www.contratosdegalicia.gal` | 539 | 8 | no revisado |
| Navarra: `hacienda.navarra.es` | 442 | 4 | Gobierno de Navarra |
| La Rioja: `www.larioja.org` | 151 | 2 | no revisado |

- **No aparecen** Canarias, Comunitat Valenciana, Aragón, Castilla y León, Illes Balears, Asturias, Cantabria, Castilla-La Mancha, Extremadura, Murcia ni las ciudades autónomas como dominio autónomo en 1044. Eso **no** significa que no estén en PLACSP: sus órganos publican en perfiles de PLACSP (643) y ahí aparecen (p. ej. ayuntamientos de Asturias, Aragón, Castilla-La Mancha o Murcia en las muestras de 643). El nombre oficial de cada plataforma autonómica no se ha verificado en una fuente oficial; la atribución se basa en el dominio y en `AgentParty`.
- Un expediente aparece en **un solo feed** (643, 1044 o 1143): 0 solapes entre los tres.
- Los datos de 1044 son más pobres (ver 3.4): para criterios, solvencia, garantías, importe con IVA o importe por lote hay que leer el PCAP/PPT en la plataforma autonómica.
- Las URL de documentos de 1044 apuntan a la plataforma (p. ej. `https://contractaciopublica.cat/portal-api/descarrega-document/…`, `https://www.contratacion.euskadi.eus/ac70cPublicidadWar/downloadDokusiREST/…`): descargables con GET en las dos plataformas probadas (R1); sin `DocumentHash`.

---

## 6. Contratos menores, TED, BOE y plataformas autonómicas

### 6.1 Contratos menores (feed 1143)

- Verificado: 46.174 expedientes únicos en noviembre, todos con `ProcedureCode=6`; 46.166 `RES` y 8 `ADJ`. **Ningún estado `PUB`**: el feed solo publica el menor cuando ya está resuelto.
- Solo 2.043 (≈4,4 %) llevan un anuncio `DOC_CN` y 1.863 `DOC_CD`; el resto solo trae la adjudicación (`DOC_CAN_ADJ`). Un menor con `DOC_CN` y plazo de presentación es el único que «admite presentación de ofertas» (SPEC §6). Plazo (`EndDate`) presente en el 24,9 % de los menores.
- Del 24/11: 2.007 menores con algún anuncio fechado el 24/11 (casi todos `DOC_CAN_ADJ`); **14** con `DOC_CN` inicial el 24/11; ninguno de esos 14 con CPV 48*/72*. Hay 28 menores con CPV 48/72 y algún anuncio fechado el 24/11; en los 25 inspeccionados el anuncio del 24/11 es una adjudicación (`DOC_CAN_ADJ`) o una renuncia, no una licitación.
- Los menores se tratan **aparte** (SPEC §6): la «fecha de publicación inicial de licitación» solo existe si hay `DOC_CN`.

### 6.2 TED (Tenders Electronic Daily)

- `POST https://api.ted.europa.eu/v3/notices/search`, `Content-Type: application/json`, sin autenticación. Cuerpo verificado (S1, HTTP 200): `{"query":"organisation-country-buyer=ESP AND publication-date=20261124 AND classification-cpv=(48* OR 72*)","fields":["publication-number","publication-date","notice-type","organisation-name-buyer","notice-title","estimated-value-proc","estimated-value-cur-proc","classification-cpv","deadline-receipt-tender-date-lot","procedure-type","contract-nature-main-proc"],"page":1,"limit":50,"scope":"ALL","paginationMode":"PAGE_NUMBER"}`. Fechas `AAAAMMDD`; país ISO-3.
- Respuesta: `notices`, `totalNoticeCount`, `iterationNextToken`, `timedOut`. El 24/11: 35 anuncios (15 `cn-standard`, 14 `can-standard`, 3 `can-modif`, 1 `veat`, 1 `pin-only`, 1 `can-social`). `notice-title` es un objeto por idioma con claves en minúscula (`spa`); `publication-date` llega como `2026-11-24+01:00`.
- `estimated-value-proc` = valor estimado (coincide con `EstimatedOverallContractAmount` de PLACSP en 5 anuncios cruzados). Menor importe del 24/11: **223.314 EUR**: TED **no cubre** < 70.000 € salvo lotes dentro de expedientes grandes.
- Umbrales europeos 2026-2027: Reglamento Delegado (UE) 2025/2152 (adoptado el 22/10/2025 según la página de la Comisión). Las cifras (140.000 / 216.000 / 5.404.000 EUR) son de resúmenes de terceros: **no verificadas en el DOUE**.
- Frecuencia de TED: no verificada.

### 6.3 BOE

- `GET https://www.boe.es/datosabiertos/api/boe/sumario/20261124` con `Accept: application/json` → 200, 283.943 B; con `application/xml` → 200. La sección `5A` («V. Anuncios. – A. Contratación del Sector Público») tiene 34 `item` el 24/11: 26 formalizaciones, 7 licitaciones y 1 corrección. Cada `item` lleva `identificador`, `titulo`, `url_pdf`, `url_html`, `url_xml`; `https://www.boe.es/diario_boe/xml.php?id=BOE-B-2026-38736` → 200.
- **La fecha del BOE no es la fecha de PLACSP**: dos licitaciones del BOE del 24/11 tienen `DOC_CN` en perfil el 13/11 y el 20/11. Uso: contraste de existencia, no de fecha.

### 6.4 Plataformas autonómicas (fuera de PLACSP)

- **Cataluña**: dataset Socrata `ybgg-dgi6` (una fila por lote; 24/11: 258 filas, 128 expedientes, 120 con «Anunci de licitació»; 117 de esos 120 están en 1044). Sirve de comprobación cruzada de 1044; no hace falta como fuente primaria.
- **Navarra**: el CSV de anuncios contiene cuatro registros del 24/11. Los cuatro figuran en 1044 y ninguno era TIC (RV-S).
- **Galicia**: la URL de descarga oficial de 0252 funciona. Cotejo del 30/11 por el identificador de la Xunta en URL (parámetro `N` o ruta corta) o referencia `PcPG`. Entre el 24 y el 29/11 hay tres publicaciones sin correspondencia en el corte local de PLACSP: 829647 (auditoría financiera), 829666 (mantenimiento de un edificio) y 829672 (limpieza). Se buscaron también por referencia u objeto en 643 y 1143. No aportan candidatas para la prueba. El RSS 0288 se verificó por su enlace oficial y se reserva para contrastar plazos.
- **Euskadi**: la [API oficial](https://opendata.euskadi.eus/api-procurements/?api=procurements) aporta anuncios con fecha de primera publicación aunque falle el buscador del catálogo. En el contraste del 24/11, las 36 licitaciones figuraban en 1044 (RV2-H2). El 25/11, el menor 2026/CO_MSUM/0046 tenía plazo de ofertas y apareció en la API sin coincidencia en los feeds consultados.
- **Madrid**: los anuncios ordinarios se agregan a 1044. El formulario directo por fecha rechazó los envíos automáticos de la prueba (RV2-H3). La [guía de captura manual](docs/captura-manual.md) enlaza al buscador y permite cotejar un listado abierto por el usuario. [Información oficial sobre la agregación](https://contratos-publicos.comunidad.madrid/perfil-contratante/publicidad-contrataciones)
- **Andalucía**: la Junta tiene un [listado de licitaciones en su perfil](https://www.juntadeandalucia.es/haciendayadministracionpublica/apl/pdc-front-publico/perfiles-licitaciones/licitaciones-publicadas). El explorador de texto recibió la página sin listado. SiREC tramita menores con concurrencia mediante invitación o publicación. Un ejemplo público con petición de ofertas es `CONTR 2026 398725`, diseño e impresión por 9.075 € sin IVA. El documento acredita la petición, pero su fecha de firma no se tomó como fecha de publicación inicial. [Resolución oficial](https://ws040.juntadeandalucia.es/sedeboja/lconsolidada/eli/es-an/res/2025/01/15/%281664474370%29/dof/20250128/spa/html/LE0000945161_20250128.html) · [Documento del expediente](https://www.juntadeandalucia.es/haciendayadministracionpublica/apl/pdc_sirec_documentacion/rest/descargar/documento/447270)
- **Canarias, Aragón y Castilla y León**: las vías autonómicas revisadas aportaron adjudicaciones con retraso, anuncios históricos o datos desactualizados, respectivamente. Para el periodo de prueba se usaron 643 y 1143 (RV2-H3). **La Rioja**: su [consulta de expedientes](https://www.larioja.org/contratacion-publica/es/licitaciones/consulta-expedientes) remite a PLACSP. Para **Comunitat Valenciana** no se ha validado otra fuente autonómica de anuncios iniciales del día.

**Consulta automatizada.** Desde D-028, `source-check` consulta directamente el RSS de Galicia, la API de Euskadi y los menores que Andalucía sigue mostrando como publicados con plazo de presentación. Andalucía aporta la fecha del primer anuncio `CONTNOT`. La consulta histórica del portal puede omitir expedientes ya resueltos. El informe separa las publicaciones directas de las licitaciones que ya han pasado la auditoría de Impulsax.

### 6.5 Portales de organismos estatales

El [Punto de Acceso General](https://administracion.gob.es/tu-espacio-europeo/derechos-obligaciones/empresas/contratacion-publica/participar-licitaciones/publicidad) indica que los perfiles del sector público estatal se alojan en PLACSP. Hay portales de proveedor que permiten contrastar expedientes y plazos.

- **Aena**: su [listado propio de licitaciones de menor cuantía](https://contratacion.aena.es/contratacion/ecompras/pedidos/) mostraba ocho el 30/11. Los siete publicados antes del 30/11 constan en 643. El octavo, SDR-99/2026 (equipamiento deportivo, 1.300 € sin IVA), se publicaba el mismo día de la consulta y no aparecía en el corte local. La denominación «cuantía menor» del portal no determina por sí sola el feed estatal.
- **Correos**: su [portal de convocatorias](https://pcc.correos.es/licitacion/licitaciones/) muestra MT270306 y MI270301. Los dos constan en 643. [Perfil oficial](https://www.correos.com/perfil-del-contratante/)
- **Adif, Renfe y AECID**: remiten a PLACSP para sus perfiles. Los listados trimestrales de menores de Adif se refieren a contratos aprobados. [Adif](https://www.adif.es/empresas-y-contratacion/contratacion/informacion-relativa-actividad-contractual) · [Renfe](https://grupo.renfe.com/es/es/proveedores-y-clientes) · [AECID](https://www.aecid.gob.es/es/perfil-del-contratante)
- **FNMT y Grupo Tragsa**: los perfiles de compra remiten a PLACSP. Tragsa mantiene en su portal anuncios excluidos de la LCSP, como licitaciones internacionales o arrendamientos. [FNMT](https://www.fnmt.es/perfil-de-contratante) · [Tragsa](https://www.tragsa.es/_layouts/15/grupotragsa/licitaciones.aspx)
- El informe de la IAS 2026 (OIReScon) afirma que todas las plataformas autonómicas ofrecen datos abiertos (verificado en el PDF por R2); no se han analizado.

---

## 7. Condiciones de acceso

| Tema | Hecho verificado |
|---|---|
| WAF / User-Agent | `contrataciondelestado.es` rechaza el User-Agent por defecto de curl y de Node («Request Rejected»). Funciona `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36` (usado en todas las pruebas). Definirlo en un único sitio (`scraper/config.ts`) |
| `HEAD` | Corta la conexión (instrucción del proyecto): usar `GET` |
| `Range` | **Ignorado** en `contrataciondelsectorpublico.gob.es` y en los ZIP: devuelve 200 con el cuerpo completo. No usarlo para sondear (R1 y S1 descargaron por error ZIP completos; ver informes) |
| Compresión | Sin `Content-Encoding`: las páginas de 643 pesan ≈18 MB |
| Dos hosts | `contrataciondelestado.es` (feeds, deeplinks, documentos) y `contrataciondelsectorpublico.gob.es` (ZIP, `OrganosContratacion.xlsx`, especificación). Los ZIP responden en ambos |
| Respuestas con éxito falso | `HTTP 200` + `text/html` + cuerpo de error en ZIP (intermitente). Validar firma `PK` o `<?xml` |
| Documentos | `GetDocumentByIdServlet` con GET, sin cookies: 200 `application/pdf`. Un caso persistente `HTTP 500` («Error 500: java.lang.NullPointerException», 42 B). Hash: `DocumentHash` = base64(SHA-1(fichero)) |
| Ritmo | Todas las pruebas, ≤ 2 peticiones/s; nunca se bloqueó. Concurrencia ≤ 4 por host (CLAUDE.md). Las respuestas de error intermitentes (ZIP) aparecieron tras varias descargas grandes interrumpidas seguidas; causa no determinada |
| Autenticación | Ninguna de las fuentes la necesita (PLACSP, TED, BOE, Cataluña) |
| Redirecciones | El deeplink redirige a `…/wps/portal/plataforma/buscadores/detalle/!ut/p/…`; usar `-L` |
| Idioma del HTML | Con `Accept-Language: es-ES,es;q=0.9` las etiquetas salen en español; sin él, en inglés |
| TLS | `hacienda.navarra.es` redirige a `navarra.es` con error TLS en curl (schannel): afecta a un cliente automático |

---

## 8. Estrategia de extracción (por prioridad, SPEC §5)

1. **Datos abiertos oficiales estructurados** → feeds 643, 1044 y 1143. Para el día D:
   - D = hoy o ayer: `GET` de la página viva y seguir `rel="next"` hasta que el `updated` mínimo de una página sea anterior a D 00:00 (hora de España); procesar esa última página y parar.
   - D más antiguo: descargar el ZIP del mes de D y leerlo en streaming (cada versión de un expediente se conserva en las páginas del mes en que se produjo). Si D es del mes en curso, el ZIP incluye hasta el día previo.
   - Conservar sin modificar cada página/ZIP descargado (hash SHA-256 propio) y trabajar sobre copias.
2. **API y endpoints públicos documentados** → TED v3 (contraste: valor estimado, CPV, `notice-title.spa`) y BOE (sumario, contraste de existencia).
3. **Archivos ATOM/XML/ZIP** → es el punto 1 (ya cubierto).
4. **Peticiones HTTP convencionales** → documentos de pliegos (`GetDocumentByIdServlet`, plataformas autonómicas) y el deeplink HTML cuando falte un dato.
5. **Extracción de HTML por selectores** → solo para el detalle de expediente (hora exacta de publicación del anuncio, estado, rectificaciones) y para plataformas autonómicas cuyos documentos no sean accesibles por el feed.
6. **Navegador automatizado** → no se ha necesitado para ningún dato de los feeds ni para los documentos probados. Solo si un documento autonómico lo exigiera (no verificado).

---

## 9. Limitaciones de cobertura conocidas

1. Los feeds no incluyen todo lo que el 24/11 aparece en el portal si el órgano publicó fuera de PLACSP y de las 7 plataformas agregadas (comunidades sin dataset localizado: ver 6.4). **No se declara cobertura total.**
2. 1044: sin importe con IVA, sin importe ni CPV por lote, sin criterios, sin solvencia, sin hash de documentos. Los lotes < 70.000 € dentro de expedientes mayores **no se pueden detectar desde el XML de 1044**; hay que leer el pliego.
3. 1143: solo menores ya resueltos; un menor abierto a ofertas sin resolver puede no estar aún. Casi ninguno publica licitación.
4. Fechas: `IssueDate` sin hora; la hora de publicación solo está en el HTML. `PublicationMediaName` es texto libre (variantes, erratas). Posible diferencia entre medio de perfil y DOUE/boletines (176 expedientes de 643 y 333 de 1044 en noviembre).
5. Importe de 643: 740 de 38.006 expedientes tienen `TaxExclusiveAmount` = 0 (acuerdos marco, etc.); en 491 de 7.180 expedientes con lotes la suma de lotes no coincide con el total. Importes ambiguos van a revisión, no se descartan.
6. TED: solo por encima de umbral; el BOE: solo lo enviado y con fecha posterior; Cataluña: una fila por lote, redundante con 1044.
7. El tamaño y la intermitencia del servidor (respuestas `200` con error, un PDF con 500) obligan a validar y reintentar; ver 7.
8. Documentos de 1044: sin hash; estabilidad de los enlaces no verificada.
9. La serie diaria de nuevas licitaciones es muy irregular entre días laborables y festivos: 643 ≈ 310–440 expedientes nuevos por día laborable en noviembre (24/11: 414), 1044 ≈ 150–200 (24/11: 161).
10. El [feed 1044](https://datos.gob.es/es/catalogo/e05250001-licitaciones-publicadas-en-la-plataforma-mediante-mecanismos-de-agregacion-excluyendo-los-contratos-menores) excluye los menores de plataformas agregadas. Una convocatoria todavía abierta puede constar solo en el portal de origen. 1143 recoge los menores publicados en perfiles alojados en PLACSP. El cruce del 25/11 con la API del País Vasco confirmó un caso de este hueco en la muestra.

---

## 10. No verificado (se mantiene como pendiente)

- Contenido del PDF de especificación de sindicación (no leído).
- Significado de `OverThresholdIndicator` y de `WeightNumeric=100` en acuerdos marco.
- Estabilidad en el tiempo del `idEvl` del deeplink y de los enlaces de los documentos de 1044.
- Significado exacto de los tombstones `CERRADA` (1044) y de la ausencia de tombstone para expedientes cerrados.
- Umbrales europeos 2026-2027 (texto del DOUE).
- Nombre oficial de cada plataforma autonómica.
- Frecuencia de actualización de TED y del BOE.
- Existencia de ZIP mensuales para 1383 y 1403 (solo se verificó el anual 2026 de 1383).
- Si el mismo expediente puede aparecer en 643 y 1044 con distinto `<id>` (solo se comprobó que no hay `<id>` ni pares expediente+título comunes en noviembre).
- Cobertura de Euskadi, Madrid, Navarra, Galicia, Andalucía y La Rioja en sus portales propios.

---

## 11. Cifras de referencia del 24/11/2026 (instantánea de los ZIP del 29/11 05:00)

| | 643 | 1044 | 1143 |
|---|---|---|---|
| Expedientes con licitación inicial en perfil el 24/11 | 414 | 161 | 14 con `DOC_CN` |
| Con algún `DOC_CN` fechado el 24/11 (incluye rectificaciones) | 476 | 339 | — |
| …con CPV 48*/72* (proyecto o lote) | 21 | 16 | 0 |
| …y presupuesto sin IVA < 70.000 € | 8 (+1 lote < 70.000 € en un expediente ≥ 70.000 €) | 8 | — |
| Rectificaciones del 24/11 de expedientes iniciales anteriores, con CPV 48/72 | 9 | 13 | — |

Son números de **partida** para el extractor, obtenidos con el criterio de la sección 12.2; no sustituyen a la clasificación semántica ni a la lectura de los pliegos. Antes de entregar hay que cotejar contra TED (35 anuncios con CPV 48/72 el 24/11), el dataset de Cataluña y el BOE.

---

## 12. Guía técnica para el extractor

### 12.1 Cómo paginar hacia atrás hasta una fecha

- Punto de entrada: URL de la sección 2. Seguir `<link rel="next" href=…>` (absoluta en HTTP; relativa dentro de un ZIP). Las páginas tienen ≈500 entradas, ordenadas por `updated` descendente. Parar cuando el menor `updated` de la página sea anterior a `AAAA-MM-DD 00:00:00+01:00` (o +02:00 en horario de verano).
- Nombre de página: `<base>_<AAAAMMDD>_<HHMMSS>[_<n>].atom` (hora local del archivado). No construir URL de páginas: son impredecibles.
- Historia mensual: ZIP `…/<base>_<AAAAMM>.zip`. Un ZIP de un mes cerrado no cambia después del día 1 05:00.

### 12.2 Fecha de publicación inicial y rectificaciones

```
CN  = ValidNoticeInfo con NoticeTypeCode == "DOC_CN" y con IssueDate
perf = CN cuyo PublicationMediaName, en minúsculas, contiene "perfil"
inicial = min(IssueDate de perf)           # si perf vacío: min(IssueDate de CN), marcar fuente="otro medio"
```
- Si no hay `DOC_CN`: no es una licitación publicada ese día. Guardarlo aparte (estados `PRE` con `DOC_PIN`, adjudicaciones sin licitación en 1143).
- Rectificación = `DOC_CN` con `IssueDate` posterior a `inicial`; el expediente es «rectificación publicada el día D» si algún `DOC_CN` tiene fecha D y `inicial` < D. Esos casos van al apartado de rectificaciones (SPEC §6).
- Guardar siempre las dos fechas (`inicial_perfil` y `inicial_cualquier_medio`) y marcar si difieren (ambigüedad DOUE/boletín vs perfil).
- `IssueDate` es una fecha sin hora ni zona. La publicación ocurre antes o el mismo día que la última modificación, así que basta con leer entradas con `updated` ≥ D.

### 12.3 Deduplicar

- Clave = número final de `<id>`. Entre versiones: conservar la de mayor `updated` y, si hace falta, acumular el histórico. Entre feeds: no hay solapes, pero deduplicar igualmente por `<id>` y, como segunda clave, `ContractFolderID` + nombre del órgano (el `ContractFolderID` por sí solo se repite entre órganos).
- Si hay un tombstone del mismo `ref` con `when` posterior al `updated` de la última versión, el expediente está retirado/anulado (`ANULADA` en 643).

### 12.4 Importes y lotes

- Filtro de importe: `TaxExclusiveAmount` < `--max-budget`. Guardar también `TotalAmount` (con IVA, ausente en 1044) y `EstimatedOverallContractAmount` (valor estimado).
- `TaxExclusiveAmount` = 0 (740 casos en 643): no descartar; usar el valor estimado y marcar importe ambiguo.
- Lotes: `cac:ProcurementProjectLot` hermanos de `cac:ProcurementProject`; en 643 cada uno con `TaxExclusiveAmount`, `TotalAmount` y CPV propios; en 1044 solo nombre e `ID`. Un expediente cuyo total es ≥ 70.000 € puede tener lotes < 70.000 € (apartado separado). La suma de lotes no siempre cuadra con el total.

### 12.5 Documentos

- Cada documento es un `*DocumentReference` con `cbc:ID` (nombre de fichero), `cac:Attachment/cac:ExternalReference/cbc:URI` y `cbc:DocumentHash`. PCAP = `cac:LegalDocumentReference`, PPT = `cac:TechnicalDocumentReference`, anexos = `cac:AdditionalDocumentReference`; no todos los expedientes traen todos (en 643, 98 % PCAP y PPT).
- Descargar con GET y User-Agent de navegador, **usando la URL tal como la entrega el parser XML** (no recodificar). Comprobar `%PDF-` y comparar `base64(SHA-1(bytes))` con `DocumentHash` (verificado con 4 PDF). Manejar HTTP 500 como documento no disponible. Los nombres que usa cada órgano para PCAP/PPT varían: clasificar por la etiqueta de la referencia y por el contenido.

### 12.6 Trampas

- Codificación: feeds y ZIP UTF-8; **listas `.gc` ISO-8859-1**; servidas como `text/html`.
- Espacios de nombres: leer por URI; los prefijos son `cbc`, `cac`, `cbc-place-ext`, `cac-place-ext`, `at`.
- Opcionales: casi todo (ver cobertura 3.4). `AdditionalPublicationDocumentReference` puede faltar; `ValidNoticeInfo` repetido; `PublicationMediaName` libre.
- Zonas horarias: `updated` con offset; `IssueDate`, `EndDate`, `EndTime` sin zona (hora de España).
- Estado `EV` = pendiente de adjudicación (el plazo ya terminó). `ProcedureCode=14` no figura en la lista. `TypeCode=999` en 1044.
- ZIP: sin `Range`; validar `PK`; respuestas 200 con HTML de error intermitentes.
- Windows: en Python, abrir con `encoding='utf-8'`; la consola corrompe acentos al imprimir.
- Los feeds 1383 y 1403 tienen otra estructura (raíz `PreliminaryMarketConsultationStatus` en 1403) y no son licitaciones: ignorar.
