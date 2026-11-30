# RV-S · Revisión de los 4 pendientes y fuentes públicas adicionales

Supervisor: RV-S (Sonnet 5.5, esfuerzo high). Fecha: 30/11/2026.
Haiku: RV-H1 (IHOBE, FIIBAP), RV-H2 (CACV, UME), RV-H3 (otras fuentes), RV-H4 (ley y recuentos). Sus informes completos están en `docs/agent-reports/RV-H1.md` … `RV-H4.md`.
Estados: `verified`, `not_specified`, `not_available`, `contradictory`, `pending_review`. Mis valoraciones van marcadas `ai_generated`. **No se ha modificado ningún dato, código ni documento del proyecto** (solo estos cinco informes). Las propuestas de cambio no están aplicadas.

---

## 1. Resumen

1. **Los cuatro pendientes se pueden resolver con las fuentes oficiales y mi propuesta es excluirlos a los cuatro** (con el criterio estricto D-011). Los más firmes: **UME** (valor estimado 11.707.387,09 € sin IVA; presupuesto base «No procede»; prestación principal = suministro) e **IHOBE** (la Carátula exige «Microsoft Solutions Partner – Business Applications»). **CACV** y **FIIBAP** se excluyen con menos certeza (ver tabla): el objeto principal no es desarrollo, pero falta el pliego técnico.
2. Hallazgo importante sobre P-005: los **dos PDF de la UME ya responden HTTP 200** en el dominio oficial (los dos pliegos, 118 y 73 págs.; SHA-1 comprobado por mí contra el XML). Los «errores» del 29/11 eran transitorios, así que `download-documents` debería reintentarse para ese expediente. El documento del CACV sigue con HTTP 500 en origen, pero **sí hay otros dos documentos públicos del mismo expediente** (anuncio y acta de adjudicación) que el pipeline no tiene.
3. **Ninguna fuente nueva aporta expedientes TIC del 24/11 que no estén ya en 643/1044/1143.** Navarra (CSV) trae 4 registros del 24/11: 4 de 4 ya están en 1044 y ninguno es TIC. El resto de portales autonómicos o no tienen dataset de licitaciones (Madrid, Andalucía posterior a 2023, GVA), o no se han podido listar (Euskadi, Canarias, Aragón, CyL, `datos.gob.es`). No se declara cobertura completa.
4. **Corrección legal importante para SOURCES/SPEC**: el abierto simplificado sumario (art. 159.6 LCSP) es de **60.000 €** de valor estimado para suministros y servicios (80.000 € solo en obras), y el 159.1.a remite a los umbrales SARA de los arts. 21 y 22 (140.000 €), no a 100.000 €. Comprobado por mí en el texto consolidado del BOE.
5. **Umbrales europeos 2026-2027 verificados en el DOUE** (Reglamento Delegado (UE) 2025/2152): 5.404.000 / 140.000 / 216.000 €. Confirma las cifras de SOURCES §6.2, pero el 2025/2152 solo modifica la Directiva 2014/24/UE (concesiones y sectores especiales van en otros reglamentos).
6. Contexto: 25/11, 26/11 y 27/11 tienen 13, 13 y 21 entradas en `scrape-review.json` y 35, 33 y 32 en `scrape-candidates.json`.

---

## 2. Los 4 pendientes de revisión

Hora de mis comprobaciones: 30/11/2026, entre las 09:05 y las 09:30 (hora de España).

| id | Estado actual | Verificado (fuente) | Falta / por qué | Propuesta (`ai_generated`) |
|---|---|---|---|---|
| **placsp-1044-20825532** IHOBE 1952 | Revisión (`rectification_on_date`). Estado EV, plazo cerrado | Publicación inicial 02/11/2026 09:36; 6 versiones del anuncio (02/11, 16/11, 18/11, 24/11, 25/11, 27/11): ninguna cambia el plazo de presentación, que terminó el 16/11/2026 12:00 (página oficial, histórico; RV-H1). **Carátula** (`1952-C Sin.pdf`, SHA-256 `d2d917a1…bb0d`, descargada por RV-H1): precio base 25.200 € + IVA 5.292 € = 30.492 €; valor estimado 75.600 € (incluye prórroga de 50.400 €); criterios 60 juicios de valor + 40 precio; fórmula «Puntuación = (Oferta más baja / Oferta presentada) x 40 ptos.»; baja temeraria «arts. 149 párrafos 3 y 4» (págs. 2 y 9). **Partner: lo comprobé yo en el PDF**, pág. 4: «Disponer en su plantilla y/o adscribirlos a la ejecución del contrato de personal con conocimiento específico o formación acreditada en: Certificaciones: Microsoft Solutions Partner – Business Applications.» más certificaciones MB-800 y PL-900 del equipo. No hay venta de licencias en el objeto | La exigencia aparece en el párrafo de personal técnico; no es una cláusula de «ser partner autorizado» de forma expresa. Es una lectura: con D-011 estricto cuenta como exigencia de partner, pero hay otra lectura (solo cualificación del equipo). Ver nota | **Pasar a excluida**, `exclusion_reason` de licencia/partner (D-011), con el motivo exacto «la Carátula (K.2.b, pág. 4) exige Microsoft Solutions Partner – Business Applications». Respaldo adicional: publicación inicial 02/11 ≠ fecha analizada y plazo ya cerrado el 16/11 (el 28/11 solo entra por rectificación de fechas de apertura). **Decisión del usuario si prefiere la otra lectura**: sería candidata a seleccionada (desarrollos evolutivos de Business Central, Power BI e integraciones) y necesitaría `analyze` completo con la Carátula como documento |
| **placsp-1143-21000568** CACV CMENOR/2026/CONSE/024 | Revisión (`minor_contract`, `unverifiable`) | XML (ZIP en caché) y página oficial (GET HTTP 200, RV-H2): 8.388,43 € sin IVA, 10.150 € con IVA, valor estimado 8.388,43 €; CPV 79340000 («Servicios de publicidad y de marketing»); adjudicado a NEXORA SOLUTIONS, S.L. (NIF B86065653), acuerdo 20/11/2026; publicación inicial 24/11/2026. **Acta de adjudicación** (`Resolucion adjudicacion.pdf`, 8 págs., GET HTTP 200 en ambos dominios, RV-H2; yo leí su texto): «Constituye el objeto del contrato la contratación de una empresa que administre, mantenga y actualice en la web corporativa del CACV y en la red social X la información institucional del CACV». El informe de necesidad sigue con HTTP 500 («java.lang.NullPointerException») en los dos dominios (RV-H2 a las 08:55; coincide con P-005) | Pliego técnico y alcance técnico (el acta dice «los trabajos a realizar son los descritos… en el pliego técnico», que no está publicado). El portal de transparencia del CACV (`cdacv.es/portal-transparencia/`, 200) no lista contratos; GVA Oberta no tiene registro del expediente. **Contradicción en el XML**: plazo de presentación 27/10/2026, anterior a la publicación | **Pasar a excluida**, motivo «comunicación y gestión de contenidos institucionales (CPV 79340000, acta de adjudicación); sin desarrollo declarado» (criterio D-011/D-015: servicio de gestión sin desarrollo). Reserva: sin el pliego técnico no se puede descartar trabajo técnico en la web. Alternativa: seguir en revisión con el motivo «alcance técnico no accesible (HTTP 500)» |
| **placsp-1143-21021735** FIIBAP CM 100/2026 | Revisión (`minor_contract`, `rectification_on_date`). Estado RES | **Yo verifiqué** en la página oficial (descargada por RV-H1, HTML): Anuncio de licitación 18/11/2026 12:22:42; «Rectificación de Anuncio de Licitación» y «Rectificación de Pliego» el 24/11/2026 09:21:12 y 09:22:11 (según RV-H1, el plazo pasó del 25/11 12:00 al 27/11/2026 12:00); **Adjudicación 27/11/2026 14:28:09 a FONCAD GROUP SL por 165,00 € sin IVA** (199,65 € con IVA; 1 oferta); presupuesto 225,00 € sin IVA / 272,25 € con IVA. Memoria (pág. 4, y RV-H1): «plataforma online» accesible desde la web corporativa, mantenimiento y soporte, asesoramiento jurídico anual y representante externo del sistema ante la AIPI | Los PCAP/PPT no están publicados como documentos descargables (la fila «Pliego» es un formulario). La memoria no dice si es licencia/SaaS o desarrollo a medida. Los dos ficheros locales son el mismo documento (SHA-256 idéntico) | **Pasar a excluida**: el objeto es el uso de una plataforma de canal interno de denuncias más asesoramiento jurídico, por 165 € (suscripción de producto + servicio jurídico, D-011); no hay desarrollo declarado. Confianza media: es inferencia (`ai_generated`), la memoria no usa la palabra «licencia». Alternativa: seguir en revisión con el motivo «no se puede determinar si es suscripción o desarrollo: faltan PCAP/PPT». Con 165 €, ni de lejos es un caso relevante para la prueba |
| **placsp-643-21025378** UME AM simuladores | Revisión (`ambiguous_amount`, `unverifiable`). Estado PUB, cierre 28/12/2026 10:00 | XML (`<updated>` 2026-11-29T12:41:46+01:00, entrada guardada por RV-H2): `TaxExclusiveAmount` = 0; `EstimatedOverallContractAmount` = **11.707.387,09 €** (yo lo comprobé). **Documentos: yo repetí la descarga de la primera URI del XML hoy a las 09:05:56 → HTTP 200, `application/pdf`, 2.042.251 B, `%PDF-`, SHA-1 en base64 `5WuNFtq6nwI4tcV6Og/aDlAtsa8=` idéntico al `DocumentHash` del XML.** PCAP (118 págs.) y PPT (73 págs.) leídos por RV-H2: PCAP «D. Presupuesto base de licitación del AM: No procede», «E. Valor estimado del AM: ver cláusula 7» (11.707.387,09 € en pcap línea 780); cl. 2.2: prestación principal = suministro (58,34 % del valor estimado; 41,66 % servicios incl. software a medida y mantenimiento); cl. 2.5 CPV principal 34150000; lote único (cl. 6); criterios 100 puntos (C1 40 juicio de valor, C2 50 precio unitario con fórmula, C3 10 garantía) | Umbral de baja anormal no leído (`not_specified` por RV-H2). No hay exigencia de fabricante o partner (`not_specified`) | **Pasar a excluida**, motivos `presupuesto_superior` (valor estimado 11,7 M€ ≫ 70.000 €; no hay presupuesto base) y suministro de equipos (objeto principal = suministro, CPV 34150000), D-011. Es la más firme de las cuatro |

**Nota sobre IHOBE (ai_generated):** si el usuario entiende que D-011 solo aplica a «ser partner» como requisito de empresa, hay que preguntarlo, porque cambia la clasificación. El texto exacto está citado arriba.

### 2.1 Cambios de datos o de código que lo aplicarían (no aplicados)

- **Clasificación**: añadir/ajustar el juicio `fits: "no"` con `exclusion_reason` (p. ej. `licencias_sin_servicios`, `presupuesto_superior`, `no_tic`) en el `classification.json` de la fecha de cada expediente y volver a ejecutar `export`, `audit` y `merge` (el agente principal; no he comprobado el nombre exacto de las razones admitidas en `src/lib/schema.ts`). En `tenders.json` el expediente saldría de `review` y pasaría a excluidas.
- **UME**: antes, reintentar `download-documents` para `placsp-643-21025378` (los 2 PDF ya responden 200) y `analyze` solo si el usuario quisiera ver el análisis; para la exclusión por valor estimado basta el XML.
- **CACV**: añadir al índice de documentos el anuncio de licitación y el acta de adjudicación (descargables con GET 200 en ambos dominios; RV-H2) y quitar de «incidencias» lo que ya no esté roto. El del informe de necesidad (HTTP 500) se mantiene como P-005.
- **IHOBE**: `export.ts` deja como `not_available` datos que la Carátula sí trae (importe con IVA 30.492 €, criterios 60/40, fórmula, valor estimado 75.600 €). Si se excluye, no hace falta; si el usuario eligiera la otra lectura, habría que añadir la Carátula como documento y rehacer el análisis (RV-H1 §3).
- **Regla de fecha** (RV-H1, discrepancia): IHOBE (02/11) y FIIBAP (18/11) tienen publicación inicial distinta de la fecha en la que entraron por rectificación. SPEC §6 las manda a revisión y `scraper/scrape.ts` línea 8 las admite; CLAUDE.md §4 dice que la fecha que cuenta es la inicial. Hay que decidir si estas rectificaciones deben ir a «revisión» o a «rectificaciones» separadas (no tiene que ver con mis propuestas de exclusión).

### 2.2 Recuentos de 25–27/11 (solo contar; RV-H4, `count` = `items.length` en los 6 ficheros)

| Fecha | `scrape-review.json` | `scrape-candidates.json` | `generated_at` / `run_id` |
|---|---|---|---|
| 25/11/2026 | 13 (643: 4, 1044: 9) | 35 (643: 23, 1044: 12) | 2026-11-30T03:20:44Z, run 2 |
| 26/11/2026 | 13 (643: 3, 1044: 10) | 33 (643: 26, 1044: 7) | 2026-11-30T04:34:02Z, run 5 |
| 27/11/2026 | 21 (643: 10, 1044: 7, 1143: 4) | 32 (643: 27, 1044: 5) | 2026-11-30T05:21:08Z, run 8 |
| **Total** | **47** | **100** | |

Yo repetí la lectura de las tres parejas de ficheros con `node` (mismos números). Esas fechas siguen a la espera de la IA del cron.

---

## 3. Fuentes nuevas o pendientes

| Fuente | URL verificada | Formato | Acceso | Cobertura | Qué aporta frente a 643/1044/1143 (prueba 24/11) | Recomendación |
|---|---|---|---|---|---|---|
| **Navarra: `anuncios-licitaciones`** | Ficha `https://datosabiertos.navarra.es/dataset/anuncios-licitaciones` (200); CSV `https://datosabiertos.navarra.es/datastore/dump/dda1af7c-0dcd-4992-9852-ded6b1e7625d?format=csv&bom=True` (200, 977.175 B, RV-H3) | CSV UTF-8 con BOM, decimal con coma, 17 columnas | Público; GET con User-Agent de navegador | 1.791 registros: 1.784 de 2026, 5 de 2025, 2 de 2023; la ficha dice «desde 01-01-2026 hasta 28-11-2026» (SOURCES decía 27-11), el CSV llega al 29/11: `contradictory`. El recurso HTML da 503 | **24/11: 4 registros (`_id` 656, 657, 766, 1354), 4 de 4 están en 1044** (cruce por órgano, título e importe; yo recompuse el filtro por fecha en el CSV y vi los 4, todos de obras, plantas, bar y parque infantil: 0 TIC). Noviembre: 130 de 134 casan por importe con 643/1044/1143 (cruce por importe, no por identificador); 3 sin pareja son del 29/11 (posteriores al ZIP) y 1 (`_id` 940, 03/11, 1.009.905 €) queda `pending_review`. `PrecioLicitacion` = importe sin IVA | **Solo contraste** |
| Galicia dataset 0288 | `https://abertos.xunta.gal/catalogo/-/dataset/0288/ultimos-dias-de-presentacion-de-ofertas` (200, HTML) | HTML, no RSS | Público | Plazos abiertos; la ruta RSS de R2 da 404 y la variante `/rss` devuelve HTML | Nada | **Descartar** (el RSS no se reproduce) |
| Euskadi (`opendata.euskadi.eus`) | Home 200; buscador `…/catalogo/-/busqueda/?q=licitaciones` **403** aun con User-Agent de navegador; catálogo `ds_contrataciones` 200 pero dinámico (JavaScript) | HTML dinámico | Público con UA de navegador | No se localizó dataset de licitaciones | Euskadi ya llega por 1044 (36 el 24/11 según SOURCES §5) | **No verificado**; no incorporar sin lista de datasets |
| Comunitat Valenciana (GVA Oberta) | `https://dadesobertes.gva.es/va/dataset/eco-gvo-contratos-2026` (200) | HTML (ficha) | Público | «Contratos inscritos en el Registro Oficial de Contratos 2026»: es un registro posterior, no anuncios | Nada para licitaciones. Las licitaciones CV van por 643 | **Descartar** |
| Madrid (Comunidad) | `https://datos.comunidad.madrid/dataset/?q=licitaciones` (200, 6 conjuntos) | HTML | Público | Solo estadística | Nada (Madrid ya está en 1044) | **Descartar** |
| Andalucía | `https://www.juntadeandalucia.es/datosabiertos/portal/catalogo.html?q=licitaciones` (200) | HTML | Público | «Licitaciones publicadas» solo 2019–2023 | Nada (1044 ya cubre Andalucía) | **Descartar** |
| Canarias, Aragón, Castilla y León, Madrid ayto. | portales raíz 200; buscadores 404/400 o cargan por JavaScript | HTML | Público | Sin lista verificable | No verificado | **No verificado** |
| `datos.gob.es` | `https://datos.gob.es/es/catalogo?q=licitaciones` (200 pero desafío Incapsula, 212 B); API 400 | — | **Bloqueado** a curl y WebFetch | — | No verificado | **No verificado** |
| Plataformas propias (RV-H3 §6) | En el ZIP de 643 de noviembre, las 57.459 `BuyerProfileURIID` y 603.605 `cbc:URI` apuntan todas a `contrataciondelestado.es`; en 1044 solo aparecen las 7 plataformas ya conocidas | — | — | — | Ningún perfil de 643 apunta fuera de PLACSP. No se buscaron plataformas de terceros (Vortal, Licitae…) | **Pendiente**; la obligación legal está en art. 347 y art. 63 (§4) |
| Cataluña `ybgg-dgi6` | `https://analisi.transparenciacatalunya.cat/d/ybgg-dgi6` (200) | JSON/CSV (Socrata) | Público | Ya verificado el 29/11 (117 de 120 en 1044) | Solo reconfirmada la ficha | **Solo contraste** (sin cambios) |
| Cellar / DOUE | `http://publications.europa.eu/resource/cellar/ed53995b-afac-11f0-b37f-01aa75ed71a1.0007.03/DOC_1` (200, `application/xhtml+xml`; yo lo repetí a las 09:2x) | XHTML | Público | Reg. Delegado (UE) 2025/2152 | Cifras literales de umbrales (ver §4). `eur-lex.europa.eu` responde **HTTP 202 con cuerpo vacío** a curl en todas las URL probadas (RV-H4) | **Incorporar como referencia** |
| BOE consolidado (LCSP) | `https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/BOE-A-2017-12902` (200, 2.238.725 B; `fecha_actualizacion` 20261127T091439Z; yo lo repetí) | XML | Público; User-Agent de navegador | Texto consolidado de la Ley 9/2017 | Referencia legal (ver §4). Los endpoints por bloque `/texto/bloque/a159` devuelven 404: hay que bajar el XML entero | **Incorporar como referencia** |

**Conclusión de la tarea B (`ai_generated`):** no hay una fuente pública nueva que aumente la cobertura de 643/1044/1143 para el 24/11 que yo haya podido verificar. Navarra sirve para contrastar. Lo que sigue sin comprobarse y se mantiene como limitación son Euskadi (buscador 403), Canarias, Aragón, Castilla y León, `datos.gob.es` y las plataformas de terceros. No se declara cobertura completa.

### 3.1 Entradas propuestas para `SOURCES.md` (texto para pegar)

Fila de la tabla de la §2 (sustituye a la de Navarra) y apartado nuevo de la §6.4:

```
| Navarra: `anuncios-licitaciones` | `https://datosabiertos.navarra.es/dataset/anuncios-licitaciones`; CSV `https://datosabiertos.navarra.es/datastore/dump/dda1af7c-0dcd-4992-9852-ded6b1e7625d?format=csv&bom=True` | CSV (UTF-8 con BOM, decimal con coma, 17 columnas) | Público; GET con User-Agent de navegador (recurso HTML: 503) | 1.791 registros (1.784 de 2026); ficha: «desde 01-01-2026 hasta 28-11-2026»; el CSV llega al 29/11 y trae 7 registros de 2023/2025 | Diaria (declarada) | Redundante con 1044. 24/11: 4 registros, 4 de 4 en 1044 (órgano, título e importe), 0 TIC. `PrecioLicitacion` = importe sin IVA. Noviembre: 130 de 134 casan por importe con 643/1044/1143 | 2026-11-30 (RV-H3, RV-S) | **contraste** |
```

```
### 6.4 bis Revisión del 30/11 de otras fuentes autonómicas (RV-H3)
- Galicia 0288: no es RSS reproducible (la ruta `acceso-aos-datos.rss` da 404; `/rss` devuelve HTML). Descartada.
- Comunitat Valenciana (`dadesobertes.gva.es`): el conjunto «2026» es el registro de contratos inscritos, no anuncios. Descartada para licitaciones.
- Madrid (`datos.comunidad.madrid`): solo estadística. Descartada. Andalucía: «Licitaciones publicadas» solo de 2019 a 2023. Descartada.
- Euskadi: el buscador de `opendata.euskadi.eus` sigue dando 403 aun con User-Agent de navegador; el catálogo carga por JavaScript. No verificado.
- Canarias, Aragón, Castilla y León: sin lista verificable de datasets. `datos.gob.es`: bloqueado por Incapsula a curl y WebFetch. No verificados.
- En 643 de noviembre, todos los `BuyerProfileURIID` y `cbc:URI` apuntan a `contrataciondelestado.es`. No se comprobaron plataformas de terceros.
```

Cambio en la §6.2 (umbrales UE): «Verificados el 30/11/2026 en el DOUE: Reglamento Delegado (UE) 2025/2152 (adoptado el 22/10/2025, aplicable desde el 01/01/2026): Directiva 2014/24/UE, art. 4: obras 5.404.000 € (antes 5.538.000), suministros y servicios de la Administración central 140.000 € (antes 143.000), resto 216.000 € (antes 221.000); art. 13: 5.404.000 y 216.000. Servicios sociales 750.000 € no modificado. Concesiones: Reg. 2025/2151; sectores especiales: Reg. 2025/2150 (RV-H4). España: Orden HAC/1517/2025 (BOE 26/12/2025).» Y quitar de la §10 «Umbrales europeos 2026-2027».

---

## 4. Referencia legal verificada (LCSP, BOE consolidado)

Fuente única de las citas: XML consolidado `https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/BOE-A-2017-12902` (GET 200, 30/11/2026; `fecha_actualizacion` 20261127T091439Z). La versión HTML (`https://www.boe.es/buscar/act.php?id=BOE-A-2017-12902`) dice «Última actualización publicada el 21/11/2026»: discrepancia sin resolver (`pending_review`). RV-H4 comprobó 53 citas literales por búsqueda exacta en el XML; yo repetí la del art. 159. Anclas: `#a6-5` (art. 63), `#a1-30` (118), `#a1-47` (135), `#a1-57` (145), `#a1-58` (146), `#a1-61` (149), `#a1-68` (156), `#a1-69` (157), `#a1-71` (159), tomadas del propio HTML por RV-H4. La tabla completa con las 53 citas está en `docs/agent-reports/RV-H4.md` §1.2.

| Art. / apdo. | Cita literal breve | Para qué sirve en la prueba (`ai_generated`) |
|---|---|---|
| 63.4 | «La publicación de la información relativa a los contratos menores deberá realizarse al menos trimestralmente.» | Explica por qué el feed 1143 trae menores ya resueltos y casi sin anuncio de licitación |
| 118.1 | «Se consideran contratos menores los contratos de valor estimado inferior a 40.000 euros, cuando se trate de contratos de obras, o a 15.000 euros, cuando se trate de contratos de suministro o de servicios» | Un menor TIC solo puede llegar a 15.000 €; así se acota el «menores» |
| 135.1 | «El anuncio de licitación … se publicará en el perfil de contratante.» | La fecha de publicación inicial es la del anuncio en el perfil (SPEC §6) |
| 145.2 / 146.2 | «Los criterios cualitativos deberán ir acompañados de un criterio relacionado con los costes» / «se dará preponderancia a aquellos que hagan referencia a características del objeto del contrato que puedan valorarse mediante cifras o porcentajes obtenidos a través de la mera aplicación de las fórmulas establecidas en los pliegos.» | Bloque Baremo: separar criterios por fórmula y por juicio de valor |
| 146.3 | «deberá precisarse en el pliego … la ponderación relativa atribuida a cada uno de los criterios de valoración» | Los puntos y el total salen del pliego; el total no tiene por qué ser 100 |
| 149.2 | «debiendo contemplarse en los pliegos, a estos efectos, los parámetros objetivos que deberán permitir identificar los casos en que una oferta se considere anormal.» | Bloque baja temeraria: el umbral lo fija cada pliego (el IHOBE remite a los párrafos 3 y 4 del 149) |
| 149.4 | «deberá requerir al licitador o licitadores … para que justifiquen y desglosen razonada y detalladamente el bajo nivel de los precios» | Procedimiento tras la baja anormal |
| 156.2 / 156.6 | «el plazo de presentación de proposiciones no será inferior a treinta y cinco días» / «no será inferior a quince días, contados desde el día siguiente al de la publicación del anuncio de licitación del contrato en el perfil de contratante» | Bloque Cierre: plazos mínimos del abierto (35 armonizado, 15 no armonizado) |
| **159.1.a** (vigente desde 01/01/2022) | «…que su valor estimado sea inferior a las cantidades establecidas en los artículos 21.1, letra a), y 22.1, letra a), de esta Ley, respectivamente, o a sus correspondientes actualizaciones.» | **Corrige el encargo**: los 100.000 € de suministros/servicios solo valían hasta el 31/12/2020 |
| **159.6** | «En contratos de obras de valor estimado inferior a 80.000 euros, y en contratos de suministros y de servicios de valor estimado inferior a 60.000 euros, excepto los que tengan por objeto prestaciones de carácter intelectual …, el procedimiento abierto simplificado podrá seguir la siguiente tramitación: a) El plazo para la presentación de proposiciones no podrá ser inferior a diez días hábiles…» | Abierto simplificado sumario (el «abreviado» del código 14 de PLACSP): 60.000 € en servicios TIC, plazo mínimo 10 días hábiles, por lo que cabe en < 70.000 € |
| 159.3 | «El plazo para la presentación de proposiciones no podrá ser inferior a quince días» | Plazo del simplificado ordinario |
| 347 | RV-H4 tiene las citas (tabla §1.2 de su informe) | Publicación en PLACSP y agregación: justifica 1044 |

Umbrales europeos (DOUE, yo repetí la lectura de las cifras): en el artículo 1 del Reglamento Delegado (UE) 2025/2152, «En el artículo 4 … a) en la letra a), «5 538 000 EUR» se sustituye por «5 404 000 EUR»; b) en la letra b), «143 000 EUR» se sustituye por «140 000 EUR»; c) en la letra c), «221 000 EUR» se sustituye por «216 000 EUR»» y en el artículo 13 las letras a) y b) cambian 5.538.000 → 5.404.000 y 221.000 → 216.000. Fuente: Cellar `http://publications.europa.eu/resource/cellar/ed53995b-afac-11f0-b37f-01aa75ed71a1.0007.03/DOC_1` (HTTP 200). Orden HAC/1517/2025 (BOE-A-2025-26605, `https://www.boe.es/buscar/doc.php?id=BOE-A-2025-26605`, 200; RV-H4) lo traslada a la LCSP desde el 01/01/2026.

---

## 5. Lo que no se pudo verificar

- El informe de necesidad del CACV (HTTP 500 en origen, también en el otro dominio). El pliego técnico del CACV no está publicado.
- PCAP/PPT del FIIBAP (no son descargables). Acta de resolución del FIIBAP y anexos del IHOBE: no descargados por RV-H1 (no afectan a las preguntas).
- Que Euskadi, Canarias, Aragón, Castilla y León, `datos.gob.es` o plataformas de terceros no publiquen nada que no esté en PLACSP. Bloqueos y buscadores dinámicos.
- Navarra: el `_id` 940 (03/11/2026, 1.009.905 €) no casa con PLACSP (`pending_review`); el cruce de Navarra por importe no prueba identidad. Ficha y CSV discrepan en la cobertura.
- Ley: la discrepancia de fecha de actualización del BOE (HTML 21/11 frente a XML 27/11); art. 149.2.a (remisión reglamentaria); el Reglamento (UE) 2025/2487 citado por la Orden HAC/1517/2025 (no abierto). `eur-lex.europa.eu` no responde a curl (HTTP 202 vacío).
- Que NEXORA SOLUTIONS (adjudicataria CACV) sea la misma empresa que figura en el pie de la web del CACV («Desenrotllat per Nexora»): `pending_review`, no prueba el alcance del contrato.
- Los códigos `DOC_CD` y `DOC_CAN_ADJ` como catálogo (solo se usaron por fecha).

---

## 6. Qué hizo cada uno

- **RV-S (yo)**: leí CLAUDE.md, SOURCES.md, PROGRESS.md (D-004/006/011/014/015/016/021, P-005) y los 4 expedientes de `tenders.json`; reparto de archivos; lancé los 4 Haiku; verifiqué y redacté este informe. Conté los 6 JSON de 25–27/11.
- **RV-H1**: IHOBE y FIIBAP (ZIP en caché, páginas oficiales, histórico, Carátula, memoria). **RV-H2**: CACV y UME (XML, documentos, páginas oficiales, otras fuentes del CACV). **RV-H3**: Navarra y el resto de datos abiertos autonómicos, `datos.gob.es`, plataformas propias. **RV-H4**: LCSP, umbrales europeos y recuentos.
- **Comprobaciones que repetí yo**:
  1. IHOBE: leí la Carátula de RV-H1 con PyMuPDF (SHA-256 igual al informe) y comprobé la cita del partner (pág. 4), el valor estimado 75.600 €, el precio de 25.200 € + IVA y la fórmula del precio (pág. 9).
  2. FIIBAP: leí el HTML de la página oficial guardado por RV-H1: histórico (18/11 12:22:42; rectificaciones 24/11 09:21:12 y 09:22:11; adjudicación 27/11 14:28:09) e importe adjudicado 165,00 €.
  3. CACV: leí el texto del acta de adjudicación guardada por RV-H2 (objeto «administre, mantenga y actualice …») y la cabecera HTTP 200.
  4. UME: **nueva descarga hoy 09:05:56**, primera URI del XML → HTTP 200, `application/pdf`, 2.042.251 B; SHA-1 base64 `5WuNFtq6nwI4tcV6Og/aDlAtsa8=` presente en el `DocumentHash` del XML; `EstimatedOverallContractAmount` 11707387.09 y `TaxExclusiveAmount` 0 en el XML; «Presupuesto base de licitación del AM: No procede» en el texto del PCAP.
  5. Navarra: abrí el CSV de RV-H3 (1.791 registros), filtré el 24/11 (4 registros) y comprobé que los títulos aparecen en `scrape-discarded.json` del 24/11 (p. ej. Artajona, Tudela).
  6. LCSP: descargué yo el XML consolidado del BOE (GET 200, `fecha_actualizacion` 20261127T091439Z), localicé el art. 159 y comprobé que la última versión (BOE-A-2021-21653, vigente 01/01/2022) remite a los arts. 21.1.a) y 22.1.a) y fija 80.000 € (obras) y 60.000 € (suministros y servicios) en el apartado 6.
  7. DOUE: descargué yo el Reglamento 2025/2152 desde Cellar (HTTP 200) y comprobé las tres sustituciones de cifras.
  8. Recuentos: releí los seis JSON con `node` (13/35, 13/33, 21/32).
- **No repetí**: el desglose por `review_flags` de RV-H4, los cruces de Navarra por importe de noviembre, las visitas a Galicia/GVA/Madrid/Andalucía/Euskadi/Canarias/Aragón/CyL/`datos.gob.es` y las otras 51 citas legales. Se dan por la palabra de los Haiku (marcadas por ellos como `verified` o `not_available`).
- Observación metodológica: dos de los cuatro Haiku (RV-H2, RV-H4) detectaron datos del encargo o del pipeline desfasados (importes del art. 159; documentos de la UME que ya se descargan); lo reflejo arriba como correcciones.
