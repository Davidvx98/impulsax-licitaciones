# F10 · Auditoría documental independiente (datos)

Fecha: 2026-11-29. Supervisor: F10-S (Sonnet 5.5). Ejecutores: cinco Haiku 5.5 high (H1 a H5, más H5b que terminó los enlaces porque H5 se cortó). Informes de los Haiku: `docs/agent-reports/F10-H1-reus.md`, `F10-H2-clubs-lectura.md`, `F10-H3-revision.md`, `F10-H4-falsos-negativos.md`, `F10-H5-enlaces.md`.
No se ha modificado nada del proyecto salvo estos informes `F10-*.md`. No se ha ejecutado ningún `npm run`. Los scripts temporales están en `C:\Users\lPent\AppData\Local\Temp\claude\dae05d87f38acd3d\7d499258-23cd-4911-a665-507a36f296ad\scratchpad\f10\`.

## 1. Resumen

| Bloque | Elementos | OK | Discrepancia (según Haiku) | No comprobable |
|---|---|---|---|---|
| H1 · Reus (campos de la ficha) | 96 filas | 84 | 2 | 10 |
| H2 · Clubs de lectura (campos) | 77 filas | 72 | 3 | 2 |
| H3 · 5 en revisión (campos y flags) | 5 fichas, 105 filas | 87 | 6 | 4 |
| H4 · Falsos negativos | 36 exclusiones + 788 descartes | ver §4 | 2 posibles FN + 1 dudosa | Parte B solo con título, CPV e importe |
| H5 · Enlaces | 27 URL | 18 | 0 rotos | 3 no comprobables + 6 dudosas |

Resultado de mi verificación sobre las discrepancias de los Haiku (las 13 reportadas en H1, H2 y H3, más las de H4):

- **Confirmadas: 9.** Ninguna invalida un dato numérico (importes, puntos, fórmula, baja temeraria, cierre): todo eso coincide con los documentos. Los problemas confirmados son de etiquetado, de consistencia de la verificación y de avisos que faltan (§2.2 y §3.1).
- **Descartada como falso positivo: 1** (H3 D1, nota de IHOBE sobre el APARTADO L).
- **Matizadas: 3** (H3 D2/D3, fechas DOUE frente a perfil, que el pipeline ya anotaba; H1 D1 y H2 D1 se confirman pero son leves).

Citas (comprobación propia, script en el scratchpad, `q.js`): de las 343 citas con `doc_id` + `page` + `quote` de las 7 fichas, 339 aparecen literalmente (tras normalizar espacios) en la página indicada. Las 4 que no, son todas de `placsp-1143-21021735` (texto de columnas intercalado en la p. 4). Reus 119/119, clubs 120/120, IHOBE 68/68. Los enlaces `#page=N` apuntan por tanto a la página correcta.

Cobertura de mi comprobación manual de los OK de H1 y H2: reverifiqué directamente por mi cuenta unas 30 filas de las 156 OK (≈19 % por filas; no llego al 30 % por filas). Lo compensa que el 100 % de las citas (que respaldan la inmensa mayoría de las filas con dato) se ha rehecho con mi propio script, y que las filas de mayor riesgo (presupuestos, fórmula, baja temeraria, cierre, fecha, suma de puntos) están todas reverificadas contra el XML original del ZIP y contra el texto o el PDF renderizado. El detalle está en §2.1.

## 2. Fichas seleccionadas

### 2.1 Campos verificados (por mí, contra la fuente)

XML = entrada ATOM extraída de `data/raw/placsp/<feed>/zip/*.zip`.

| Ficha | Campo | Valor en la ficha | Resultado | Evidencia |
|---|---|---|---|---|
| Reus | Publicación inicial | 2026-11-24 | OK | XML `IssueDate` 2026-11-24 (Perfil); `scrape-candidates.json` `initial` 2026-11-24 (`<updated>` es 2026-11-24T14:03, no se usó) |
| Reus | Presupuesto sin IVA | 28.181,76 | OK | XML `TaxExclusiveAmount` 28181.76; PCAP p. 5 «Durada inicial (1 any i 6 mesos) 28.181,76€» |
| Reus | Con IVA | 34.099,93 | OK | PCAP p. 5 «El pressupost base de licitació total és de 34.099,93€, IVA inclòs» |
| Reus | Valor estimado | 33.818,11 | OK | XML `EstimatedOverallContractAmount` 33818.11; PCAP p. 5 B2 |
| Reus | IVA 21 % (`pending_review`) | 21 | NO_COMPROBABLE | «21 %» no aparece en el PCAP (0 coincidencias); es aritmético (34.099,93 / 28.181,76 = 1,21). La ficha ya lo marca `pending_review` y `computed` |
| Reus | Duración | 18 meses | OK | PCAP p. 9 «La durada del contracte és d'un any i sis mesos» |
| Reus | Suma de criterios | 67 + 13 + 20 = 100 | OK | PCAP p. 13 «CRITERIS AUTOMÀTICS (FINS A 100 PUNTS)»; máximos 18.798,50 + 3.759,70 + 5.623,56 = 28.181,76 |
| Reus | Fórmula económica literal | `Pi = Pmax * (IMax – Ov ) / (IMax – Om)` | OK | PCAP p. 13, idéntica (guion largo U+2013 incluido) |
| Reus | Baja anormal | 4 supuestos (1, 2, 3, 4+ licitadores) | OK | PCAP p. 15 apartado I (texto íntegro coincide con `pliego_text`) |
| Reus | Cierre | 2026-12-09 23:59 +01:00 | OK (fecha y hora); zona NO_COMPROBABLE | XML `EndDate` 2026-12-09, `EndTime` 23:59:00. El XML no da zona; `Europe/Madrid` viene de SOURCES.md |
| Reus | Solvencia económica y técnica | seguro, volumen 1,5x, 3 entidades | OK | PCAP p. 10 |
| Reus | Garantías | no se exigen | OK | PCAP p. 15 apartados K y L |
| Reus | Tipo de contrato | «Suministros» | DISCREPANCIA leve (confirmada) | PCAP p. 4 «És un contracte mixt de subministraments i serveis a l'empara de l'article 18 de la Llei 9/2017»; XML `MixContractIndicator` = true. La ficha no menciona «mixto» en ningún texto |
| Reus | Check «Hash de los documentos» | `passed: true`, «0 coinciden, 0 no coinciden» | DISCREPANCIA (confirmada) | `documents.json`: `hash_check: "absent"` y `xml_hash: null` para los dos documentos de Reus. No se comparó ningún hash, pero el check consta como superado |
| Clubs | Publicación inicial | 2026-11-24 | OK | XML `IssueDate` 2026-11-24 |
| Clubs | Presupuesto sin IVA / con IVA / estimado | 28.820,96 / 34.873,36 / 57.641,92 | OK | XML `TaxExclusiveAmount` 28820.96, `TotalAmount` 34873.36, `EstimatedOverallContractAmount` 57641.92 |
| Clubs | Duración y prórroga | 24 meses; prórroga hasta 24 (máx. 4 años) | OK | PCAP p. 39 «Plazo Total: 24 meses… Prórroga: Podrá prorrogarse hasta 24 meses…» |
| Clubs | Criterios y suma | 35 + 20 + 15 + 30 = 100 | OK | PCAP p. 40 «Hasta 35 puntos», p. 41 «Hasta 65 puntos», 20 (p. 41), 15 y 30 (p. 42). El pliego **no escribe el total 100**; la ficha lo marca `pending_review` (correcto) |
| Clubs | Fórmula económica | `Y = M x X/K` | OK | Página 41 renderizada por mí con PyMuPDF: la fórmula es una imagen, `Y = M x X/K`, con M = 35, X descuento sobre PBL sin IVA, K mayor descuento |
| Clubs | Baja anormal | 25 / 20 / 10 puntos, 5 días hábiles | OK | PCAP p. 44 (texto literal coincide) |
| Clubs | Cierre | 2026-12-11 23:59 +01:00 | OK (fecha y hora); zona NO_COMPROBABLE | XML `EndDate` 2026-12-11, `EndTime` 23:59:00 |
| Clubs | Procedimiento | «Abierto simplificado abreviado» (código 14) | DISCREPANCIA leve (confirmada) | El PCAP dice «abierto simplificado sumario» (62 cabeceras «SUMINISTRO: ABIERTO SIMPLIFICADO SUMARIO SIN LOTES», más p. 10 y p. 39). «Abreviado» no aparece en ningún documento del expediente. El código 14 sí coincide con el XML; la etiqueta «abreviado» sale del catálogo de PLACSP (no lo pude comprobar en local) |
| Clubs | `verification.checks[1]` y `level` | `passed: true` con detalle «uncertain»; `fully_verified` | DISCREPANCIA (confirmada) | `classification.json` y `ai/classification/placsp-643-21009879.json` siguen en `fits: uncertain`, mientras `PROGRESS.md` la da por `yes`. Ver §6 |
| Clubs | `review_flags` | `[]` | DISCREPANCIA (confirmada, consecuencia de la anterior) | El encaje sigue `uncertain` en los datos y la ficha está como seleccionada sin aviso |
| Ambas | Citas | 119/119 y 120/120 literales | OK | `q.js`, comprobación propia |
| Ambas | Documentos (url oficial, sha256, páginas) | coinciden con `documents.json` | OK según H1 y H2 (Reus 63 y 47 págs.; clubs 60 y 14 págs.; los 3 `.bin` son PDF de 2 págs.). Muestreo mío: GET de la URL oficial del PCAP de Reus devuelve `200 application/pdf` y el sha256 de la ficha coincide con el de `documents.json` (no recalculé el sha256 del archivo local de Reus) |

Resto de filas de H1 y H2 (OK) no reverificadas una a una por mí: título, órgano, CPV, NUTS, lugar de presentación, textos de objeto, subcriterios y tramos, dificultad (solo aritmética). Las confío a los Haiku con las citas comprobadas por mí al 100 %.

No comprobables (ambas fichas): zona horaria `Europe/Madrid` (no está en el XML ni en el pliego); `autonomous_community` (derivada de NUTS); categorías (taxonomía interna); `difficulty` (valoración de IA, bien marcada `ai_generated`); `verification.checks[1]`, `[6]` y `audited_at` (registros de otras auditorías).

### 2.2 Discrepancias confirmadas en las seleccionadas

| Id | Ficha | Qué | Gravedad |
|---|---|---|---|
| S-1 | Reus | Check de hash `passed: true` sin haber comparado nada (`hash_check: absent`). Sostiene en parte el nivel `fully_verified`. | Media: el check dice algo que no se hizo |
| S-2 | Clubs | El check «Revisión semántica verificada por el supervisor» pasa con detalle «uncertain»; `classification.json` sigue en `uncertain`; `review_flags` vacío; nivel `fully_verified`. | Media: contradicción interna |
| S-3 | Reus | Tipo de contrato «Suministros» omite que el contrato es mixto (suministro y servicios, art. 18 LCSP; XML `MixContractIndicator = true`). El código 1 sí coincide con el XML. | Baja |
| S-4 | Clubs | Etiqueta de procedimiento «abreviado» frente a «sumario» del pliego. | Baja |
| S-5 | Reus | Cita `money.budget_without_tax.sources[1]` (fila de tabla reconstruida en PCAP p. 5) no sale literal en una re-extracción PyMuPDF del PDF (sí en el texto almacenado). Los tres importes están en esa página. | Informativa |

Observaciones sin DISCREPANCIA: (a) `deadline_iso` consta `verified` con zona deducida de SOURCES.md, el XML da la hora sin zona; (b) en Reus, `vat_amount` y `vat_rate` están en `pending_review` y `review_flags` queda vacío; (c) en clubs, el pliego se contradice sobre el tipo de contrato (cabecera «SUMINISTRO», pero «contrato de servicios» en p. 50 y en PPT p. 6) y el órgano de contratación que firma el PCAP (p. 36, Director General, DIR3 LA0000826) no es el del XML que usa la ficha (según H2, no reverificado por mí); (d) el PCAP de Reus tiene un redondeo de 0,01 € en la p. 5 (22.746,19 + 4.549,24 = 27.295,43, el pliego dice 27.295,42), irrelevante para la ficha; (e) la ficha de Reus no cita nada para `publication_date_initial` (el dato es correcto según el XML).

## 3. Los 5 en revisión

Los motivos de revisión son ciertos en las cinco y no falta ningún flag comprobable (confirmado con los XML; H3 y yo coincidimos).

| Ficha | Flags | ¿Cierto? | Evidencia (XML o registro) |
|---|---|---|---|
| `placsp-1044-20825532` (IHOBE, 1952) | `rectification_on_date` | Sí | `scrape-review.json`: publicación inicial 2026-11-02; rectificaciones 11-16, 11-18, 11-24, 11-25 y 11-27. El XML de la primera versión tiene cierre 2026-11-16 (la ficha recoge la versión vigente; no la reverifiqué). Importe 25.200 € sin IVA |
| `placsp-1044-20997798` (AMTEGA, PcPG/2026/829643) | `unverifiable` | Sí | XML: `TaxExclusiveAmount` 319.730,40 > 70.000; hay un lote sin importe; sin documentos descargados |
| `placsp-1044-20997799` (SERGAS, PcPG/2026/829642) | `unverifiable` | Sí | Mismo patrón; 644.151,11 € |
| `placsp-1143-21000568` (CMENOR/2026/CONSE/024) | `minor_contract`, `unverifiable` | Sí | XML `ProcedureCode` 6 (menor); 8.388,43 € sin IVA; su único documento da HTTP 500 en origen (P-005) |
| `placsp-1143-21021735` (FIIBAP, CM 100/2026) | `minor_contract`, `rectification_on_date` | Sí | `ProcedureCode` 6; publicación 2026-11-18 y rectificación 2026-11-24 |

### 3.1 Hallazgos sobre las fichas en revisión

| Id | Ficha | Hallazgo | Estado de mi verificación |
|---|---|---|---|
| R-1 | 21000568 | El plazo de presentación del XML es **2026-10-27 12:59**, anterior a la publicación (2026-11-24). La ficha lo copia correctamente, pero es imposible en el calendario y no está marcado. | Confirmado en el XML (`EndDate` 2026-10-27, `IssueDate` 2026-11-24) |
| R-2 | 21021735 | Los dos «documentos» (`legal-fe81708154` tipo PCAP y `technical-693b31f282` tipo PPT) son **el mismo archivo** (sha256 `a23ef27f787d737a6907ba82f2ae3a05fd905f208d753f7611e289f7bda8da0f`, 306.611 bytes): «01 Memoria Justificativa CM_100_2026_Canal de denuncias», 5 págs. No hay pliegos. Los checks «PCAP descargado» y «PPT descargado» son inexactos. | Confirmado con `sha256sum` y con `documents.json`; H5 lo vio también por separado |
| R-3 | 21021735 | 4 citas de la p. 4 no son literales porque el texto extraído intercala otra columna (`money.payment_method`, `money.billing_milestones`, `criteria.items[0].subcriteria[0]`, `difficulty.factors[1]`). El contenido de la cita es correcto. | Confirmado con mi script; no he abierto el PDF para ver el diseño |
| R-4 | 20997798 y 20997799 | La entrada DOC_CN trae «Perfil del contratante» 2026-11-24 y «DOUE» 2026-11-23. La ficha usa 2026-11-24. | Confirmado en el XML. **No es un error del pipeline:** `scrape-review.json` ya lo anota («La fecha del perfil… y la de otro medio… no coinciden») y la ficha cae en revisión por el importe de los lotes. Decisión de criterio del agente principal (§6) |
| R-5 | 20825532, 20997799, 21021735 | Check «Revisión semántica verificada por el supervisor» con `passed: true` aunque el detalle dice `uncertain` (en 3 de las 5); `fully_verified` en 20825532 y 21021735 con campos `not_available` o `pending_review`. | H3 N1 y N2; confirmo el patrón visto en clubs de lectura |
| R-6 | CM 83/2026 (id 20952608) | Posible duplicado de CM 100/2026: mismo órgano (FIIBAP), mismo importe 225 €. | Existe en `contratosMenoresPerfilesContratantes_20261119_030625_1.atom` con 225 € (verificado); la coincidencia de título y estado no la he reverificado. Fuera del alcance de las fichas |

Descartado (falso positivo del Haiku):

- **H3 D1** (IHOBE): H3 afirmaba que la nota «los criterios… figuran en el APARTADO "L" de la Carátula» no tenía base. **Falso.** PCAP p. 8, cláusula 10: «Los criterios básicos de valoración de las ofertas serán los recogidos en el APARTADO "L" de la Carátula». La nota de la ficha es correcta; que la Carátula no esté disponible lo refleja el `not_available`.

## 4. Falsos negativos

### 4.1 Parte A · 36 exclusiones semánticas (`discarded.json › semantic_exclusions`)

H4: 31 correctas dentro de umbral, 2 correctas por estar fuera de umbral (placsp-1044-20934686 y placsp-643-21009612, ≥ 70.000 € sin IVA), 1 dudosa y 2 posibles falsos negativos. Reviso las tres dudosas con la fuente:

| Key | Objeto | Motivo del pipeline | Mi veredicto |
|---|---|---|---|
| placsp-1044-20972005 (Galdakao, 33.057,85 €) | Asistencia técnica al Departamento de Informática: operación de 4 CPD, servidores, copias de seguridad, puesto de trabajo, asesoría y soporte presencial | «Servicio informático que no es desarrollo web, software ni IA» | **Exclusión defendible, borderline.** El PPT (índice «Soporte IT», «Asistencia técnica y asesoría tecnológica») describe administración de sistemas, no desarrollo ni mantenimiento de aplicaciones. Encaja con el criterio de alcance del usuario (software, web, IA) pero no con una lectura amplia de «servicio TIC» de D-011. Lo decide el usuario |
| placsp-1044-20997736 (ICUB, 57.953,80 €) | Oficina técnica para planificar, coordinar y seguir proyectos web y aplicaciones digitales del ICUB | Igual | **Exclusión defendible, borderline.** El PPT habla de «desenvolupament i manteniment de webs, aplicacions i altres serveis digitals» pero como objeto de otros contratos; el servicio es gestión y consultoría de proyectos, con «desarrollos» fuera del alcance. Lo decide el usuario |
| placsp-1044-20997611 (Parlamento Vasco, 45.700 €) | Mantenimiento de equipos y aplicaciones informáticas (4 lotes: servidores Huawei, librerías IBM, centralita Mitel, HPE SimpliVity) | Igual | **Exclusión correcta** por D-011 (hardware y telefonía). El título y el CPV 72267100 hablan de «aplicaciones», pero el PPT solo relaciona equipos. Matiz de H4: el motivo escrito en el JSON no coincide con el motivo decisivo en EuroCop (placsp-643-20867653: el pliego exige ser fabricante o partner, F.6) ni en Fortinet (suscripción del fabricante); el resultado `no` es correcto |

### 4.2 Parte B · 788 descartes del filtro

H4: 122 coincidencias de términos TIC sobre los 788 títulos; 0 `SOSPECHOSO_TIC`; 5 `DUDOSO` (643-21009626 cableado y electrónica de red, 643-20876875 equipamiento aula CIS, 1044-20707870 «Lotu Basauri», 1044-20997692 comunicación y entorno digital de Mobility Lab, 643-20957541); 25 fuera de umbral con objeto TIC genuino (≥ 70.000 €); 77 ruido; 13 de hardware, telecomunicaciones o redes (no por D-011). Recuento de `budget_status`: 437 `over` (todos ≥ 70.000 €), 341 `below` (todos < 70.000 €), 10 `zero` (ninguno TIC). Los 38 `solo_cpv_exclusion` no tienen ningún objeto TIC genuino bajo 70.000 €.

Mi contraste independiente: un segundo barrido con una lista propia de términos sobre los descartes < 70.000 € devolvió 29 títulos, de los que ninguno es un desarrollo de software, web, app, IA o digitalización (electricidad, gasóleo, carpintería, espectáculos, climatización, videovigilancia, control de acceso, cableado, megafonía, etc.). Coincido: **no encuentro falsos negativos TIC entre los 788**. Los casos dudosos de H4 no se pueden resolver porque los descartes no tienen documentos descargados; los que más cerca están del encaje son 1044-20997692 (servicio integral de comunicación, difusión y gestión del «entorno digital») y 1044-20707870 («desarrollo, implantación y dinamización» de un proyecto municipal), ambos por debajo de 70.000 € y ambos de naturaleza más de comunicación o dinamización que de software, según el título.

## 5. Enlaces (27 URL; informe completo en `F10-H5-enlaces.md`)

Método: GET con `Range: bytes=0-2047`, en serie con 1 s de pausa, redirecciones manuales (máx. 5), User-Agent idéntico al `USER_AGENT` de `scraper/config.ts`, un reintento a los 8 s ante 403, 429, 5xx o rechazo del WAF. Sin HEAD.

| Resultado | N | Detalle |
|---|---|---|
| OK | 18 | Los 2 PDF de Reus (200 `application/pdf`, `%PDF`), los 5 PDF descargados de clubs (los 3 generales, PCAP y PPT), los 2 PDF de IHOBE (200, Content-Type nulo, `%PDF`), los 2 PDF (idénticos) de 21021735, el expediente y el perfil de Reus (206 `text/html`), el expediente de IHOBE y de las dos fichas de Galicia (expediente y perfil, 200) |
| DUDOSO | 6 | Expediente y perfil de clubs, de 21000568 y de 21021735 (contrataciondelestado.es): responden 200 pero redirigen a páginas genéricas del portal (`buscadores/detalle`, `lista_perfiles`); con 2 KB no se ve que sea el expediente concreto. Solo acredita que el enlace responde |
| NO_COMPROBABLE | 3 | `general-06c03e95f4` y `general-1163e1db40` (clubs) y `additional-d327c65953` (21000568): HTTP 500 «java.lang.NullPointerException» tras reintento. Error del servidor, no del WAF; coincide con P-005 de `PROGRESS.md` |
| ROTO | 0 | |
| Sin URL | 1 | Perfil de IHOBE (`placsp-1044-20825532`): la ficha no trae `profile_url` |

Comprobación mía independiente: GET con Range de la URL oficial del PCAP de Reus → `200 application/pdf`; GET del expediente de AMTEGA (`contratosdegalicia.gal/licitacion?N=829643`) → `200 text/html`. Ambos coinciden con la tabla de H5. Limitación de H5: `run.log` truncó 17 URL finales a 90 caracteres (marcadas «truncada» en su tabla). Cobertura no total: 3 no comprobables y 6 dudosas.

Observaciones de integridad local: los 3 `general-*.bin` de clubs son PDF por contenido con extensión `.bin`; los dos «PDF» de 21021735 son el mismo archivo (R-2).

## 6. Correcciones recomendadas para el agente principal (no aplicadas)

Prioridad alta (afectan a la veracidad de lo que se muestra, CLAUDE.md §1):

1. **Check «Hash de los documentos»** (generador de `verification.checks` en el export, `scraper/` o `analyzer/` según dónde viva, y por tanto el campo en `tenders.json`): cuando `hash_check` sea `absent` o no haya ninguna comparación (0 coincidencias y 0 diferencias), el check debe quedar `passed: false` o «no aplicable», no `true`. Afecta a Reus (S-1). Recalcular `level` sin ese check.
2. **Check «Revisión semántica verificada por el supervisor»** y `classification.json` / `ai/classification/placsp-643-21009879.json`: la ficha de clubs de lectura está como seleccionada pero el juicio sigue en `fits: uncertain` («Comprobar en el pliego»). `PROGRESS.md` (líneas 22 y 195) la da por `yes` tras leer el pliego. Hay que registrar el veredicto final en el juicio y en `classification.json`, o dejarla fuera de `tenders`. No se debe marcar `passed: true` con detalle «uncertain» (S-2). Nota para el usuario: el objeto es el arrendamiento de una plataforma de clubes de lectura con licencias de ebooks; tenerlo presente al aplicar D-011.
3. **Documentos de 21021735** (`documents.json`, tipo de documento): los dos «documentos» son un único archivo (memoria justificativa). Etiquetarlo `memoria justificativa`, no `PCAP` y `PPT`, quitar los checks «PCAP descargado» y «PPT descargado» (o marcarlos falsos) y avisar en la ficha de que no hay pliegos (R-2).
4. **Plazo imposible de 21000568** (`scraper`, marca de revisión): añadir una marca cuando el cierre sea anterior a la publicación inicial (R-1). La ficha ya está en revisión, pero conviene un aviso visible en la web.

Prioridad media:

5. **`basic.contract_type` de Reus**: mostrar «Mixto (suministros y servicios)» o añadir una nota con la cita PCAP p. 4; hoy sólo dice «Suministros» (S-3).
6. **`basic.procedure.label` de clubs**: la etiqueta de PLACSP dice «abreviado» y el pliego «sumario». Mostrar la denominación del pliego, o ambas con su procedencia (S-4).
7. **`verification.level = fully_verified`** con campos `pending_review` o `not_available` (clubs, Reus, IHOBE, 21021735): revisar el criterio del nivel para no sobrevalorarlo (R-5).
8. **`review_flags` vacío con campos `pending_review`** (IVA de Reus; total 100 de clubs): decidir si basta con el estado del campo.
9. **Citas con texto intercalado** (21021735, p. 4): usar citas más cortas que no crucen columnas, o recortar a un tramo contiguo (R-3).
10. **Fechas DOUE frente a perfil** (20997798 y 20997799): decisión de criterio sobre cuál es la «publicación inicial». El pipeline ya anota la diferencia en `scrape-review.json`; si se quiere, mostrarla en la ficha (R-4).

Informativas:

11. Si el usuario quiere un criterio más amplio de «servicio TIC», reconsiderar placsp-1044-20972005 (Galdakao) y placsp-1044-20997736 (ICUB), ambos bajo 70.000 €.
12. Comprobar si CM 83/2026 y CM 100/2026 son el mismo expediente (R-6).
13. Limpieza fuera del proyecto: H3 creó por error `C:\c\Users\lPent\AppData\Local\Temp\claude\...` (144 archivos copiados de los XML) y el borrado fue bloqueado por la comprobación de seguridad; hay que borrar `C:\c` a mano. No contiene datos del proyecto.

## 7. Limitaciones de la auditoría

- **Zona horaria `Europe/Madrid`**: ni el XML ni los pliegos la indican. No se pudo contrastar con el HTML oficial (los expedientes de contrataciondelestado.es redirigen a un portal que con 2 KB no muestra el expediente). Dato NO_COMPROBABLE en ambas fichas.
- **Cierre y rectificaciones de plazo**: verificados contra el XML del feed de la fecha 2026-11-24 y posteriores del mes, no contra la web viva. Una rectificación publicada después del 2026-11-29 no queda cubierta.
- **Enlaces**: 3 documentos con HTTP 500 en origen y 6 enlaces de portal que sólo se comprobaron como «responde 200». Los de `contrataciondelestado.es` no se pueden validar con 2 KB. No se declara cobertura total.
- **Parte B de falsos negativos**: sólo con título, CPV, importe y motivo de descarte (los 788 descartes no tienen documentos). No se puede descartar un TIC cuyo título no lo diga.
- **Verificación por filas de H1 y H2**: unas 30 filas de 156 reverificadas a mano (≈19 %); el resto confía en los Haiku, con el 100 % de las citas rehecho por mí (343 citas).
- **Etiquetas de catálogo** (procedimiento, CPV, estado): el catálogo de PLACSP no está en local (`data/raw/reference/codice` solo tiene CPV), así que sólo se compararon los códigos.
- **Dificultad y categorías** son valoraciones de IA (`ai_generated`), sin fuente documental; sólo se comprobaron sus citas y su aritmética.
- **Datos fuera de las 7 fichas**: no se auditaron las 15 fichas restantes con documentos (`data/documents` tiene 16 carpetas), y las 36 exclusiones sólo se revisaron por su objeto (con documentos en los casos en que H4 los usó), sin contrastar yo todas con su PCAP.
- Todo el trabajo fue de lectura. No se ejecutó ningún archivo descargado y Python se usó siempre con `-I`.
