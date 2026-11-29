# PLACSP: sindicación de datos abiertos (feeds ATOM, ZIP mensuales y XML CODICE)

Documento de investigación de la tarea R1 (ejecutor Haiku), **revisado y corregido por S1 (Sonnet)** el 2026-11-29 (hora local de España, +01:00). Las correcciones y los hallazgos de S1 están marcados con «**[S1]**» y resumidos en la sección 11 (leer primero).
Todo lo que aparece como «verificado» se comprobó con una petición o lectura real en esta sesión. Lo que no se pudo comprobar se marca como **no verificado** o **no observado**.

Muestras: `data/raw/samples/` (14 XML + `manifest.json`). Listas de códigos: `data/raw/samples/codelists/` (29 .gc + `manifest.json` + `TABLAS-CODIGOS.md`). Descargas temporales y logs de la investigación: fuera del repo, en `scratchpad/research/R1/`.

---

## 0. Resumen

- Hay **6 conjuntos abiertos oficiales** de licitaciones (no 4): perfiles del contratante sin menores (643), agregación sin menores (1044), contratos menores (1143), encargos a medios propios (1383), consultas preliminares de mercado (1403) y el listado de perfiles de contratante (`OrganosContratacion.xlsx`, no es un feed de licitaciones). La página `contrataciondelestado.es/wps/portal/plataforma/datos_abiertos` solo lista 4 de ellos; la página de Hacienda `licitaciones_plataforma_contratacion.aspx` lista los 6 (verificado con ambas).
- Los cinco feeds ATOM responden 200 con `application/atom+xml`, paginados con `<link rel="next">` hasta un archivo de 500 entradas aproximadamente.
- Los ZIP mensuales de **202610 y 202611 existen para 643, 1044 y 1143**. Comprobado por firma `PK` y HTTP 200. **No hay soporte de rangos**: el servidor ignora `Range` y devuelve el ZIP entero (200, sin `Content-Range`). **[S1]** Contenido interno verificado abriendo los ZIP de 202611 (sección 11.2): contienen la página viva y todas las páginas archivadas del mes, con el mismo formato que la cadena `rel="next"`.
- **Incidente de esta sesión**: con la prueba de rango se descargaron por error los 8 ZIP completos (≈458 MB) antes de advertirlo. Se borraron del scratchpad al instante. Ver sección 9.
- Las entradas llevan CODICE 2.x embebido en `cac-place-ext:ContractFolderStatus`. El `DocumentHash` de los pliegos es **SHA-1 en base64** (verificado con dos PDF descargados: coincidencia exacta).
- Los enlaces de documentos de 643 son `GetDocumentByIdServlet`; **de 3 probados, 2 descargan PDF válido (`%PDF`) y 1 devuelve HTTP 500 de forma reproducible**. Los de 1044 (dos probados: Cataluña y Euskadi) apuntan a plataformas autonómicas y devuelven PDF.

---

## 1. Conjuntos oficiales y URL verificadas

Páginas oficiales consultadas (todas 200, verificadas con GET):

- Hacienda, lista de conjuntos: `https://www.hacienda.gob.es/es-es/gobiernoabierto/datos%20abiertos/paginas/licitaciones_plataforma_contratacion.aspx`. Describe 6 conjuntos, con fecha de inicio: 643 (desde 1/1/2012), 1044 (desde 1/1/2016), 1143 (desde 1/1/2018), 1383 encargos (desde 1/7/2021), 1403 consultas preliminares (desde 1/4/2022), perfiles (XLSX).
- Portal oficial: `https://contrataciondelestado.es/wps/portal/plataforma/datos_abiertos`. Lista 4 conjuntos y enlaza el ZIP de la herramienta OpenPLACSP 2.2 y su manual.
- Página de cada conjunto en Hacienda (`licitacionescontratante.aspx`, `licitacionesagregacion.aspx`, `contratosmenores.aspx`, `encargosmediospropios.aspx`, `consultaspreliminaresmercado.aspx`). Cada una documenta el patrón ZIP y el `atom:link rel="next"`.
- Especificación de sindicación (PDF, 2.36 MB, `%PDF-`): `https://contrataciondelsectorpublico.gob.es/datosabiertos/especificacion-sindicacion.pdf`. Metadatos: título «Mecanismos de Sindicación de la Plataforma de Contratación del Sector Público», creado 2024-09-17. **No leí su contenido completo**; no lo he usado como fuente de estructura.

Tabla de conjuntos (feeds verificados con GET; ver sección 2 para cabeceras):

| ID | Conjunto | Feed ATOM verificado | ZIP mensual (patrón oficial) | ZIP anual | Desde |
|---|---|---|---|---|---|
| 643 | Licitaciones de perfiles del contratante, **excluye menores** | `https://contrataciondelestado.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3.atom` | `https://contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3_AAAAMM.zip` | `..._AAAA.zip` | 2012 |
| 1044 | Licitaciones por mecanismos de agregación, **excluye menores** | `https://contrataciondelestado.es/sindicacion/sindicacion_1044/PlataformasAgregadasSinMenores.atom` | `https://contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_1044/PlataformasAgregadasSinMenores_AAAAMM.zip` | `..._AAAA.zip` | 2016 |
| 1143 | Contratos menores de perfiles del contratante | `https://contrataciondelestado.es/sindicacion/sindicacion_1143/contratosMenoresPerfilesContratantes.atom` | `https://contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_1143/contratosMenoresPerfilesContratantes_AAAAMM.zip` | `..._AAAA.zip` | 2018 |
| 1383 | Encargos a medios propios | `https://contrataciondelestado.es/sindicacion/sindicacion_1383/EMP_SectorPublico.atom` | no hay mensual (ZIP anual) | `https://contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_1383/EMP_SectorPublico_AAAA.zip` | 2021-07-01 |
| 1403 | Consultas preliminares de mercado | `https://contrataciondelestado.es/sindicacion/sindicacion_1403/CPM_SectorPublico.atom` | no hay mensual (ZIP anual) | `https://contrataciondelsectorpublico.gob.es/sindicacion/sindicacion_1403/CPM_SectorPublico_AAAA.zip` | 2022-04-01 |
| — | Perfiles de contratante (órganos, no licitaciones) | — | — | `https://contrataciondelsectorpublico.gob.es/datosabiertos/OrganosContratacion.xlsx` (XLSX, 1,525,012 B, `PK`) | — |

Notas:
- Los feeds de 1383 y 1403 son **verificados** con GET (sección 2). Sus ZIP anuales: 2026 verificado (sección 3); el patrón de 1383 y 1403 viene de la página de Hacienda (verificado en el texto de la página).
- El texto oficial de 1044 habla de «mecanismos de agregación»: la entrada es de entidades **sin perfil propio en PLACSP**. En 84 de las 85 entradas de la página 1 de 1044, los enlaces apuntan a plataformas autonómicas (ver sección 5.5).
- El texto oficial dice que el ZIP mensual del mes en curso «contiene la actualización hasta el día previo» (verificado en la página de Hacienda; la fecha Last-Modified de los ZIP de noviembre confirma la regeneración diaria, sección 3).

---

## 2. Verificación de feeds (paso 1)

Peticiones GET con User-Agent de navegador (Chrome 130). Ritmo de 1 petición por segundo.

| Feed | HTTP | Content-Type | Bytes | Entradas `<entry>` | Tombstones (raíz) | `<updated>` del feed | Rango `<updated>` de las entradas | `rel="next"` |
|---|---|---|---|---|---|---|---|---|
| 643 (página 1) | 200 | application/atom+xml | 2,307,078 | 81 | 0 | 2026-11-28T20:02:44.483+01:00 | 2026-11-27T19:18:57 → 2026-11-28T20:01:17 | `.../sindicacion_643/licitacionesPerfilesContratanteCompleto3_20261128_200244.atom` |
| 1044 (página 1) | 200 | application/atom+xml | 851,823 | 85 | 67 (todos `CERRADA`) | 2026-11-29T03:00:43.149+01:00 | 2026-11-27T17:11:52 → 2026-11-29T02:00:06 | `.../sindicacion_1044/PlataformasAgregadasSinMenores_20261128_030105.atom` |
| 1143 (página 1) | 200 | application/atom+xml | 1,150,885 | 114 | 0 | 2026-11-29T03:02:09.717+01:00 | 2026-11-27T15:06:10 → 2026-11-29T02:05:41 | `.../sindicacion_1143/contratosMenoresPerfilesContratantes_20261128_031124.atom` |
| 1383 EMP (página 1) | 200 | application/atom+xml | 4,052,649 | 440 | — | 2026-11-28T01:01:13.227+01:00 | 2026-10-23T11:30:12 (+02:00) → 2026-11-27T15:51:36 | `.../sindicacion_1383/EMP_SectorPublico_20261027_010133.atom` |
| 1403 CPM (página 1) | 200 | application/atom+xml | 4,990,376 | 501 | — | 2026-11-28T02:13:08.165+01:00 | 2026-01-13T10:29:11 → 2026-11-27T14:29:19 | `.../sindicacion_1403/CPM_SectorPublico_20260123_020827.atom` |

Cabeceras (las mismas en todos): `Transfer-Encoding: chunked` (sin `Content-Length`), `Vary: Accept-Encoding`, `Last-Modified` de la página 1 de 643: `Sat, 28 Nov 2026 19:02:46 GMT`. Codificación UTF-8, declaración `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`.

Observaciones:
- La URL de `rel="self"` coincide con la URL pedida. `rel="first"` apunta a la página 1 (el feed «vivo»).
- Los `<link>` de cada entrada son **deeplinks** (sección 7.1) en 643 y 1143; en 1044 apuntan a la plataforma autonómica. En 1383 y 1403 no lo he comprobado.
- El texto oficial dice «máximo de 500 entradas por fichero». Se observó **501** en la página 1 de 1403, así que el límite es aproximado.

---

## 3. ZIP mensuales 202611 y 202610 (paso 2)

Método: GET con `-r 0-200`. **El servidor no atiende `Range`**: respondió 200 con el cuerpo entero (sin `Content-Range`, sin `Accept-Ranges`). Por tanto **no se puede obtener el tamaño con `Content-Range`**; el tamaño de la tabla es el del archivo completo, que se descargó por error (sección 9).

| Conjunto | Mes | HTTP | Content-Type | Firma | Bytes (archivo completo) | Last-Modified (GMT) |
|---|---|---|---|---|---|---|
| 643 | 202611 | 200 | application/zip | `PK` | 181,930,179 | 2026-11-29 05:00:22 |
| 643 | 202610 | 200 | application/zip | `PK` | 193,793,721 | 2026-11-01 05:00:21 |
| 1044 | 202611 | 200 | application/zip | `PK` | 13,382,514 | 2026-11-29 05:00:45 |
| 1044 | 202610 | 200 | application/zip | `PK` | 14,837,358 | 2026-11-01 05:00:38 |
| 1143 | 202611 | 200 | application/zip | `PK` | 26,305,302 | 2026-11-29 05:00:50 |
| 1143 | 202610 | 200 | application/zip | `PK` | 25,333,026 | 2026-11-01 05:00:44 |
| 1383 | 2026 (anual) | 200 | application/zip | `PK` | 1,988,649 | 2026-11-29 05:00:54 |
| 1403 | 2026 (anual) | 200 | application/zip | `PK` | 742,562 | 2026-11-29 05:00:55 |

Lectura: el ZIP del mes en curso se regenera a diario hacia las 05:00 (Last-Modified del día); el del mes anterior queda congelado el día 1 a las 05:00. Esto es consistente con el texto oficial, pero **el contenido interno de los ZIP no está verificado** (no lo abrí, no hay listado de entradas).

Otros enlaces de la página de 1044 que existen en el HTML oficial pero no se verificaron con petición: ZIP anuales 2016-2025 y `PlataformasAgregadasSinMenores_2026.zip`. **[S1]** Verificados por S1 con GET (HTTP 200, firma `PK`): `licitacionesPerfilesContratanteCompleto3_2025.zip` (208.570.432 B) y `EMP_SectorPublico_2026.zip` (1.988.649 B, coincide con R1). Y `OrganosContratacion.xlsx` (1.525.012 B, `PK`). Aviso: **S1 repitió el error de descarga de R1 con estos tres** (ver el informe S1): el servidor ignora `Range` y se descargaron enteros (≈213 MB en total, descartados sin abrir).

**[S1] Comportamiento intermitente observado**: en una ráfaga de ≈3 min, peticiones de ZIP válidas devolvieron `HTTP/1.1 200 Error`, `Content-Type: text/html` con un cuerpo `<html>…Redireccionando… Se ha producido u…` (en vez del ZIP). Minutos después las mismas URL devolvieron el ZIP (8 de 8 intentos). Un cliente debe comprobar la firma `PK` (o el Content-Type), no solo el código HTTP, y reintentar con espera.

---

## 4. Paginación `rel="next"` del feed 643 (paso 3)

Cadena seguida: 4 páginas (la viva + 3 archivadas). Guardadas en `scratchpad/research/R1/feeds/` (fuera del repo).

| Página | Nombre (URL) | `<updated>` del feed | Entradas | Entradas únicas | Rango `<updated>` de sus entradas (+01:00) |
|---|---|---|---|---|---|
| 1 (viva) | `licitacionesPerfilesContratanteCompleto3.atom` | 2026-11-28T20:02:44.483 | 81 | 80 | 27-nov 19:18:57 → 28-nov 20:01:17 |
| 2 | `..._20261128_200244.atom` | 2026-11-27T20:18:59.455 | 500 | 500 | 27-nov 13:58:53 → 19:18:11 |
| 3 | `..._20261127_201859.atom` | 2026-11-27T20:18:59.455 | 498 | 498 | 27-nov 12:54:44 → 13:58:49 |
| 4 | `..._20261127_201859_1.atom` | 2026-11-27T20:18:59.455 | 499 | 499 | 27-nov 11:32:48 → 12:54:37 |

**Codificación de la marca de tiempo en el nombre**: el nombre de la página que enlaza con `rel="next"` lleva `_AAAAMMDD_HHMMSS` (hora local España) y coincide con el `<updated>` de la página que lo contiene: página 1 `<updated>` 2026-11-28T20:02:44 → `_20261128_200244`; página 2 `<updated>` 2026-11-27T20:18:59 → `_20261127_201859`. Cuando dos archivos caen en el mismo segundo se añade `_1` (página 4). Las páginas 2, 3 y 4 comparten el mismo `<updated>` (20:18:59.455), así que en archivos el `<updated>` es el instante de archivado, no de la última entrada. Esto es **observado en esta cadena**; no lo he comprobado en otros feeds ni en los ZIP.

Estimación de ritmo (con muestra limitada, no es media diaria fiable):
- Las 4 páginas abarcan 27-nov 11:32 → 28-nov 20:01 (≈32,5 h) con 1.578 entradas.
- La franja 27-nov 12:00–14:00 es muy densa: 454 entradas de la página 3 caen en la hora 13 y 367 de la página 4 en la hora 12. Esto sugiere carga masiva puntual.
- La página viva cubre ≈25 h con solo 81 entradas (≈3 por hora de media; hasta 11 por hora en una misma franja). El ritmo es **muy irregular**. No puedo dar una cifra diaria verificada; con ≈1.600 entradas en 32 h, la media de esta muestra es ≈48 entradas/hora. Cifra de muestra, no estimación.
- En 1044 (85 entradas, 27-nov 17:11 → 29-nov 02:00) y 1143 (114 entradas, 27-nov 15:06 → 29-nov 02:05) se observa un ritmo similar de pocas decenas de entradas al día.

---

## 5. Estructura XML real (paso 5)

Muestras usadas (ver sección 8): `01`…`14`. En la tabla, el código `[01]` indica en qué muestras aparece la ruta. Todas las rutas son relativas al `<entry>`. Prefijos tal cual vienen en el XML. Los espacios de nombres son:

- `atom` = `http://www.w3.org/2005/Atom` (sin prefijo en el XML).
- `cbc` = `urn:dgpe:names:draft:codice:schema:xsd:CommonBasicComponents-2`
- `cac` = `urn:dgpe:names:draft:codice:schema:xsd:CommonAggregateComponents-2`
- `cbc-place-ext` = `urn:dgpe:names:draft:codice-place-ext:schema:xsd:CommonBasicComponents-2`
- `cac-place-ext` = `urn:dgpe:names:draft:codice-place-ext:schema:xsd:CommonAggregateComponents-2`
- `at` = `http://purl.org/atompub/tombstones/1.0` (tombstones)
- `ns7` = `urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2` (declarado en la cabecera de 643; no se usa en las muestras).

### 5.1 Cabecera Atom (feed)
- `author/name` = «Plataforma de Contratación del Sector Público»; `author/uri` = `https://contrataciondelestado.es`; `author/email` = `contrataciondelestado@hacienda.gob.es` [01–14].
- `id`, `link rel="self"`, `link rel="first"`, `link rel="next"`, `title`, `updated` [01–14].
- Tombstones: `at:deleted-entry` (atributos `ref`, `when`) con hijo `at:comment` (`type`) [10: 3 en 643; en 1044 hay 67 en el feed completo]. Valores observados: `ANULADA` (643) y `CERRADA` (1044). `ref` = URL de la entrada (`.../sindicacion/licitacionesPerfilContratante/<id>` en 643; `.../sindicacion/PlataformasAgregadasSinMenores/<id>` en 1044).

### 5.2 Entrada (entry)
- `id` = `https://contrataciondelestado.es/sindicacion/licitacionesPerfilContratante/<n>` en 643 [01–09]; en 1044 `.../PlataformasAgregadasSinMenores/<n>` [11–13]; en 1143 `.../datosAbiertosMenores/<n>` [14]. El número es el identificador de entrada, no el expediente.
- `link href` = deeplink `https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=<token>` [01–09, 14]. En 1044 el enlace es a la plataforma autonómica (sección 5.5).
- `summary` (texto): `Id licitación: <ContractFolderID>; Órgano de Contratación: <nombre>; Importe: <EUR>; Estado: <texto>` [01–14]. Ver sección 7.4 (importe y estado).
- `title`, `updated` [01–14].

### 5.3 `cac-place-ext:ContractFolderStatus` (raíz CODICE del expediente)

Cabecera del expediente:
- `cbc:ContractFolderID` = expediente, por ejemplo `LOT21/27`, `CONT/0053/2026`, `2026_043` [01–14].
- `cbc-place-ext:ContractFolderStatusCode` (listURI `SyndicationContractFolderStatusCode-2.04`): valores observados en las muestras `PUB`, `ADJ`, `RES`, `ANUL`, `PRE`. `EV` (= «PENDIENTE DE ADJUDICACION», **[S1]** verificado en la lista .gc) aparece en el feed (643 y 1044: 7.680 y 3.572 expedientes únicos en el ZIP de noviembre) pero no en las muestras.
- `cbc:UUID` (schemeName `TED`) [01, 07, 08, 09]. No aparece en todas las entradas.

Órgano (`cac-place-ext:LocatedContractingParty`):
- `cbc:ContractingPartyTypeCode` (listURI `ContractingAuthorityCode-2.10`) [01–09, 14]. En 1044 no aparece (no observado) [11–13].
- `cbc:ActivityCode` (listURI `ContractingAuthorityActivityCode-2.10`), puede repetirse (p. ej. `['1','9']` en 01) [01–09, 14].
- `cbc:BuyerProfileURIID` = deeplink de perfil `...deeplink:perfilContratante&idBp=...` [01–09, 11, 14].
- `cac:Party/cbc:WebsiteURI` (página web del órgano) [02, 03, 05, 07, 08, 09, 14].
- `cac:Party/cac:PartyIdentification/cbc:ID` con `schemeName`: `DIR3` (p. ej. `EA0020951`, `L01300294`), `NIF` (p. ej. `Q2818002D`), `ID_PLATAFORMA` (número de 14 dígitos, p. ej. `61707810214541`) [01–09, 14]. En 1044 no aparece [11–13].
- `cac:Party/cac:PartyName/cbc:Name` [01–09, 11–14].
- `cac:Party/cac:PostalAddress`: `cbc:CityName`, `cbc:PostalZone` (CP), `cac:AddressLine/cbc:Line`, `cac:Country/cbc:IdentificationCode` (ES), `cac:Country/cbc:Name` [01–09, 14]. **Provincia o NUTS del órgano: no observado** (no aparece en `PostalAddress`).
- `cac:Party/cac:Contact`: `cbc:Name`, `cbc:Telephone`, `cbc:Telefax`, `cbc:ElectronicMail` [01–09, 14].
- `cac:Party/cac:AgentParty/cac:PartyName/cbc:Name` (agente que publica por cuenta del órgano): en 1044 aparece «Generalitat de Catalunya», «Gobierno Vasco», «Gobierno de Navarra» [11–13]. No aparece en 643 ni en 1143 [no observado].
- `cac-place-ext:ParentLocatedParty` (cadena de jerarquía): `cac:PartyName/cbc:Name` en niveles sucesivos (p. ej. «Ministerio de Ciencia…» → «ADMINISTRACIÓN GENERAL DEL ESTADO» → «Sector Público») [01–09, 11–14].

Objeto del contrato (`cac:ProcurementProject`):
- `cbc:Name` [01–14].
- `cbc:TypeCode` (listURI `ContractCode-2.08`: 1 Suministros, 2 Servicios, 3 Obras, 50 Patrimonial, 8 Privado) [01–09, 11–14].
- `cbc:SubTypeCode` (listURI según `TypeCode`: `GoodsContractCode-1.04` para suministros, `ServiceContractCode-1.04` para servicios, `PatrimonialContractCode-2.02` para patrimoniales) [01, 03–09, 14].
- `cbc:MixContractIndicator` (`true`/`false`) [01–08, 11–12].
- `cac:BudgetAmount`: `cbc:EstimatedOverallContractAmount` (currencyID `EUR`), `cbc:TotalAmount` (con IVA), `cbc:TaxExclusiveAmount` (sin IVA). Ver sección 7.4 para la lectura verificada.
- `cac:RequiredCommodityClassification/cbc:ItemClassificationCode` (CPV, listURI `CPV2008-2.04`) [01–09, 11–14].
- `cac:RealizedLocation/cbc:CountrySubentityCode` (NUTS 2021, listURI `NUTS-2021`, p. ej. `ES300`, `ES523`) y `cbc:CountrySubentity` (texto, p. ej. «Madrid») [01–09, 11–14]. Caso especial: en 14 el código es `ES` (solo país) y no un NUTS de región.
- `cac:RealizedLocation/cac:Address/cac:Country/cbc:IdentificationCode`, `cbc:Name` [01–09, 14]. En 04: `cac:Address/cbc:CityName` [04].
- `cac:PlannedPeriod/cbc:DurationMeasure` con atributo `unitCode` (`ANN`, `MON`, `DAY`) [01, 03–08, 12, 14]. `cbc:StartDate` [02, 11, 14]; `cbc:EndDate` [02, 11]. Verificado: `unitCode="MON"` con valor 10 en 04; `DAY` 90 y 7; `ANN` 1 y 2.
- `cac:ContractExtension/cac:OptionValidityPeriod/cbc:Description` (prórrogas, texto) [01, 04, 07]; `cac:ContractExtension/cbc:OptionsDescription` [04].

Lotes (`cac:ProcurementProjectLot`):
- `cbc:ID` (1, 2, 3…) [01, 04, 06, 07, 08, 11].
- `cac:ProcurementProject/cbc:Name` [01, 04, 06, 07, 08, 11].
- `cac:ProcurementProject/cac:BudgetAmount/cbc:TaxExclusiveAmount` y `cbc:TotalAmount` (EUR) [01, 04, 06, 07, 08]. **En 1044 los lotes NO tienen presupuesto**: **[S1]** verificado sobre el ZIP completo de noviembre: 18.313 lotes de 1044 (7 plataformas), 0 con `TaxExclusiveAmount`, 0 con CPV. En 643, 27.140 lotes, todos con `TaxExclusiveAmount`.
- `cac:ProcurementProject/cac:RequiredCommodityClassification/cbc:ItemClassificationCode` (CPV propio del lote) [01, 04, 06, 07, 08]; **en 1044 nunca aparece** (**[S1]** 0 de 18.313 lotes).
- `cac:ProcurementProject/cac:RealizedLocation/cbc:CountrySubentityCode` (NUTS propio) [01, 04, 06, 07, 08].
- `cac:TenderingTerms/cac:AwardingTerms/cac:AwardingCriteria` a nivel de lote [07]: 9 criterios en 07 (ver los criterios más abajo).

Procedimiento (`cac:TenderingProcess`):
- `cbc:ProcedureCode` (listURI `SyndicationTenderingProcessCode-2.07`: 1 Abierto, 9 Abierto simplificado, 6 Contrato menor, 999 Otros) [01–09, 11–14].
- `cbc:UrgencyCode` (listURI `DiligenceTypeCode-1.04`; en la muestra solo `1` = Ordinaria) [01–09, 11–12].
- `cbc:SubmissionMethodCode` (listURI `TenderDeliveryCode-1.04`: 1 Electrónica, 2 Manual) [01–09, 11–12].
- `cbc:PartPresentationCode` (listURI `TenderPresentationCode-1.04`: 3 «A uno o varios lotes») [01, 04, 06, 07, 08].
- `cbc:ContractingSystemCode` (listURI `ContractingSystemTypeCode-2.08`: 0 No aplica, 1 Establecimiento de acuerdo marco, 3 Contrato basado en acuerdo marco) [01–09, 11–12].
- `cbc:MaximumLotPresentationQuantity`, `cbc:MaximumTendererAwardedLotsQuantity` [01, 04, 06, 07, 08].
- `cbc:OverThresholdIndicator` (`true`/`false`; el significado exacto (umbral armonizado) **no verificado** con documentación) [01–12].
- `cac:TenderSubmissionDeadlinePeriod`: `cbc:EndDate` (`YYYY-MM-DD`), `cbc:EndTime` (`HH:MM:SS`) [01–04, 06–08, 11, 12]; `cbc:Description` [02].
- `cac:DocumentAvailabilityPeriod`: `cbc:EndDate`, `cbc:EndTime` [02, 03, 04].
- `cac:AuctionTerms/cbc:AuctionConstraintIndicator` [01–04, 06, 07, 08, 11, 12].

Condiciones de licitación (`cac:TenderingTerms`):
- `cac:Language/cbc:ID` (`es`) [01–09].
- `cbc:FundingProgramCode` (listURI `FundingProgramCode-2.08`; en la muestra solo `NO-EU` = «No hay financiación con fondos de la UE») [01–09, 11, 12, 14]. Financiación UE distinta de `NO-EU`: **no observado**.
- `cbc:ProcurementNationalLegislationCode` (listURI `ProcurementNationalLegislationCode-2.08`; en muestra `3` = «Ley 9/2017») [01–09, 11, 12].
- `cac:ProcurementLegislationDocumentReference/cbc:ID` (p. ej. `2014/24/EU`, o `N/A`) [01–09].
- `cbc:RequiredCurriculaIndicator`, `cbc:VariantConstraintIndicator` [01–09].
- `cbc:ReceivedAppealQuantity` (nº de recursos recibidos) [05, 07, 08].
- `cac:AllowedSubcontractTerms/cbc:Description` (subcontratación) [04, 08].
- `cac:TenderRecipientParty/cbc:EndpointID` = `https://contrataciondelestado.es` [01–09].
- Garantías (`cac:RequiredFinancialGuarantee`): `cbc:GuaranteeTypeCode` (listURI `GuaranteeTypeCode-1.04`: 2 Definitiva, 3 Especial), `cbc:AmountRate` (porcentaje, p. ej. `5`), `cbc:LiabilityAmount` (EUR; en 08 = 2500, con `GuaranteeTypeCode` 2 y sin `AmountRate`) [01, 04, 06–08].
- Ejecución (`cac:ContractExecutionRequirement`): `cbc:Name`, `cbc:ExecutionRequirementCode` (listURI `ExecutionRequirementCode-2.08`, p. ej. 5 «Combatir el paro»), `cbc:Description` [01, 02, 07, 08].
- Solvencia (`cac:TendererQualificationRequest`):
  - `cac:FinancialEvaluationCriteria`: `cbc:EvaluationCriteriaTypeCode` (listURI `FinancialCapabilityTypeCode-2.0`: 3 Seguro de indemnización, 5 Cifra anual de negocio, ZZZ Otros), `cbc:Description` [01–04, 06–08].
  - `cac:TechnicalEvaluationCriteria`: `cbc:EvaluationCriteriaTypeCode` (listURI `TechnicalCapabilityTypeCode-2.0`: OSR-COMPTASK Trabajos realizados, OXR-MEDIOS Maquinaria…, ZZZ Otros), `cbc:Description` [01–04, 06–08].
  - `cac:SpecificTendererRequirement`: `cbc:RequirementTypeCode` (listURI `DeclarationTypeCode-2.08`: 1 Capacidad de obrar, 2 No prohibición para contratar, 3 No incompatibilidades, 4 Seguridad Social, 5 Tributarias, 9 empresas extranjeras), `cbc:Description` [01–04, 06–08]. **Hay un `RequirementTypeCode` para declaraciones responsables; su listURI es `DeclarationTypeCode-2.08`, verificado en las 23 apariciones.**
  - `cac:RequiredBusinessClassificationScheme` (clasificación empresarial, p. ej. `O6-1`) [01 únicamente].

Criterios de adjudicación (`cac:TenderingTerms/cac:AwardingTerms/cac:AwardingCriteria`):
- `cbc:AwardingCriteriaTypeCode` (listURI `AwardingCriteriaCode-2.0`: `OBJ` Cuantificables automáticamente, `SUBJ` Juicio de valor) [01–04, 06, 08].
- `cbc:AwardingCriteriaSubTypeCode` (listURI `AwardingCriteriaAutomaticallyEvaluatedSubTypeCode-2.09` si OBJ: 1 Precio, 2 Otros; `AwardingCriteriaNotAutomaticallyEvaluatedSubTypeCode-2.09` si SUBJ: 99 Otros, 01 Medioambiental, 02 Social, 03 Innovación) [01–04, 06, 08].
- `cbc:Description`, `cbc:WeightNumeric` (ponderación), `cbc:Note` (solo en 08: «De conformidad con la cláusula 11.2.1 del PCAP») [01–04, 06, 08].
- Observado en 08 (acuerdo marco): los cuatro criterios tienen `WeightNumeric=100`. La ponderación real no se deduce del XML (la explica la cláusula 11.2 del pliego). Esto no lo he verificado con el pliego.
- Observado en 03 (ADJ): `SUBJ` 25 + `OBJ` 20 + `OBJ` 55 = 100. En 01: 70 + 10 + 20 = 100. En 02: 72 + 28 = 100.
- Criterios a nivel de lote: 07 (9 criterios en `cac:ProcurementProjectLot/cac:TenderingTerms/cac:AwardingTerms`) [07].

Documentos (todas las referencias comparten la forma `Attachment/ExternalReference`):
- `cac:LegalDocumentReference` (pliego PCAP): `cbc:ID` (nombre del fichero), `cac:Attachment/cac:ExternalReference/cbc:URI`, `cbc:DocumentHash` [02, 03, 04, 06, 07, 08, 11, 12] (en 11 y 12 no hay `DocumentHash`). **En 01 no aparece (no observado)**: el PCAP no está como `LegalDocumentReference` y solo consta el PPT.
- `cac:TechnicalDocumentReference` (pliego PPT): `cbc:ID`, `URI`, `DocumentHash` [01–04, 06–08, 11].
- `cac:AdditionalDocumentReference` (anexos): `cbc:ID`, `URI`, `DocumentHash` [solo 07].
- `cac-place-ext:GeneralDocument/cac-place-ext:GeneralDocumentDocumentReference` (documentos del expediente: memoria justificativa, acuerdos, actas): `cbc:ID` (`2026-<uuid>`), `cbc:DocumentTypeCode` (listURI `GeneralContractDocuments-2.08`: 8 Acuerdo de iniciación, 9 Memoria justificativa, 11 Documento de aprobación, 12 Acta, ZZZ Otros), `cac:Attachment/cac:ExternalReference/cbc:FileName`, `cbc:URI` [01–03, 06–08].
- `cbc:DocumentHash` = **SHA-1 en base64** (verificado, sección 7.3).

Anuncios válidos (`cac-place-ext:ValidNoticeInfo`):
- `cbc-place-ext:NoticeTypeCode` (listURI `TenderingNoticeTypeCode-2.11`): `DOC_CN` Anuncio de licitación, `DOC_CAN_ADJ` Anuncio de adjudicación, `DOC_CD` Anuncio de pliegos, `DOC_FORM` Anuncio de formalización, `DOC_PIN` Anuncio previo, `ANUL_CN` Anulación de licitación [01–09, 11–14].
- `cac-place-ext:AdditionalPublicationStatus/cbc-place-ext:PublicationMediaName`: `Perfil del contratante` o `DOUE` [01–08, 11–14].
- `cac-place-ext:AdditionalPublicationStatus/cac-place-ext:AdditionalPublicationDocumentReference/cbc:IssueDate` (`YYYY-MM-DD`) [01–09, 11–14]. Es la **fecha de publicación de ese anuncio**.
- `cac-place-ext:AdditionalPublicationStatus/cac-place-ext:AdditionalPublicationDocumentReference/cbc:DocumentTypeCode` (listURI `TenderingDocumentTypeCode-2.11`: `ACTA_ADJ`, `ACTA_FORM`) [03, 07, 08]. Solo en anuncios de adjudicación y formalización.
- `cac-place-ext:AdditionalPublicationStatus/cac-place-ext:AdditionalPublicationRequest` (solo en DOUE): `cbc-place-ext:SendDate` (`YYYY-MM-DD+02:00`), `cbc-place-ext:SendTime` (`HH:MM:SS`), `cbc:AgencyID` [07, 08].
- `cbc:DocumentHash` en `AdditionalPublicationDocumentReference`: no observado.
- Número de `ValidNoticeInfo` por entrada en el feed 643/1044/1143: de 0 a 23 (una entrada con 23). Número de VNI por muestra: 0 (06), 1 (01, 09, 11, 14), 2 (02, 05, 13), 3 (03, 04), 5 (07, 08), 11 (12). El número por muestra es el observado en ese XML, no una estadística del feed completo.

Adjudicación (`cac:TenderResult`), presente en 03, 04, 05, 07, 08, 12, 14:
- `cbc:ResultCode` (listURI `TenderResultCode-2.09`: 3 Desierto, 8 Adjudicado, 9 Formalizado) [03, 04, 05, 07, 08, 12, 14].
- `cbc:Description` (texto) [03, 04, 05, 07, 08].
- `cbc:AwardDate` (`YYYY-MM-DD`) [03, 04, 05, 07, 08, 14].
- `cbc:ReceivedTenderQuantity`, `cbc:SMEAwardedIndicator`, `cbc:SMEsReceivedTenderQuantity` [03–05, 07, 08].
- `cbc:AbnormallyLowTendersIndicator`, `cbc:AwardedOwnerNationalityCode` [07, 08].
- `cbc:HigherTenderAmount`, `cbc:LowerTenderAmount` (EUR; en 03 = 24940 y 22340; en 08 = 458192 y 0) [03, 08].
- `cac:WinningParty/cac:PartyIdentification/cbc:ID` (NIF/CIF del adjudicatario, p. ej. `B86480902`) y `cac:WinningParty/cac:PartyName/cbc:Name` [03, 04, 05, 07, 08, 12, 14]. `cac:WinningParty/cac:PhysicalLocation/cac:Address` (ciudad, CP, país), `cbc:CountrySubentityCode` [03, 05].
- `cac:AwardedTenderedProject/cac:LegalMonetaryTotal/cbc:TaxExclusiveAmount` (importe adjudicado sin IVA) y `cbc:PayableAmount` (con IVA; en 03: 27031.4 con IVA y 22340 sin IVA) [03, 04, 05, 07, 08, 12, 14].
- `cac:AwardedTenderedProject/cbc:ProcurementProjectLotID` (lote adjudicado) [04, 07, 08]. En 04 hay un `TenderResult` con `lotID=1` aunque haya 5 lotes (observado; los demás lotes no tienen resultado en la muestra).
- `cac:Contract/cbc:ID` y `cbc:IssueDate` [05, 07, 08, 12]. Ejemplo: `2198353T_2` (08).

Fechas y horas: `cbc:EndDate`, `cbc:EndTime`, `cbc:IssueDate`, `cbc:AwardDate`, `cbc:StartDate`, `cbc:SendDate` (formato XML Schema, sin hora salvo `EndTime`/`SendTime`).

### 5.4 Tombstones (`at:deleted-entry`)
- En el nivel del feed (no dentro de `<entry>`). Atributos `ref` (URL de la entrada borrada) y `when` (fecha-hora con offset, p. ej. `2026-11-27T13:53:38.665+01:00`). Hijo `<at:comment type="ANULADA"/>` (643) o `type="CERRADA"` (1044) [10 (3 casos), 1044 (67 casos, ver 2)].
- Observado en 643: la entrada `20897229` aparece como `ANUL` en la página 3 (muestra 06) y su tombstone `ANULADA` aparece en la misma página a las 13:53:38, después de la última versión de la entrada (13:38:14).

### 5.5 Diferencias observadas entre feeds
- **643 (perfiles)**: CODICE completo; órgano con DIR3, NIF, `ID_PLATAFORMA`; lotes; documentos PCAP/PPT. Muestras 01–09.
- **1044 (agregación)**: el órgano no tiene DIR3, NIF, `ID_PLATAFORMA` ni dirección postal en el XML; aparece `AgentParty` con la administración que publica. **[S1]** Los lotes no tienen presupuesto ni CPV (0 de 18.313 lotes). El proyecto tampoco trae `TotalAmount` (con IVA): 0 de 14.873 expedientes; `TaxExclusiveAmount` falta en 20 y `EstimatedOverallContractAmount` en 55. Los documentos apuntan a la plataforma autonómica y no tienen `DocumentHash`. El `summary` puede dar el estado en texto libre (`EN PLAZO`, `Resuelta`, `Anulada`) en vez del código. Muestras 11–13.
  - Enlaces de las 85 entradas de la página 1 (84 clasificadas; la restante no se revisó): `contractaciopublica.cat` 32, `www.contratacion.euskadi.eus` 28, `contratos-publicos.comunidad.madrid` 13, `juntadeandalucia.es` 8, `hacienda.navarra.es` 3.
- **1143 (contratos menores)**: CODICE con DIR3, NIF, `ID_PLATAFORMA` y dirección completos. Sin `ValidNoticeInfo` de tipo `DOC_CN` en la muestra (14 solo tiene `DOC_CAN_ADJ`). `ProcedureCode` 6 (Contrato menor). Sin lotes. Muestra 14.

---

## 6. Listas de códigos (paso 6)

Descargadas las 29 listas referenciadas por `listURI` en las muestras. Todas responden 200 y son genericode válido (`<gc:CodeList>`). Atención: el servidor las sirve como `text/html; charset=UTF-8` (no `application/xml`); hay que parsear igual.

| Lista (fichero) | Filas | Uso en muestras | Notas |
|---|---|---|---|
| SyndicationContractFolderStatusCode-2.04.gc | 6 | Estado del expediente | Servida sin Content-Type |
| SyndicationTenderingProcessCode-2.07.gc | 15 | Procedimiento | Servida sin Content-Type |
| TenderingNoticeTypeCode-2.11.gc | 30 | Tipo de anuncio | Incluye `DOC_*`, `ANUL_*`, `RENUNCIA`, `DESISTIMIENTO`, `DOC_MOD`, `DOC_CON`, `DOC_CCN` |
| ContractCode-2.08.gc | 11 | Tipo de contrato | |
| GoodsContractCode-1.04.gc / ServiceContractCode-1.04.gc / PatrimonialContractCode-2.02.gc | 2 / 27 / 14 | Subtipo | |
| ContractingAuthorityCode-2.10.gc | 12 | Tipo de poder adjudicador | |
| ContractingAuthorityActivityCode-2.10.gc | 20 | Actividad | |
| GeneralContractDocuments-2.08.gc | 18 | Tipo de documento general | |
| TenderingDocumentTypeCode-2.11.gc | 105 | Tipo de documento de anuncio | Solo `ACTA_ADJ`, `ACTA_FORM` en muestras |
| AwardingCriteriaCode-2.0.gc | 2 | Tipo de criterio (OBJ/SUBJ) | |
| AwardingCriteriaAutomaticallyEvaluatedSubTypeCode-2.09.gc | 5 | Subtipo OBJ | |
| AwardingCriteriaNotAutomaticallyEvaluatedSubTypeCode-2.09.gc | 4 | Subtipo SUBJ | |
| TenderResultCode-2.09.gc | 11 | Resultado | |
| DeclarationTypeCode-2.08.gc | 15 | Declaración responsable (`RequirementTypeCode`) | |
| FinancialCapabilityTypeCode-2.0.gc / TechnicalCapabilityTypeCode-2.0.gc | 6 / 12 | Solvencia | |
| ExecutionRequirementCode-2.08.gc | 8 | Requisito de ejecución | |
| GuaranteeTypeCode-1.04.gc | 3 | Garantía | |
| DiligenceTypeCode-1.04.gc / TenderDeliveryCode-1.04.gc / TenderPresentationCode-1.04.gc | 3 / 3 / 3 | Urgencia / presentación / entrega | |
| ContractingSystemTypeCode-2.08.gc | 5 | Sistema de contratación (acuerdo marco) | Descargado por https tras fallo de http |
| FundingProgramCode-2.08.gc | 14 | Financiación UE | |
| ProcurementNationalLegislationCode-2.08.gc | 4 | Legislación aplicable | |
| CountryIdentificationCode-2.08.gc | 243 | País | |
| NUTS-2021.gc | 630 | Ubicación | |
| CPV2008-2.04.gc | 9454 | Clasificación del objeto | |

Tablas código→etiqueta. Solo se incluyen las que aparecen en las muestras; la tabla completa de cada lista pequeña está en `data/raw/samples/codelists/TABLAS-CODIGOS.md`.

**Estado** (`SyndicationContractFolderStatusCode-2.04`): `PRE` Anuncio Previo · `PUB` EN PLAZO · `EV` (no aparece en la lista de muestras; ver nota) · `ADJ` Adjudicada · `RES` Resuelta · `ANUL` Anulada.
- **[S1] CORRECCIÓN**: `EV` **sí está** en la lista descargada `SyndicationContractFolderStatusCode-2.04.gc` (el fichero está codificado en ISO-8859-1): `EV` = «PENDIENTE DE ADJUDICACION». La lista tiene 6 filas: `PRE`, `PUB`, `EV`, `ADJ`, `RES`, `ANUL`. R1 afirmó que faltaba; era un error de lectura (comprobado leyendo el .gc con un parser XML).

**Procedimiento** (`SyndicationTenderingProcessCode-2.07`, lista completa **[S1]**): `1` Abierto · `2` Restringido · `3` Negociado sin publicidad · `4` Negociado con publicidad · `5` Diálogo competitivo · `6` Contrato menor · `7` Derivado de acuerdo marco · `8` Concurso de proyectos · `9` Abierto simplificado · `10` Asociación para la innovación · `11` Derivado de asociación para la innovación · `12` Basado en un sistema dinámico de adquisición · `13` Licitación con negociación · `100` Normas internas · `999` Otros. **`14` aparece en el feed (148 expedientes únicos en 643, noviembre) y NO está en la lista 2.07**; verificado con la página HTML de un expediente con código 14 (`ASA-001-2026`): «Procedimiento de contratación: Abierto simplificado abreviado». Cualquier código fuera de la lista debe conservarse tal cual.

**Tipo de anuncio** (`TenderingNoticeTypeCode-2.11`): `DOC_PIN` Anuncio Previo · `DOC_CN` Anuncio de Licitación · `DOC_CD` Anuncio de Pliegos · `DOC_CAN_ADJ` Anuncio de Adjudicación · `DOC_FORM` Anuncio de Formalización · `ANUL_CN` Anulación de Anuncio de Licitación. La lista completa tiene 30 códigos, incluyendo `DOC_CAN_PROV`, `DOC_CAN_DEF`, `ANUL_*`, `DOC_CON` (consulta preliminar), `DOC_MOD`, `DOC_CCN`. **No hay código de rectificación en esta lista**: no observado.

**Tipo de contrato** (`ContractCode-2.08`): `1` Suministros · `2` Servicios · `3` Obras · `8` Privado · `50` Patrimonial (lista completa: 11 códigos incluyendo `21`, `22`, `31`, `32`, `40`, `7`).

**Subtipo servicios** (`ServiceContractCode-1.04`): `1` Mantenimiento y reparación · `6` Servicios financieros · `12` Arquitectura e ingeniería · `14` Limpieza de edificios · `27` Otros servicios.

**Subtipo suministros** (`GoodsContractCode-1.04`): `2` Adquisición.

**Poder adjudicador** (`ContractingAuthorityCode-2.10`): `2` Autoridad regional · `3` Autoridad local · `6` Organismo de Derecho público bajo control de autoridad estatal · `7` Organismo de Derecho público bajo control de autoridad regional.

**Actividad** (`ContractingAuthorityActivityCode-2.10`): `1` Servicios públicos generales · `7` Salud · `9` Educación.

**Documentos generales** (`GeneralContractDocuments-2.08`): `8` Acuerdo de iniciación · `9` Memoria justificativa · `10` Informe de insuficiencia de medios · `11` Documento de aprobación del expediente · `12` Acta del órgano de asistencia · `13` Informe de valoración de juicio de valor · `14` Informe sobre ofertas incursas en presunción de anormalidad · `ZZZ` Otros documentos.

**Tipo de criterio** (`AwardingCriteriaCode-2.0`): `OBJ` Cuantificables automáticamente · `SUBJ` Juicio de valor.
**Subtipo OBJ** (`AwardingCriteriaAutomaticallyEvaluatedSubTypeCode-2.09`): `1` Precio · `2` Otros · `3` Medioambiental · `4` Social · `5` Innovación.
**Subtipo SUBJ** (`AwardingCriteriaNotAutomaticallyEvaluatedSubTypeCode-2.09`): `01` Medioambiental · `02` Social · `03` Innovación · `99` Otros.

**Resultado** (`TenderResultCode-2.09`): `3` Desierto · `8` Adjudicado · `9` Formalizado.

**Declaraciones** (`DeclarationTypeCode-2.08`): `1` Capacidad de obrar · `2` No prohibición para contratar · `3` No incompatibilidades · `4` Cumplimiento con la Seguridad Social · `5` Cumplimiento tributario · `9` Empresas extranjeras, sometimiento a la legislación española.

**Solvencia económica** (`FinancialCapabilityTypeCode-2.0`): `3` Seguro de indemnización · `5` Cifra anual de negocio · `ZZZ` Otros.
**Solvencia técnica** (`TechnicalCapabilityTypeCode-2.0`): `OSR-COMPTASK` Trabajos realizados · `OXR-MEDIOS` Maquinaria, material y equipo técnico · `ZZZ` Otros.

**Garantías** (`GuaranteeTypeCode-1.04`): `2` Definitiva · `3` Especial.
**Entrega** (`TenderDeliveryCode-1.04`): `1` Electrónica · `2` Manual.
**Presentación** (`TenderPresentationCode-1.04`): `3` A uno o varios lotes.
**Urgencia** (`DiligenceTypeCode-1.04`): `1` Ordinaria.
**Financiación UE** (`FundingProgramCode-2.08`): `NO-EU` No hay financiación con fondos de la UE.
**Sistema** (`ContractingSystemTypeCode-2.08`): `0` No aplica · `1` Establecimiento del Acuerdo Marco · `3` Contrato basado en un Acuerdo Marco.
**Legislación** (`ProcurementNationalLegislationCode-2.08`): `3` Ley 9/2017.
**Ejecución** (`ExecutionRequirementCode-2.08`): `1` Ambiental · `2` Social · `4` Igualdad · `5` Combatir el paro · `6` Formación · `7` Convenciones OIT · `8` Protección de datos.
**Documentos de anuncio** (`TenderingDocumentTypeCode-2.11`): `ACTA_ADJ` Documento de Acta de Resolución · `ACTA_FORM` Documento de Acta de Formalización.

---

## 7. Otros puntos (paso 7)

### 7.1 Formato del deeplink del expediente
- Forma: `https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=<token>`, con el token en Base64 URL-escaped (termina en `%3D%3D`). Ejemplo verificado: `...idEvl=BGZhYKQyO7pVq4S9zvaQpQ%3D%3D`.
- El token **no es el número de entrada** (`<id>`) ni el `ContractFolderID`. No he encontrado forma de derivarlo; **se usa el enlace tal cual viene en el feed**.
- Probado con GET (-L): responde 200 HTML tras redirección a `https://contrataciondelestado.es/wps/portal/plataforma/buscadores/detalle/!ut/p/...`. El HTML contiene el expediente (comprobado: aparece «LOT21»). **No verificado**: que el token sea estable en el tiempo.
- Para 1044 el enlace es el de la plataforma autonómica (sección 5.5): `contractaciopublica.cat/ca/detall-publicacio/<uuid>/<n>`, `www.contratacion.euskadi.eus/...`, `hacienda.navarra.es/sicpportal/mtoAnunciosModalidad.aspx?cod=...`.

### 7.2 Documentos (pliegos): descarga directa con curl
Pruebas reales (GET, sin `Range`, descarga limitada):

| # | Origen (muestra) | URI | HTTP | Content-Type | Empieza por `%PDF` | Tamaño |
|---|---|---|---|---|---|---|
| 1 | 643 PCAP (02) | `https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?cifrado=...&DocumentIdParam=...` | 200 | application/pdf | sí (`%PDF-1.4`) | 283,927 |
| 2 | 643 PPT (03) | idem (`GetDocumentByIdServlet`) | 200 | application/pdf | sí (`%PDF-1.7`) | 524,404 |
| 3 | 643 PPT (01) | idem | **500 Internal Server Error** (2 intentos) | text/html (cuerpo `Error`, 42 B) | no | — |
| 4 | 1044 PCAP Cataluña (11) | `https://contractaciopublica.cat/portal-api/descarrega-document/302854566/<hash>` | 200 | application/pdf | sí | 484,170 (cuerpo completo) |
| 5 | 1044 PCAP Euskadi (12) | `https://www.contratacion.euskadi.eus/ac70cPublicidadWar/downloadDokusiREST/descargaFicheroPublicadoPorIdFichero?idFichero=14034568&R01HNoPortal=true` | 200 | **no envía Content-Type** | sí (`%PDF-`) | 2,511,463 |

- Conclusión verificada: los documentos de **643 y 1044 se descargan con curl** (sin cookies ni navegador) en 4 de 5 casos. El caso 3 da 500 de forma reproducible y **no sé si es un fallo temporal del servidor o del documento** (la licitación es de 28-nov-2026; el enlace es de la misma sesión).
- Los enlaces de 643 tienen `cifrado=` fijo y `DocumentIdParam=` por documento. Se conservan como vienen en el feed.
- El `DocumentHash` del XML coincide con el SHA-1 del fichero descargado (sección 7.3). Los de 1044 no lo traen.

### 7.3 `DocumentHash`: algoritmo verificado
- Comprobado: `base64(SHA-1(fichero))` coincide con el `DocumentHash` del XML en los dos casos probados:
  - PCAP `PCAP_Seguro_Vehiculos_Mpales_2027-2028_...pdf` (muestra 02): hash `dVK+wHwaHEih5YWBylmDeQhvgak=`, 283,927 B. SHA-1 coincide: sí. SHA-256 no coincide.
  - PPT `PPT 91 f.pdf` (muestra 03): hash `wrhPsfJMwDSNRQAbzVjNcDKJMtY=`, 524,404 B. SHA-1 coincide: sí.
- Por tanto el hash sirve para verificar integridad de los pliegos descargados. Ojo: el `DocumentHash` de 1044 no existe, y el de 643 no siempre está.

### 7.4 `summary`, `Importe` y tipos de importe (verificado en 13 muestras)
- El `Importe` del `summary` coincide con `cbc:TaxExclusiveAmount` (sin IVA) en las muestras 01, 02, 03, 04, 05, 07, 08, 09, 11, 12, 13, 14 (y 06). Ejemplo: 01: `Importe: 242946 EUR` y `TaxExclusiveAmount` = 242946.
- Relación IVA: `TotalAmount` / `TaxExclusiveAmount` = 1,21 en 01 (293964.66 / 242946), 03 (30177.4 / 24940), 05 (72816.48 / 60178.91) y 09 (300000 / 247933.88). Lectura verificada por aritmética.
- Excepciones observadas: en seguros (02), `TotalAmount` = `TaxExclusiveAmount` = 53028 (sin IVA aplicado). En acuerdo marco (08), `TotalAmount` = `TaxExclusiveAmount` = 0 y `EstimatedOverallContractAmount` = 2.000.000 (valor estimado del acuerdo).
- `EstimatedOverallContractAmount`: suele ser mayor que el presupuesto sin IVA (01: 583.070,40 frente a 242.946; 02: 58.330,80 frente a 53.028; 05: igual). **[S1] Verificado con la página HTML del expediente (con `Accept-Language: es-ES`)**: `TaxExclusiveAmount` = «Presupuesto base de licitación sin impuestos» y `EstimatedOverallContractAmount` = «Valor estimado del contrato» (caso `ASA-001-2026`: HTML 33.700,00 y 33.700,00; XML `tax`=33700, `est`=33700, `total`=35048). Qué conceptos incluye el valor estimado (prórrogas, modificaciones) no se verificó con pliego ni normativa.
- Presupuesto de lotes: `TaxExclusiveAmount` y `TotalAmount` por lote; la suma por lote no coincide siempre con el total del expediente (01: 168156 + 3672 + 71118 = 242946, cuadra). Cuadra en 01; no lo he comprobado en todas.
- Adjudicación: `PayableAmount` (con IVA) y `TaxExclusiveAmount` (sin IVA). En 03: 27031.4 con IVA y 22340 sin IVA (ratio 1,21).
- La regla de CLAUDE.md (filtro por presupuesto base sin IVA) se apoya en `TaxExclusiveAmount`: verificado como campo sin IVA por las proporciones de arriba.

### 7.5 Diferencia entre `<updated>` y `IssueDate`
- `<updated>` de la **entrada** = instante de la última modificación del expediente en la plataforma (sin relación fija con el anuncio). Ejemplos: 03 (ADJ): `updated` 2026-11-28T18:16:21, `IssueDate` del anuncio de licitación (`DOC_CN`) 2026-10-07. 07: `updated` 2026-11-28T15:49:34; `DOC_CN` (DOUE) 2026-06-09 y `DOC_CN` (perfil) 2026-06-07.
- `IssueDate` = fecha de publicación de **ese anuncio** en un medio concreto (`PublicationMediaName`: «Perfil del contratante» o «DOUE»). Un expediente tiene varios `ValidNoticeInfo` con su propia fecha.
- Para la regla de CLAUDE.md («fecha de publicación inicial del anuncio de licitación»), la fecha es el **mínimo** de los `IssueDate` de los `ValidNoticeInfo` con `NoticeTypeCode=DOC_CN` (preferentemente los del medio «Perfil del contratante»; ver 11.3, donde se verifica que un `DOC_CN` posterior es una rectificación). **[S1] Matiz sobre 1143**: la muestra 14 no tiene `DOC_CN`, pero no es una regla: en el ZIP de 1143 de noviembre, 2.295 `DOC_CN` en 2.043 de 46.174 contratos menores únicos (≈4,4 %) y 1.863 `DOC_CD`; el resto solo publica la adjudicación (`DOC_CAN_ADJ`). Un contrato menor sin `DOC_CN` no tuvo anuncio de licitación con plazo de ofertas: no tiene «fecha de publicación inicial de licitación».
- La entrada 14 tiene `updated` 2026-11-29T02:05:41 y `DOC_CAN_ADJ` 2026-11-29 (la adjudicación y el `updated` son del mismo día).

### 7.6 Actualizaciones de un mismo expediente entre páginas
- **La misma licitación aparece como varias entradas**, una por modificación. Verificado en la cadena de 643: la entrada `20571039` aparece en la página 1 (`updated` 2026-11-28T17:05:47, EV) y en la página 2 (`updated` 2026-11-27T19:00:57, EV). Otros casos: `20757730` (PUB en p.1, EV en p.2), `21017680` (RES en p.1 y p.3), `20836915` (ADJ y EV, las dos en la página 1). El texto oficial dice lo mismo: «una misma licitación puede aparecer tantas veces como modificaciones».
- Dentro de una página, las entradas van por `updated` descendente (la más reciente primero).
- **El identificador de entrada (`<id>`) es la clave de versión**: repetido en varias entradas con distinto `updated` (3 casos de `<id>` repetido entre páginas y 1 dentro de la página 1). El `ContractFolderID` **no es único**: `742/2026` aparece con dos `<id>` distintos (21025116 y 20106701), es decir, dos órganos con el mismo número de expediente. Hay 14 expedientes con más de una entrada en la cadena de 643, máximo 3.
- Un expediente anulado tiene su entrada `ANUL` (muestra 06) y, después, un `at:deleted-entry` con `ANULADA` si se retira del feed (muestra 10).

---

## 8. Muestras guardadas (paso 4)

Carpeta: `data/raw/samples/`. Cada fichero es un `<feed>` XML válido (verificado con `xml.etree.ElementTree`), con la cabecera original del feed y los namespaces originales, y una única entrada (salvo 10). El contenido de cada `<entry>` es el texto original sin modificar. Hashes y tamaños en `manifest.json`.

| Fichero | Conjunto | Expediente | Entrada | Estado | Lotes | VNI | Notas |
|---|---|---|---|---|---|---|---|
| `01_643_PUB_con_lotes_LOT21-27.xml` | 643 | LOT21/27 | 21025097 | PUB | 3 | 1 (DOC_CN) | Con lotes; PPT y varios documentos generales; sin PCAP como LegalDocumentReference |
| `02_643_PUB_sin_lotes_seguro_vehiculos.xml` | 643 | CONT/0053/2026 | 21025095 | PUB | 0 | 2 | Sin lotes; PCAP y PPT con hash SHA-1 verificado |
| `03_643_ADJ_sin_lotes.xml` | 643 | HIL/2026/01/091 | 20657106 | ADJ | 0 | 3 | Adjudicación con TenderResult; criterios SUBJ + OBJ |
| `04_643_ADJ_con_5_lotes.xml` | 643 | 1/2026/ENA | 20480699 | ADJ | 5 | 3 | Cinco lotes con presupuesto y CPV propios |
| `05_643_RES_direccion_facultativa.xml` | 643 | 2651490A | 21025100 | RES | 0 | 2 | Formalización con `DOC_FORM` |
| `06_643_ANUL_91486P.xml` | 643 | 91486P | 20897229 | ANUL | 3 | 0 | Entrada anulada; su tombstone está en `10` |
| `07_643_ADJ_varios_ValidNoticeInfo_1197-2026.xml` | 643 | 1197/2026 | 19829916 | ADJ | 2 | 5 | 5 anuncios; anexos `AdditionalDocumentReference`; 9 criterios a nivel de lote; DOUE con `SendDate`/`SendTime` |
| `08_643_ADJ_AwardingCriteria_acuerdo_marco.xml` | 643 | 2198353T | 17216371 | ADJ | 3 | 5 | Acuerdo marco; criterios con `Note`; garantía con `LiabilityAmount`; `ContractingSystemTypeCode` |
| `09_643_PRE_suministro_cesped.xml` | 643 | 2026_043 | 21025094 | PRE | 0 | 1 (DOC_PIN) | Anuncio previo |
| `10_643_tombstones_at_deleted-entry.xml` | 643 | — | 3 tombstones | — | — | — | Feed sin entradas, solo `at:deleted-entry` (ANULADA) |
| `11_1044_PUB_con_lotes_Cataluna.xml` | 1044 | 23/2026 | 21025056 | PUB | 2 | 1 | Enlace y documentos en `contractaciopublica.cat`; sin CPV ni presupuesto en lotes |
| `12_1044_RES_Euskadi.xml` | 1044 | 2026/01339 | 20153191 | RES | 0 | 11 | Enlace en `contratacion.euskadi.eus`; `AgentParty` Gobierno Vasco; PCAP sin hash |
| `13_1044_ANUL.xml` | 1044 | 8086_276841C | 20891196 | ANUL | 0 | 2 (DOC_CN, ANUL_CN) | Enlace en `hacienda.navarra.es` (Gobierno de Navarra) |
| `14_1143_RES_contrato_menor.xml` | 1143 | CMENOR/2026/39N25/1021-2026/30628 | 21025058 | RES | 0 | 1 (DOC_CAN_ADJ) | Contrato menor (`ProcedureCode` 6); sin DOC_CN; `TenderResult` con `ResultCode` 8 |

Observaciones sobre las muestras:
- «Anuncio de rectificación»: no existe como `NoticeTypeCode` propio en la lista `TenderingNoticeTypeCode-2.11`. **[S1] Cómo se representa (verificado, ver 11.3)**: una rectificación del anuncio de licitación es un `DOC_CN` adicional, en el mismo medio, con `IssueDate` posterior al primero; la página HTML del expediente lo rotula «Rectificación de Anuncio de Licitación». La fecha inicial es el mínimo de los `IssueDate` de los `DOC_CN`.
- Plataforma autonómica de la muestra 11: dominio `contractaciopublica.cat` (Cataluña). La muestra 12: `contratacion.euskadi.eus` (País Vasco). La muestra 13: `hacienda.navarra.es` (Navarra). El nombre oficial de cada plataforma **no está verificado** en esta sesión; la atribución se basa en el dominio y en el `AgentParty` del XML.
- En la muestra 11 (1044), `ContractFolderStatusCode` = `PUB` y el `summary` dice `EN PLAZO`: el texto del resumen no coincide con el código.

---

## 9. Problemas, incidencias y pendientes

### 9.1 Incidencia: descarga completa de ZIP
- **Qué pasó**: para comprobar la firma `PK` y el `Content-Range` de los 8 ZIP mensuales/anuales usé `curl -r 0-200 -o fichero`. El servidor **ignoró el `Range`** y respondió 200 con el cuerpo completo, así que curl descargó los ZIP enteros: 458.313.311 bytes en total (≈458 MB).
- **Qué hice después**: borré los 8 archivos del scratchpad en cuanto lo vi. No se descomprimió nada y no se abrió ningún ZIP. Los ZIP no están en el repo.
- **Qué cambia**: las pruebas futuras con ZIP deben usar una tubería que corte la transferencia, p. ej. `curl -s -r 0-200 URL | head -c 201 > cabecera.bin`, o bien no probar ZIP completos. El ancho de banda gastado es un coste real que hay que tener en cuenta.

### 9.2 Pendientes y no verificado
- ~~Contenido interno de los ZIP: no verificado~~ **[S1] verificado** (sección 11.2).
- **Documento 643 PPT (muestra 01)**: HTTP 500 reproducible. **[S1]** Reintentado ≈18 h después: sigue devolviendo `Error 500: java.lang.NullPointerException` (cuerpo de 42 B, `text/html;charset=ISO-8859-1`). Es un fallo persistente de ese documento; el cliente debe tratar un 500 como «documento no disponible» y seguir (sin reintentos infinitos).
- **Token `idEvl` del deeplink**: no derivable del XML; estabilidad en el tiempo no verificada.
- **Encargos (1383) y consultas (1403)**: **[S1]** estructura revisada en la página viva (sección 11.5): no son licitaciones (1383 = formalizaciones de encargos a medios propios; 1403 = consultas preliminares de mercado con raíz distinta). Quedan **fuera del alcance** del extractor.
- ~~`EV` ausente de la lista~~ **[S1] corregido**: `EV` = «PENDIENTE DE ADJUDICACION», figura en la lista 2.04 (ver sección 6).
- **`OverThresholdIndicator`**: significado no verificado con documentación.
- **Ponderación de criterios con `WeightNumeric=100`** (muestra 08): no verificada con el pliego (se mantiene).
- ~~`EstimatedOverallContractAmount`: definición no verificada~~ **[S1]** = «Valor estimado del contrato» según la página HTML del expediente (sección 7.4).
- **Provincia/NUTS del órgano**: no observado en `LocatedContractingParty` de ninguna muestra. Usar `RealizedLocation` del objeto.
- **Financiación UE distinta de `NO-EU`**: no observado.
- **Documentos de 1044**: no tienen `DocumentHash`; el PCAP de 12 tampoco trae `DocumentHash`. No verificado si los enlaces son estables.
- **Garantía en 1044 y 1143**: no observada.
- **Cobertura de autonómicas**: solo 85 entradas (página 1 de 1044) y su distribución por plataforma. La lista completa de plataformas agregadas no está verificada (el texto oficial solo dice «mecanismos de agregación»). Hacienda no lista el nombre de cada plataforma en la página consultada.
- **Consultas preliminares (1403) y encargos (1383) en el contrato**: no comprobado si su `ValidNoticeInfo` usa `DOC_CON` (existe en la lista).
- Otras fuentes del paso 1 (TED, BOE): investigadas en R2 (`other-sources.md`) y verificadas por S1.

### 9.3 Ritmo de publicación
- No hay estimación diaria fiable: la muestra de 643 cubre 32 h y tiene picos muy distintos. Hace falta más muestreo en distintos días y horas para una cifra utilizable. Recomendación: muestrear el feed de 643 cada hora durante un día y comparar con los ZIP diarios.

---

## 10. Archivos

- Este documento: `docs/research/placsp-feeds.md`.
- Informe de ejecución: `docs/agent-reports/R1.md`.
- Muestras: `data/raw/samples/01_*.xml` … `14_*.xml`, `data/raw/samples/manifest.json`.
- Listas de códigos: `data/raw/samples/codelists/*.gc` (29), `data/raw/samples/codelists/manifest.json`, `data/raw/samples/codelists/TABLAS-CODIGOS.md`.
- Fuera del repo (scratchpad de R1): cadena de feeds, probes de cabeceras, tablas generadas, scripts de extracción (`scratchpad/research/R1/scripts/`).


---

## 11. Revisión S1 (Sonnet): verificaciones independientes y correcciones

Método de S1: GET reales con el User-Agent de navegador; descarga **deliberada** de los ZIP de 202611 de 1044 (13.382.514 B), 1143 (26.305.302 B) y 643 (181.930.179 B; tamaños idénticos a los de R1, lo que corrobora su medición); lectura con Python (`python -I`, `zipfile`, `ElementTree`) de todas las páginas de los tres ZIP (57.459 versiones de entrada en 643, 23.092 en 1044, 46.614 en 1143); contraste con la página HTML de dos expedientes y con 3 PDF. Scripts y extractos en `scratchpad/research/S1/` (fuera del repo).

### 11.1 Correcciones a R1

| # | Qué decía R1 | Qué es (verificado) |
|---|---|---|
| 1 | `EV` no está en la lista de estados | Sí está: `EV` = «PENDIENTE DE ADJUDICACION» (lista .gc leída con parser XML) |
| 2 | Prefijos `cpe:` y `cbpe:` en la sección 5.3 | No existen en el XML. Los prefijos reales son `cac-place-ext:` y `cbc-place-ext:` (cabecera del feed). Sustituidos en todo el documento |
| 3 | «No hay código de rectificación; no observado» | La rectificación del anuncio es un `DOC_CN` posterior (ver 11.3) |
| 4 | Lotes de 1044 «sin presupuesto» solo en una muestra | Verificado en todo noviembre: 0 de 18.313 lotes con importe o CPV; el proyecto tampoco trae `TotalAmount` |
| 5 | `EstimatedOverallContractAmount` sin definir | = «Valor estimado del contrato» (HTML del expediente) |
| 6 | Muestra 14: «sin DOC_CN» como si fuera regla en 1143 | ≈4,4 % de los contratos menores sí tienen `DOC_CN` (ver 7.5) |
| 7 | `ProcedureCode` solo 1, 6, 9, 999 | La lista tiene 15 códigos y el feed usa además `14` (no está en la lista): «Abierto simplificado abreviado» |
| 8 | Listas de códigos «servidas como text/html» | Además están **codificadas en ISO-8859-1** (declaración `<?xml … encoding="ISO-8859-1"?>`), a diferencia de los feeds (UTF-8). Leerlas como UTF-8 corrompe los acentos |
| 9 | Contenido de los ZIP no verificado | Verificado (11.2) |
| 10 | 1383/1403 sin analizar | Analizados en la página viva (11.5) |

### 11.2 Contenido de los ZIP mensuales (verificado abriéndolos)

- Cada ZIP contiene **la página viva y todas las páginas archivadas del mes** como ficheros `.atom` sueltos, con los mismos nombres que la cadena `rel="next"`:
  - 643 / 202611: 116 ficheros, 1.665 MB descomprimidos (≈15–18 MB por página de 500 entradas). Nombres `licitacionesPerfilesContratanteCompleto3[_AAAAMMDD_HHMMSS[_n]].atom`. Las instantáneas son de ≈20:00 y a veces de 20:50 (20261126_205008 con 16 páginas, `_1`…`_15`).
  - 1044 / 202611: 50 ficheros, `PlataformasAgregadasSinMenores[_AAAAMMDD_HHMMSS[_n]].atom`, instantáneas a las 03:00 (≈5 MB por página).
  - 1143 / 202611: 94 ficheros, `contratosMenoresPerfilesContratantes[_AAAAMMDD_HHMMSS[_n]].atom`, instantáneas a las 03:0x.
- En el ZIP los `rel="self"`, `rel="first"` y `rel="next"` son **relativos** (solo el nombre del fichero), mientras que en HTTP son URL absolutas. Las páginas archivadas llevan además `rel="prev"`.
- El `rel="next"` de la página más antigua del ZIP apunta a una página del mes anterior (p. ej. `..._20261031_031232.atom` en 1143), que **no** está en este ZIP: la cadena continúa en el ZIP del mes previo.
- Las páginas se **particionan por `updated` descendente sin solaparse** (comprobado: los rangos de `updated` de páginas consecutivas son contiguos, sin huecos mayores que segundos). Dentro del ZIP de 643, el 24/11 se reparte en las páginas `20261126_205008_15` … `_10` (de 23/11 17:09 a 25/11 08:40). **No hay instantánea del 25/11** (ni en 643 ni en 1044): el nombre de la instantánea no es predecible, hay que seguir `rel="next"`.
- Qué entra en el ZIP de un mes: las versiones con `updated` de ese mes (más algunas de los últimos días del mes anterior: la entrada más antigua del ZIP de 643 es 2026-10-30T14:51).
- Cada versión de un expediente es una `<entry>` distinta con el mismo `<id>` y distinto `<updated>` (643: 13.310 de 38.006 ids con más de una versión, máximo 12; 1044: 5.050 de 14.873, máximo 17).
- Número de entradas por día (versiones por fecha de `updated`, laborables 16–27/11): 643 ≈ 2.500–3.500; 1044 ≈ 1.100–1.300; fines de semana: decenas. Expedientes **nuevos** por día (fecha inicial de licitación en perfil): 643 ≈ 310–440; 1044 ≈ 150–200 (24/11: 414 y 161).
- El servidor **no comprime** (sin `Content-Encoding` aunque se envíe `Accept-Encoding: gzip`): una página de 643 pesa ≈ 18 MB. Con más de ≈10 páginas, el ZIP del mes (182 MB para ≈116 páginas) es más barato que recorrer la cadena.

### 11.3 Fecha de publicación inicial y rectificaciones (verificado)

- Regla: `fecha_publicacion_inicial` = mínimo de `IssueDate` entre los `ValidNoticeInfo` con `NoticeTypeCode = DOC_CN`. Preferir los `DOC_CN` del medio de perfil (nombre que, ignorando mayúsculas, contiene «perfil»; ver variantes en 11.5); si no hay, usar el mínimo de todos los medios y marcarlo.
- `IssueDate` es solo fecha (sin hora ni zona). La hora exacta solo está en la página HTML del expediente (p. ej. «28/11/2026 18:03:25 Anuncio de Licitación»).
- Nunca se observó `min(DOC_CN) > fecha(updated)` (0 de 30.451 en 643; 0 de 13.057 en 1044). Es decir, publicación ≤ última modificación: **para buscar los publicados el día D basta con leer las entradas cuyo `updated` ≥ D 00:00** y quedarse con las que cumplan la regla.
- **Rectificación** (verificado con el expediente `9724/2026`, entrada 20757730, HTML y XML): el XML tiene dos `DOC_CN` en «Perfil del contratante», con `IssueDate` 2026-10-22 y 2026-11-28, y la página HTML del expediente muestra «22/10/2026 11:22:56 Anuncio de Licitación» y «28/11/2026 14:12:50 **Rectificación de Anuncio de Licitación**» (y «Rectificación de Pliego»). Por tanto: primer `DOC_CN` = anuncio inicial; los siguientes = rectificaciones. Un expediente con un `DOC_CN` fechado D pero cuyo mínimo es anterior a D es una **rectificación publicada el día D**, no una licitación inicial de D.
- Hay expedientes con muchas rectificaciones: p. ej. el 20792099 (`1366/2026`, Euskadi) tiene 8 `DOC_CN` en perfil. En noviembre, entre los expedientes con `DOC_CN`, tienen más de una fecha de `DOC_CN` en perfil el 11,6 % de 643 (3.532 de 30.451) y el 20,3 % de 1044 (2.653 de 13.057).
- Casos sin `DOC_CN` (ids únicos de noviembre): 643: 7.555 de 38.006 (RES 5.967, ADJ 1.275, PRE 167, EV 109, ANUL 37); 1044: 1.816 de 14.873 (RES 1.210, ADJ 564, PRE 39, ANUL 3). Sin `DOC_CN` no hay anuncio de licitación: no es una «licitación publicada el día D» (los `PRE` solo tienen `DOC_PIN`, anuncio previo; guardarlos aparte).
- Diferencia de medios: el `DOC_CN` más antiguo de otro medio (DOUE, BOCM…) es anterior al más antiguo del perfil en 176 expedientes de 643 y 333 de 1044 (en 1044, de 1 a 12 días salvo un caso de 354). Dos candidatos IT del 24/11 en Galicia (`PcPG/2026/829643`, `PcPG/2026/829642`) tienen DOUE el 23/11 y perfil el 24/11. Es una ambigüedad real de la definición de «publicación inicial»: guardar ambas fechas y marcar el caso.
- `NoticeTypeCode` observados (versiones, 1044 noviembre): `DOC_CN`, `DOC_CAN_ADJ`, `DOC_FORM`, `DOC_MOD`, `DOC_PIN`, `DESISTIMIENTO`, `ANUL_CN`, `ANUL_CAN_ADJ`, `RENUNCIA`, `ANUL_FORM`, `ANUL_PIN`; en 1143 además `DOC_CD` (Anuncio de Pliegos, 1.863) y `DOC_CCN`. `DOC_CD` se publica a menudo el mismo día que `DOC_CN`.

### 11.4 Qué contiene realmente el 24/11 (instantánea de los ZIP del 29/11 05:00)

Cifras obtenidas con el método de 11.3 (expedientes únicos, última versión). **No son el resultado final**: faltan la clasificación semántica, las palabras clave sin CPV y la revisión de los documentos.

| Conjunto | Expedientes con fecha inicial (perfil) 24/11 | Con algún `DOC_CN` fechado 24/11 (incluye rectificaciones) | Con CPV 48* o 72* (proyecto o lote) | De esos, base sin IVA < 70.000 € |
|---|---|---|---|---|
| 643 | 414 | 476 | 21 | 8 (+1 con un lote < 70.000 € dentro de un expediente ≥ 70.000 €) |
| 1044 | 161 (Cataluña 83, Euskadi 36, Andalucía 24, Galicia 8, Madrid 4, Navarra 4, La Rioja 2) | 339 | 16 | 8 |
| 1143 (menores) | 14 con `DOC_CN` inicial el 24/11 | — | 0 (en esos 14) | — |

- Además, con CPV 48/72 hay 9 (643) y 13 (1044) rectificaciones publicadas el 24/11 de expedientes iniciales anteriores, y 2 (643) expedientes con anuncio previo (`DOC_PIN`) el 24/11.
- Casos a revisar: 740 de 38.006 expedientes de 643 tienen `TaxExclusiveAmount` = 0 (p. ej. acuerdos marco: usar el valor estimado); 9 de 8.023 expedientes `PUB` de 643 y 1 de 2.917 de 1044 no tienen plazo; 217 expedientes de 643 sin CPV en el proyecto (mirar los lotes); en 491 de 7.180 expedientes con lotes de 643 la suma de los lotes no coincide con el total del proyecto (tolerancia 1 €).
- Cruces: de los anuncios de TED del 24/11 con importe comprobados contra PLACSP (634.176; 1.277.655,12; 2.604.672; 468.949,80; 256.724; 447.091), todos coinciden con expedientes de 643/1044 con fecha inicial 24/11, y el importe de TED equivale a `EstimatedOverallContractAmount` (valor estimado), no al presupuesto base. Un anuncio del BOE del 24/11 (`BOE-B-2026-38738`) corresponde a un expediente de 643 publicado el 13/11 en perfil: **la fecha del BOE no es la fecha de PLACSP**.

### 11.5 Más hallazgos y trampas verificados

- **Identificador**: el número final de `<id>` es un espacio común: **0 solapes** entre 643, 1044 y 1143 (ningún expediente aparece en dos feeds). El `ContractFolderID` **no es único** (1.453 valores repetidos en 643, de distintos órganos): la clave es el `<id>`. Hay que desduplicar por `<id>` quedándose con la mayor `updated`.
- **Tombstones**: 643: 122 `ANULADA`, 102 de ellos de ids presentes en las entradas del mes (el estado final de la última versión puede seguir siendo `PUB`: el tombstone manda si su `when` es posterior); 1044: 1.560 `CERRADA`, casi todos de ids que no están en las entradas del mes (retirada de expedientes antiguos). El significado exacto de `CERRADA` no está documentado en lo leído.
- **`PublicationMediaName` es texto libre** (643, noviembre): «Perfil del contratante», «Perfil del Contratante», «Perfil del Contratnte» (errata real), «PERFIL DEL CONTRATANTE DE CARBONEROS», «Perfil del Contratante SDA- VORTAL», «Sede Electrónica del Ayto. de Anguita», «Portal CASA 47», «BOE», «DOUE», boletines provinciales…; en 1044 «PCPCM – Perfil contratante» (guion largo U+2013), «BOCM», «BOLHIS», «DOG». Comparar sin distinguir mayúsculas y por contiene «perfil».
- **`IssueDate` ausente**: hay `ValidNoticeInfo` sin `AdditionalPublicationDocumentReference` (p. ej. un segundo `DOC_CAN_ADJ` sin fecha en 1143). No asumir que el campo existe.
- **Zonas horarias**: `<updated>` lleva offset (`+01:00` en invierno, `+02:00` en verano; en 1383 aparece `+02:00` en octubre); `IssueDate`, `EndDate`, `EndTime` y `AwardDate` no llevan zona (hora de España, verificado: XML `10:00:00` = HTML «15/12/2026 10:00»). `SendDate` sí lleva offset.
- **Codificaciones**: feeds y ZIP en UTF-8; listas `.gc` en ISO-8859-1. En Windows, Python abre con cp1252 por defecto (usar `encoding='utf-8'`); la consola de Windows corrompe los acentos al imprimir (no afecta a los ficheros).
- **Idioma de la página HTML del expediente**: sin `Accept-Language` sale en inglés («Base bidding budget without taxes»); con `Accept-Language: es-ES,es;q=0.9` sale en español («Presupuesto base de licitación sin impuestos», «Valor estimado del contrato», «Procedimiento de contratación», «Fecha fin de presentación de oferta», «Anuncios y Documentos»).
- **URL de documentos**: contienen caracteres mezclados (`%2B` junto a `+` y `//` sin codificar dentro de `DocumentIdParam`). Usarlas tal cual las entrega el parser XML, sin recodificar. Verificado con 2 PDF nuevos de 643 (`ASA-001-2026`: PCAP y PPT, HTTP 200, `%PDF-`, SHA-1 en base64 idéntico al `DocumentHash` del XML). Ruta del hash: `…/cac:Attachment/cac:ExternalReference/cbc:DocumentHash` (hermano de `cbc:URI`, no hijo directo del `*DocumentReference`).
- **1383 (encargos)**: raíz `cac-place-ext:ContractFolderStatus`, pero con 440 entradas todas `ContractFolderStatusCode=PUB`, `ValidNoticeInfo` solo `DOC_FORM_ENC` (464) y `PRO_FORM_ENC` (19), medio «Perfil del Contratante», `TenderResult/ResultCode=11`, sin `TenderingProcess`. `summary`: «Id encargo: …». No son licitaciones.
- **1403 (consultas preliminares)**: raíz **`cac-place-ext:PreliminaryMarketConsultationStatus`** (no `ContractFolderStatus`), con `cbc:PreliminaryMarketConsultationID`, `cbc-place-ext:PreliminaryMarketConsultationStatusCode` (`PUB`), `cbc:ConditionTypeCode`, `cbc:ConditionsText`; `<id>` = `https://contrataciondelsectorpublico.gob.es/sindicacion/CPM_SectorPublico/<n>` (otro host); deeplink con `&isConsPre=1`. No son licitaciones.
- **Plataformas agregadas (1044)**: 7 dominios en todo noviembre (14.873 expedientes únicos): `contractaciopublica.cat` 7.078; `www.contratacion.euskadi.eus` 3.003; `www.juntadeandalucia.es` 2.183; `contratos-publicos.comunidad.madrid` 1.477; `www.contratosdegalicia.gal` 539; `hacienda.navarra.es` 442; `www.larioja.org` 151. No aparece ningún otro dominio.
