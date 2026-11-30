# RV-H3: fuentes públicas de licitaciones distintas de PLACSP 643/1044/1143

- Agente: RV-H3 (Haiku). Ejecución: 2026-11-30, de 07:50 a 08:10 UTC (hora de las peticiones).
- Alcance: solo lectura. No se ejecutó ningún comando del pipeline ni se modificó nada del proyecto. Los ficheros descargados están en `C:/Users/lPent/AppData/Local/Temp/claude/dae05d87f38acd3d/74c52583-720a-44c4-8a97-660300067877/scratchpad/rv/RV-H3/` (fuera del proyecto).
- Procedencia de cada cifra: URL exacta, HTTP y hora. Estados: `verified`, `not_specified`, `not_available`, `contradictory`, `pending_review`. Las valoraciones (recomendaciones) están marcadas `ai_generated`.
- Los ZIP de PLACSP no se descargaron: se leyeron los ya presentes en `data/raw/placsp/*/zip/` (202611, copias del 29/11 y 30/11; el mismo tamaño). Lectura solo de regex sobre el contenido, sin ejecutar nada.

## 0. Tabla de fuentes

| Fuente | URL verificada (HTTP, hora) | Formato | Acceso | Cobertura | Frecuencia declarada | Aporta frente a 643/1044/1143 (prueba 24/11) | Recomendación (ai_generated) |
|---|---|---|---|---|---|---|---|
| Navarra `anuncios-licitaciones` (CSV) | Página `https://datosabiertos.navarra.es/dataset/anuncios-licitaciones` 200 (31.680 B); CSV `https://datosabiertos.navarra.es/datastore/dump/dda1af7c-0dcd-4992-9852-ded6b1e7625d?format=csv&bom=True` 200, 977.175 B, 07:55 UTC | CSV (UTF-8 con BOM, decimal con coma) | Público, GET con UA navegador | 1.791 registros; 134 con `FechaPublicacion` en noviembre | Diaria (declarada). Cobertura declarada «desde 01-01-2026 hasta 28-11-2026» | 24/11: 4 registros, **4/4 en 1044** (verificado). 0 de 4 TIC. Sin aporte TIC el 24/11 | **Solo contraste** |
| Navarra, recurso HTML y otros formatos | `.../resource/dda1af7c-...` **503** (389 B, 07:54 UTC). JSON, XLSX, ODS, TSV, XML listados en la página (no descargados) | — | — | — | — | — | No usar |
| Galicia dataset 0288 | `https://abertos.xunta.gal/catalogo/-/dataset/0288/ultimos-dias-de-presentacion-de-ofertas` 200 (text/html, 33.960 B). Su variante `/rss` responde 200 pero `text/html` (77.515 B) | HTML (no RSS) | Público | No es un feed de publicación (R2) | — | RSS **no reproducido** como XML. La ruta de R2 `acceso-aos-datos.rss` da **404** | **Descartar** |
| Galicia, buscador RSS | `https://abertos.xunta.gal/busca-de-datos/-/rss` 200 `text/html` (33.482 B), 0 `<item>` | HTML | Público | — | — | Nada | Descartar |
| Euskadi, catálogo de contratación | `https://opendata.euskadi.eus/datu-katalogoa/?r01kQry=tC:euskadi;tT:ds_contrataciones` 200 (168.962 B), contenido generado por JavaScript; buscador `https://opendata.euskadi.eus/catalogo/-/busqueda/?q=licitaciones` **403** (19.191 B) | HTML dinámico | Público con UA navegador | No localizado un dataset de licitaciones | — | No verificado | **No verificado** (no incorporar sin lista de datasets) |
| Euskadi, portales de contratación | `https://opendata.euskadi.eus/hasiera/` 200; `https://www.contratacion.euskadi.eus/hasiera/` 200 (30.253 B) | HTML | Público | — | — | 1044 ya lo cubre (36 el 24/11, dato de SOURCES) | Contraste (no añade) |
| Comunitat Valenciana, GVA Oberta | `https://dadesobertes.gva.es/va/dataset?q=licitacions` 200: «15 conjunts de dades trobats». Conjunto `https://dadesobertes.gva.es/va/dataset/eco-gvo-contratos-2026` 200: «Llistat de contractes inscrits en el Registre Oficial de Contractes de la Generalitat Valenciana 2026» | HTML (fichas) | Público | Registro de contratos inscritos (posterior), no anuncios | — | No es un feed de licitaciones | **Descartar** para licitaciones |
| Madrid, Comunidad | `https://datos.comunidad.madrid/dataset/?q=licitaciones` 200 (27.290 B): «6 conjuntos de datos encontrados» | HTML | Público | Solo estadística (p. ej. «Licitación oficial de obras por tipo organismo», «Contratos administrativos de la CA por formas de adjudicación») | — | Ningún anuncio de licitación | **Descartar** |
| Madrid, Ayuntamiento | `https://datos.madrid.es/` 200 (37.604 B). Buscador `/portal/site/egob/busqueda/?q=licitaciones` **404** | HTML | Público | No verificado | — | No verificado | **No verificado** |
| Andalucía | `https://www.juntadeandalucia.es/datosabiertos/portal/catalogo.html?q=licitaciones` 200 (20.365 B): «6 conjuntos de datos encontrados»: «Licitaciones publicadas en el año 2019…2023» (visibles 2019–2023) | HTML | Público | Anual, hasta 2023 en la lista | Anual | No hay conjunto de 2024–2026 en la lista | **Descartar** (1044 ya cubre Andalucía: 24 el 24/11) |
| Canarias | `https://datos.canarias.es/` 200 (96.327 B). Buscador `/portal/search?q=licitaciones` **404** | HTML | Público | No localizado | — | No verificado | **No verificado** |
| Aragón | `https://opendata.aragon.es/` 200 (152.976 B). `/datos/catalogo/dataset?q=licitaciones` 200 pero los resultados se cargan por portlets (sin títulos en el HTML) | HTML dinámico | Público | No localizado | — | No verificado | **No verificado** |
| Castilla y León | `https://datosabiertos.jcyl.es/` 200 (25.618 B). Enlace a `https://contratacion.jcyl.es/` (plataforma, no dataset). Buscador `…buscadorGlobal.html?busqueda=licitaciones` **400**. Una petición dio error TLS (`close_notify`) | HTML | Público | No localizado | — | No verificado | **No verificado** |
| datos.gob.es (catálogo nacional) | `https://datos.gob.es/apidata/catalog/dataset?q=licitaciones` 400 («unknown shortname»). `https://datos.gob.es/es/catalogo?q=licitaciones` 200 pero es un desafío Incapsula (212 B). WebFetch sobre la misma URL: vacío | — | **Bloqueado** a curl y WebFetch | — | — | No verificado en contenido | **No verificado** (bloqueo del portal) |
| Cataluña `ybgg-dgi6` | `https://analisi.transparenciacatalunya.cat/d/ybgg-dgi6` 200 (754.255 B) | HTML (ficha) | Público | Ya verificado en SOURCES (258 filas, 120 expedientes con licitación el 24/11) | Diaria | Ya en 1044 (117 de 120 según SOURCES) | **Solo contraste** (no re-verificado en esta sesión) |
| Plataformas propias y terceros | Ver sección 6 | — | — | — | — | En 643 y 1044 noviembre, ningún enlace apunta fuera de PLACSP ni de las 7 plataformas de 1044 | Pendiente de ley (RV-H4) |

## 1. Navarra (`anuncios-licitaciones`)

Comprobaciones:
- Ficha: página 200. Texto: «Información de las licitaciones publicadas diariamente, del año en curso, en el Portal de Contratación de Navarra». Frecuencia: Diaria. Cobertura: «Desde 01-01-2026 hasta 28-11-2026». Licencia CC BY 4.0. **Contradictory**: SOURCES y el informe previo decían «hasta 27-11-2026»; hoy la ficha dice 28-11, y el CSV contiene registros del 29/11.
- Descarga: CSV de `datastore/dump` (200, 977.175 B). Fichero: `.../RV-H3/navarra/anuncios.csv`. Parser RFC 4180: **1.791 registros, 0 filas malformadas, `_id` únicos**.
- Fechas (`FechaPublicacion`, dd/mm/aaaa): 2023: 2 registros (06/02/2023, 02/03/2023); 2025: 5 registros; 2026: 1.784. **Contradictory** con «Desde 01-01-2026»: 7 registros de 2023/2025. Estados 2026: PUBLICADO 1.653, CANCELADO 125, SUSPENDIDO 6.
- Posteriores a la cobertura declarada (29/11/2026): 4 registros (`_id` 385, 386, 1008, 1009).

**24/11/2026 (prueba a nivel de registro).** Registros con `FechaPublicacion` = 24/11/2026: **4** (`_id` 656, 657, 766, 1354), todos PUBLICADO. Cruce con el ZIP 1044 de noviembre (copia 30/11, entradas con `hacienda.navarra.es`; 442 expedientes Navarra en el mes):

| `_id` CSV | Órgano (CSV) | Objeto (CSV, resumen) | CPV | PrecioLicitacion (CSV) | Expediente en 1044 | Importe sin IVA en 1044 | Cruce |
|---|---|---|---|---|---|---|---|
| 656 | Junta de Gobierno Local, Ayto. Tudela | Obras de reforma de instalación de climatización de la Casa Consistorial | 45331000 | 422.221,43 | `placsp-1044-20987030` | 422221.43 | verified (órgano, título, importe) |
| 657 | Junta de Gobierno del Ayto. Tudela | Suministro de plantas 2027 (3 lotes) | 03121100 | 67.526,25 | `placsp-1044-20997622` | 67526.25 | verified |
| 766 | Ayto. Artajona | Gestión del bar de las piscinas municipales | 55100000 | 2.000,00 | `placsp-1044-20997759` | 2000 | verified |
| 1354 | Alcalde, Ayto. Cendea de Olza/Oltza Zenea | Conservación y renovación del parque infantil de Arazuri | 43325000 | 74.382,14 | `placsp-1044-20997621` | 74382.14 | verified |

- Resultado: **4 de 4 están en 1044** (es el mismo conjunto que el pipeline tiene para Navarra el 24/11). Ninguno está fuera de PLACSP.
- `PrecioLicitacion` = `cac:BudgetAmount/cbc:TaxExclusiveAmount` de PLACSP en 4/4 → **verified** que es el importe **sin IVA**. `ValorEstimado` no comparado.
- Tipo de contrato: obras, suministro, servicio (hostelería) y suministro (equipos). **TIC por CPV o palabras clave (desarrollo, software, web, aplicación, plataforma, inteligencia artificial, sistema de información): 0 de 4.**

**Noviembre (cobertura del mes).** Método: importe exacto normalizado a numérico frente a los ZIP 202611 de 643, 1044 y 1143 (copias 29/11, que contienen hasta el 28/11). Nota de método: una primera búsqueda con texto literal de importe encontró solo 61 de 131 importes porque en el XML algunos importes van sin decimales (`2000` frente a `2000.00`); se corrigió con comparación numérica. El cruce es por importe, no por identificador, así que es una prueba de coincidencia y no de identidad.

| Resultado (134 registros de noviembre en el CSV) | Nº |
|---|---|
| Importe igual a un importe sin IVA de un expediente Navarra de 1044 (y en otros feeds) | 128 (82 solo 1044; 27 en 1044+643; 19 en 1044+643+1143) |
| Importe presente en un feed no Navarra de 1044 o en 643 (sin cruce Navarra en 1044) | 2 (1 en 643; 1 en 1044+643) |
| Importe sin coincidencia en 643, 1044 ni 1143 | 4 |

Los 4 sin coincidencia: `_id` 385 (Ayto. Estella, 76.620,23 €, 29/11), 1008 (Ayto. Valle de Baztan, 1.151.617,09 €, 29/11), 1009 (Ayto. Valle de Baztan, 3.678.397,93 €, 29/11) y 940 (Servicios de La Comarca de Pamplona S.A., 1.009.905,00 €, **03/11/2026**). Tres son posteriores al corte del ZIP, así que su ausencia es esperable. Para el `_id` 940 no hay coincidencia ni como `TotalAmount` (+21 % ni +10 %): **pending_review** (posible publicación fuera de PLACSP o importe distinto).

- Procedimiento de 1044: de los 123 expedientes Navarra con licitación inicial (DOC_CN) en noviembre según 1044, el cruce por título con el CSV solo reconoce 31 (cruce por título débil; no se usa como prueba).

**Recomendación Navarra (ai_generated): solo contraste.** Aporta un dato que no está en 1044 (criterio de adjudicación genérico, CPV de lista, importe sin IVA ya cubierto) pero no aporta expedientes TIC del 24/11 ni cobertura nueva significativa del mes salvo el caso 940 pendiente de revisión.

## 2. Galicia (dataset 0288 y RSS)

- `https://abertos.xunta.gal/catalogo/-/dataset/0288/ultimos-dias-de-presentacion-de-ofertas` → 200, `text/html` (33.960 B). La página es un portal Liferay: el listado de recursos se carga por `refreshURL`. Fragmento `https://abertos.xunta.gal/c/portal/render_portlet?...` → 200, sin enlace a RSS del dataset.
- `.../0288/ultimos-dias-de-presentacion-de-ofertas/rss` → 200 pero `text/html` (77.515 B). No es XML.
- `https://abertos.xunta.gal/acceso-aos-datos.rss` (ruta que dio R2) → **404**.
- `https://abertos.xunta.gal/busca-de-datos/-/rss` → 200 `text/html` (buscador, 0 `<item>`).
- Estado: **not_available** (no hay RSS reproducible). Aunque existiera, R2 indica que es una lista de plazos abiertos, no de publicaciones.
- Galicia en 1044: 8 expedientes el 24/11 (dato de SOURCES, no re-verificado). Contratos de Galicia: `https://contratosdegalicia.gal/portada.jsp` 200 (272.141 B).
- **Recomendación (ai_generated): descartar.**

## 3. Euskadi

- `https://opendata.euskadi.eus/hasiera/` → 200 (38.447 B) **con UA de navegador** (en la sesión previa, curl dio 403 en el buscador).
- `https://opendata.euskadi.eus/catalogo/-/busqueda/?q=licitaciones` → **403** (19.191 B).
- `https://opendata.euskadi.eus/datu-katalogoa/?r01kQry=tC:euskadi;tT:ds_contrataciones` → 200 (168.962 B). La categoría `ds_contrataciones` existe, pero la lista se genera con JavaScript y no se pudo extraer.
- Estado: **not_available** (lista de datasets no extraída). **Recomendación (ai_generated): no verificado**; no incorporar sin lista.

## 4. Comunitat Valenciana (GVA Oberta)

- `https://dadesobertes.gva.es/va/dataset?q=licitacions` → 200: «15 conjunts de dades trobats per licitacions». Aparecen conjuntos anuales `eco-gvo-contratos-2013` … `eco-gvo-contratos-2026`.
- `https://dadesobertes.gva.es/va/dataset/eco-gvo-contratos-2026` → 200: «Llistat de contractes inscrits en el Registre Oficial de Contractes de la Generalitat Valenciana 2026». Es un registro de contratos inscritos, no un anuncio de licitación.
- **Recomendación (ai_generated): descartar** para licitaciones. Prueba 24/11: no realizada (no es un feed de anuncios).

## 5. Madrid

- `https://datos.comunidad.madrid/dataset/?q=licitaciones` → 200: «6 conjuntos de datos encontrados». Títulos: «Licitación oficial de obras por tipo organismo», «…por tipo de obra», «…por tipo de administración», «…Comunidad de Madrid y España», «Contratos administrativos de la Comunidad Autónoma por formas de adjudicación» y uno más. Son estadísticas agregadas (la propia descripción dice que la memoria de la Junta Consultiva no desagrega). **Descartar.**
- `https://datos.madrid.es/` → 200 (37.604 B). El buscador `…/busqueda/?q=licitaciones` da 404. Sin más comprobaciones. **No verificado.**
- Madrid en 1044: 4 expedientes el 24/11 (SOURCES).

## 6. Plataformas propias y de terceros (item 6)

Comprobación en los feeds de noviembre (ZIP en caché):
- **643** (ZIP 202611, 181 MB): 57.459 valores de `BuyerProfileURIID` y 603.605 `cbc:URI`; **todos** los hosts son `contrataciondelestado.es`. No aparece ningún expediente de 643 que enlace a una plataforma externa.
- **1044** (14.873 expedientes únicos): solo 7 dominios externos (los de SOURCES §5). Ejemplos reales extraídos del propio feed (presentes en PLACSP 1044 por definición):
  - `contractaciopublica.cat`, id `placsp-1044-21025056`, expte 23/2026: `https://contractaciopublica.cat/ca/detall-publicacio/11a2ea3d-a0d6-4fa2-9d22-45a47a173adc/300954591`
  - `www.contratacion.euskadi.eus`, id `placsp-1044-20800312`, expte 1367/2026: `https://www.contratacion.euskadi.eus/webkpe00-kpeperfi/es/contenidos/anuncio_contratacion/expjaso752397/es_doc`
  - `www.juntadeandalucia.es`, id `placsp-1044-20463701`, expte CONTR 2026 0000145569 (URL truncada en el script)
  - `hacienda.navarra.es`, id `placsp-1044-20891196`, expte 8086_276841C: `https://hacienda.navarra.es/sicpportal/mtoAnunciosModalidad.aspx?cod=261111092346056B54B2`
  - `contratos-publicos.comunidad.madrid`, id `placsp-1044-20963277`, expte P.A.S.A. 84/2026
  - `www.larioja.org`, id `placsp-1044-20891215`, expte 65-4-2.01-0002/2026
  - `www.contratosdegalicia.gal`, id `placsp-1044-20825463`, expte PcPG/2026/829408: `https://www.contratosdegalicia.gal/licitacion?N=829408`
- Plataformas de terceros (Vortal, Licitae, Plyca, Tendersplatform…): **no se buscaron ni abrieron en esta sesión**. Estado: **not_available**.
- Base legal (Ley 9/2017, art. 347 y art. 63): **no verificado aquí**; le corresponde a RV-H4.

## 7. Otras fuentes revisadas

- **datos.gob.es**: no es posible leer el catálogo (bloqueo Incapsula a curl y WebFetch). La búsqueda web devolvió estas URL, que **no se abrieron**: `https://datos.gob.es/es/catalogo/e05250001-licitaciones-publicadas-en-los-perfiles-del-contratante-ubicados-en-la-plataforma-de-contratacion-del-sector-publico-excluyendo-los-contratos-menores` (dataset de Hacienda sobre PLACSP 643; ya conocido), `https://datos.gob.es/es/catalogo/l01140060-relacion-de-licitaciones1` y `…/l01140207-relacion-de-licitaciones1` (publicador no revisado), `https://datos.gob.es/ca/catalogo/l01100377-licitaciones-del-ayto-de-caceres-ano-2025` (municipal, 2025). **pending_review.**
- **Cataluña** (`ybgg-dgi6`): solo se reconfirmó HTTP 200. Los datos del 24/11 son los de SOURCES.
- **Declaración del informe de supervisión** (IAS 2026, nota 8, OIReScon): no reabierto.

## 8. Lo que no se pudo verificar y por qué

- Galicia: RSS no reproducible (la ruta de R2 da 404, la ruta `/rss` del dataset da HTML).
- Euskadi: lista de datasets dinámica; buscador 403.
- datos.gob.es: bloqueado (Incapsula); sin catálogo.
- Canarias, Aragón, Castilla y León: sin lista de datasets de licitaciones (buscadores 404, 200 dinámico o 400).
- Madrid (datos.madrid.es), Navarra recurso HTML (503), plataformas de terceros, base legal (art. 347 y 63): no comprobados.
- Cobertura por registro del 24/11 solo para Navarra. Para el resto de fuentes no hay prueba a nivel de registro en esta sesión.

## 9. Recomendaciones (ai_generated)

| Fuente | Recomendación |
|---|---|
| Navarra CSV `anuncios-licitaciones` | **Solo contraste.** Revisar el `_id` 940 (03/11). Tratar la cobertura declarada como no fiable (2023/2025 y 29/11). |
| Galicia 0288 / RSS | **Descartar** |
| Euskadi (datu-katalogoa) | No verificado; no incorporar sin lista de datasets |
| GVA (Comunitat Valenciana) | **Descartar** (registro de contratos) |
| Madrid CCAA | **Descartar** (estadística). datos.madrid.es: no verificado |
| Andalucía | **Descartar** para 2026 (datos hasta 2023) |
| Canarias, Aragón, Castilla y León | No verificado; no incorporar |
| datos.gob.es | No verificado (bloqueado) |
| Cataluña `ybgg-dgi6` | **Solo contraste** (ya en SOURCES) |
| Plataformas externas a PLACSP | No se encontró ninguna en 643/1044 (noviembre). Pendiente de RV-H4 |

Conclusión: no hay una fuente nueva que aporte expedientes TIC del 24/11 que no estén en 643/1044/1143. Cobertura declarada no verificada en su conjunto: no se declara cobertura completa.
