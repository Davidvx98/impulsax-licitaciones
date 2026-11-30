# Informe final de calidad · Impulsax

Informe de control de calidad que exige SPEC §17, redactado el 29/11/2026 sobre el análisis de las licitaciones publicadas el **24/11/2026** con presupuesto base **sin IVA inferior a 70.000 €**.

Regla de este informe (CLAUDE.md §1): solo recoge resultados que constan en los informes de `docs/agent-reports/`, en `data/processed/2026-11-24/quality-checks.json`, en `data/processed/tenders.json` o en `PROGRESS.md`, con su fecha o su número de run. Lo que no se ha comprobado figura como «no comprobado». Las cifras de este informe las ha recontado un agente Haiku (`docs/agent-reports/F11-H2.md`) y las ha vuelto a comprobar el supervisor sobre los JSON.

## 1. Resumen

**Qué se analizó.** Los tres feeds de PLACSP (643, 1044 y 1143) para el 24/11/2026: 11.295, 4.840 y 8.090 registros procesados, 831 expedientes únicos tras retirar 1.030 versiones duplicadas.

**Resultado.** De los 831 expedientes únicos:

| Destino | Nº | Qué es |
|---|---:|---|
| Seleccionadas (`tenders`) | **2** | Cumplen la regla de selección de D-004 (publicación inicial = 24/11/2026 y presupuesto sin IVA verificado < 70.000 €) y encajan con el criterio estricto D-011. |
| En revisión (`review`) | **3** | Se muestran aparte, con su motivo, porque no se pueden dar por buenas. |
| Excluidas en revisión semántica | **36** | Superan el filtro amplio, pero la lectura del objeto (o del pliego) dice que no son desarrollo web, software ni IA (15 licencias o suscripciones, 8 hardware, 7 objeto no tecnológico, 5 servicio informático sin desarrollo, 1 telecomunicaciones). 24 las excluyó `classify` y 12 `analyze`, al leer los pliegos. |
| Descartes del filtro amplio | **790** | 709 sin señal TIC, 42 con presupuesto igual o superior al límite, 38 solo con CPV de exclusión y 1 anulado. |

Comprobación aritmética: 2 + 3 + 36 = 41 expedientes con señal TIC pasaron a revisión semántica (24 candidatos y 17 en revisión del scrape), y 41 + 790 = 831. El registro de descartes suma 790 + 36 = 826.

**Las dos seleccionadas.**

| Expediente | Presupuesto sin IVA | Cierre | Dificultad global (IA) | Verificación |
|---|---:|---|---:|---|
| Reus · CONMIX-0310/2026 (`placsp-1044-20997668`), «Suministros (contrato mixto)» | 28.181,76 € | 09/12/2026 23:59 | 6,2 | `fully_verified` |
| Clubs de lectura · 300/2026/00590 (`placsp-643-21009879`) | 28.820,96 € | 11/12/2026 23:59 | 5,1 | `partially_verified` |

**Por qué Clubs de lectura es `partially_verified` (D-014).** El pliego escribe «hasta 35 puntos» y «hasta 65 puntos», pero no escribe en ningún sitio el total de 100 puntos: ese total sale de sumar 35 + 65 (20 + 15 + 30) y coincide con el XML, pero no es un dato literal del pliego. Por eso el campo está en `pending_review` y el nivel no llega a `fully_verified`.

**Las tres en revisión.** IHOBE `placsp-1044-20825532` (rectificación el día analizado), `placsp-1143-21000568` (contrato menor sin pliegos descargables y con un cierre, 27/10/2026, anterior a su publicación) y `placsp-1143-21021735` (contrato menor, solo hay una memoria justificativa y no hay pliegos). Niveles de verificación de las cinco fichas (export run 153): 1 `fully_verified` (Reus), 3 `partially_verified` (Clubs, IHOBE y `21021735`) y 1 `unverified` (`21000568`).

**Veredicto global.** Con las limitaciones de las secciones 5 y 6, **los datos publicados de las dos seleccionadas coinciden con los documentos oficiales** en importes, puntos, fórmula del precio, criterio de baja anormal y cierre (F10), el build, `tsc` y `astro check` salen limpios, los 258 tests pasan y el audit (run 154) da 13 de 13 comprobaciones en OK. **No se declara cobertura total**: el análisis se limita a los tres feeds de PLACSP y no sustituye una búsqueda en los portales que publican fuera de ellos. El veredicto es «correcto y honesto dentro de ese alcance», no «completo».

Dos hechos que conviene tener presentes: hay solo **2 fichas seleccionadas**, de modo que las pruebas de filtros y ordenaciones se han hecho con muy pocos elementos (sección 2), y la dificultad, las categorías y los resúmenes son **valoraciones generadas por IA**, no datos oficiales.

## 2. Comprobaciones de SPEC §17

Resultado de cada comprobación. «Run 154» es el audit vigente de `quality-checks.json` (generado el 30/11/2026 a las 00:46, hora de Madrid, 23:46 UTC del 29/11), sobre el export del run 153 (00:45). Los audits anteriores dieron el mismo resultado de 13 de 13. «F10» es `docs/agent-reports/F10-audit.md`, con sus informes `F10-H1…H5`. «F3R» es `F3R-frontend-principal.md`. Las comprobaciones de `PROGRESS.md` (build, `tsc`, tests) se repitieron el 30/11 entre las 00:45 y las 00:46, después de las correcciones de código descritas en la sección 3 (D-014 ampliado, flags del pipeline y D-016 a D-021).

| # | Comprobación | Cómo se hizo | Resultado | Evidencia |
|---|---|---|---|---|
| 1 | Identificador único por expediente | El contrato (`src/lib/schema.ts`) valida cada expediente; el check `duplicados` busca pares (expediente, órgano) repetidos entre `tenders` y `review`. Las claves son `placsp-<feed>-<id de entrada>`. | **OK.** Los 5 expedientes publicados (2 + 3) tienen clave distinta. Checks `contrato` y `duplicados` en OK. | `quality-checks.json` (run 154); recuento propio sobre `tenders.json` |
| 2 | Fecha de publicación inicial | Se toma la del anuncio de licitación (`IssueDate` del perfil del contratante), no el `<updated>` del ATOM. El check `regla_seleccion` la exige igual al 24/11/2026. F10 la contrastó con el XML original de Reus y de Clubs. | **OK** en las 2 seleccionadas (XML `IssueDate` 2026-11-24). **Límite:** el XML da solo el día, no la hora de publicación. | Run 154 (`fecha_analizada`, `regla_seleccion`); F10 §2.1 |
| 3 | Importes | Check `contraste_xml_original`: se relee el XML guardado en disco y se compara campo a campo. F10 comparó además con los pliegos. | **OK.** Releídos 5 de 5 expedientes del dataset. Reus: 28.181,76 sin IVA, 34.099,93 con IVA y 33.818,11 de valor estimado, coinciden con el XML y con la p. 5 del PCAP. Clubs: 28.820,96 / 34.873,36 / 57.641,92, coinciden con el XML. **IVA (D-019):** los pliegos de Reus y de `21021735` no escriben el importe ni el tipo del IVA; ahora se calculan de los dos presupuestos verificados (Reus: 5.918,17 € y 21 %; `21021735`: 47,25 € y 21 %) y constan `verified` y calculados, no como dato del pliego. | Run 154; F10 §2.1 |
| 4 | Sin duplicados | Check `duplicados` sobre el dataset; en el scrape se descartaron 1.030 versiones repetidas de un mismo expediente y se conservó la última. | **OK** en el dataset (0 pares repetidos). El posible duplicado de F10 (CM 83/2026 y CM 100/2026, FIIBAP) **no lo es** (R-6, sección 3). | Run 154; `scrape-audit.json` (`duplicates_removed` 1.030); F10 §3.1 |
| 5 | Relevancia del objeto contractual | Revisión semántica en dos pasos (Haiku redacta, Sonnet verifica y decide; D-009) con el criterio estricto del usuario (D-011), y relectura de los pliegos. F10-H4 repasó las 36 exclusiones. | **OK con matices.** Las 2 seleccionadas encajan. De las 36 exclusiones, F10-H4 ve 31 correctas dentro del umbral, 2 correctas por superar los 70.000 €, 1 dudosa y 2 posibles falsos negativos (véase la sección 4). **Matiz:** Clubs de lectura es el arrendamiento de una plataforma de clubes de lectura con licencias de libros electrónicos; encaja por D-011 porque no exige ser fabricante ni partner, pero está cerca del límite (F10 §6). | `classification.json`, `discarded.json`; F10-H4; PROGRESS D-011 |
| 6 | Contraste con los documentos oficiales | Auditoría independiente F10: cinco Haiku (H1 a H5) comprueban fila a fila las fichas y Sonnet verifica sus discrepancias y rehace las citas. | **OK en lo numérico.** En las dos seleccionadas coinciden importes, puntos, fórmula, baja temeraria y cierre. 339 de 343 citas con `doc_id`, página y cita aparecen literales en la página indicada (las 4 que fallaban eran de `21021735`, en revisión, y se sustituyeron después: R-3). Detalle y discrepancias: sección 3. | F10 §1, §2 |
| 7 | Fórmulas económicas | Check `formula_precio` (la fórmula se guarda literal en `formula_original`) y comparación de F10 con el PDF. | **OK.** Reus: `Pi = Pmax * (IMax – Ov ) / (IMax – Om)` es idéntica al PCAP p. 13. Clubs: `Y = M x X/K` con M = 35 (PCAP p. 41). **Límite:** en Clubs la fórmula es una imagen en el PDF; F10 renderizó la página 41 para leerla. IHOBE no tiene fórmula (no se pudo leer la Carátula). | Run 154; F10 §2.1 |
| 8 | Criterios de anormalidad (baja temeraria) | Check `baja_temeraria` (verificado o `not_specified`) y lectura de F10. | **OK.** Reus: cuatro supuestos según el número de licitadores (PCAP p. 15, texto íntegro coincide). Clubs: 25 / 20 / 10 puntos y 5 días hábiles (PCAP p. 44). IHOBE remite a la Carátula, que no está disponible: `not_available`. | Run 154; F10 §2.1 |
| 9 | Suma de puntos de adjudicación | Check `suma_puntos`: la suma de los criterios se compara con el total que declara el pliego (no se presupone 100). | **OK con una salvedad.** Reus: 67 + 13 + 20 = 100, el pliego declara 100. Clubs: 35 + 20 + 15 + 30 = 100, pero **el pliego no escribe el total** (`pending_review`). En `21021735` la suma es 100 y el total declarado no consta (F11-H2). | Run 154; F10 §2.1; F11-H2 |
| 10 | Fechas y horas de cierre | Check `cierres` (fecha, hora y zona, posterior a la publicación) y lectura del XML (`EndDate`, `EndTime`) en F10. | **OK en las dos seleccionadas:** 09/12/2026 23:59 y 11/12/2026 23:59. **Límite:** ni el XML ni los pliegos escriben la zona horaria. Desde D-019 se deduce de la sede oficial del órgano en el XML (`PostalZone`, citado como fuente) y consta `Europe/Madrid` `verified` y calculada, con la sede en la nota; en Canarias o con sede desconocida quedaría `pending_review`. Es una deducción con fuente, no un dato de los documentos. En `21000568` el cierre (27/10/2026) es anterior a la publicación: el export lo marca `pending_review` con una nota. | Run 154; F10 §2.1, §3.1 (R-1), §7 |
| 11 | Enlaces | Check `enlaces` del audit: GET con `Range` de los primeros bytes (nunca HEAD). F10-H5 repitió la comprobación sobre 27 URL de las 7 fichas que había entonces. | **OK con límites.** Audit: 16 de 16 responden, 0 rotos, 0 sin comprobar por el WAF. F10-H5 (27 URL): 18 OK, 0 rotos, 3 no comprobables (HTTP 500 del servidor de origen, P-005) y 6 dudosas (los enlaces de `contrataciondelestado.es` responden 200 pero redirigen a páginas genéricas del portal). 1 ficha sin URL de perfil. «Responde» no prueba que la página muestre el expediente concreto. | Run 154; F10-H5; F10 §5 |
| 12 | Falsos negativos en descartados | Cruce con una línea base independiente (Luna) y revisión de las 36 exclusiones y de los 790 descartes por F10-H4 y Sonnet. | **OK con 2 casos de criterio.** Sección 4. | Run 154 (`falsos_negativos`); `CODEX-LUNA-cruce-fase10.md`; F10-H4; PROGRESS D-015 |
| 13 | Todos los filtros | Chrome headless real con el protocolo DevTools contra `astro preview` (`127.0.0.1:4329`). | **OK.** Los 11 desplegables con todas sus opciones, el presupuesto mínimo y máximo, las fechas de cierre y la búsqueda (con su ámbito) dieron lo esperado; «Limpiar filtros» lo restablece. **Límite:** con solo 2 fichas, la mayoría de las opciones devuelven 0 o 2 resultados; el aviso de «Ninguna licitación coincide» sí se probó. | F3R › Resultados |
| 14 | Todas las ordenaciones | Mismo método. | **OK.** Las 8 ordenaciones (y sus inversas) dan el orden esperado con los datos reales (dificultad 5,1 antes que 6,2; presupuesto 28.820,96 antes que 28.181,76; cierre 09/12 antes que 11/12; duración 18 antes que 24 meses; alfabético). **Límite:** solo hay 2 elementos que ordenar, y la lógica pura se probó además con tres registros sintéticos (Codex, 13:55). | F3R; `CODEX-RELEVO-2026-11-29.md` |
| 15 | Diseño responsive | Medida de `scrollWidth` con todas las fichas y la metodología desplegadas. | **OK.** Sin desplazamiento horizontal a 320, 360, 390, 600, 820, 1024 y 1440 px. **Límite:** emulación en Chrome headless; no se ha probado en dispositivos físicos ni en Safari o Firefox. | F3R › Responsive |
| 16 | Compilación | `npm run build` y, en un directorio temporal, una compilación independiente de Codex (20:44). | **OK.** Build de 1 página sin errores. El HTML contiene las fichas y la metodología. | F3R › Estado final; PROGRESS; `CODEX-RELEVO` |
| 17 | Errores de TypeScript | `tsc --noEmit` y `astro check`. | **OK.** `tsc` limpio; `astro check` con 0 errores, 0 avisos y 0 sugerencias; **258 de 258 tests** (`node:test`). Resultados del 30/11 a las 00:45-00:46 comunicados por el agente principal tras la última corrección de código; no los ha vuelto a ejecutar el redactor de este informe. Tests nuevos desde la primera versión del informe: `tests/scraper/pipeline.test.ts` (nivel de verificación), `tests/lib/flags.test.ts` (flags) los de la validación de citas y los de las incidencias de documentos (D-021). La interfaz de las incidencias se comprobó en Chrome a 1440 y 390 px: avisos dentro de la tarjeta, enlace al bloque de la sección 9 y sin desbordamiento. | F3R › Estado final; PROGRESS |
| 18 | Consola del navegador | Lectura de la consola en cada carga y tras cada interacción, con Chrome headless. | **OK.** 0 mensajes en escritorio y móvil, con fichas plegadas y desplegadas y tras todos los filtros. Única excepción: un aviso de Chrome al meter «28181,76» en un campo numérico, provocado a propósito. | F3R › Resultados |
| 19 | Credenciales | Check `credenciales` del audit sobre los archivos del proyecto; `.env.example` solo lleva nombres de variables; `.gitignore` excluye `.env`. | **OK.** Sin claves, tokens ni `.env`. El agente principal revisó lo que subiría `git add .` (unos 513 archivos) buscando claves (`sk-ant`, `ghp_`, `AKIA`, claves privadas) y datos personales, sin hallazgos; `.env.example` ya no lleva `ANTHROPIC_API_KEY`, que nada usa, y `.gitignore` ignora `.tmp-*` y `*.tmp`. **Límite:** la carpeta no es todavía un repositorio git (no hay `.git`), así que no se ha revisado ningún historial. | Run 154; `.env.example`; `.gitignore` |
| — | Auditoría independiente | F10: Sonnet con cinco Haiku, sin modificar el proyecto salvo sus informes. | **Hecha** el 29/11. Sección 3. | `F10-audit.md`, `F10-H1…H5` |

Resumen del audit (run 154): 13 comprobaciones, 13 superadas (7 de nivel error y 6 de nivel aviso), 0 fallos. Son `contrato`, `fecha_analizada`, `regla_seleccion`, `duplicados`, `contraste_xml_original`, `suma_puntos`, `formula_precio`, `baja_temeraria`, `baremo_seleccionadas`, `cierres`, `enlaces`, `credenciales` y `falsos_negativos`. Cada check solo se da por superado si ha comparado algo (D-014).

## 3. Auditoría documental independiente (F10)

**Cómo.** Sonnet 5.5 supervisó y cinco Haiku 5.5 comprobaron fila a fila: H1 la ficha de Reus, H2 la de Clubs, H3 las 5 fichas en revisión de entonces, H4 los falsos negativos y H5 los enlaces. No se ejecutó ningún `npm run` y no se modificó nada del proyecto salvo los informes. Los informes están en `docs/agent-reports/F10-*.md`.

**Cifras por tarea** (tal como las contó cada Haiku):

| Tarea | Elementos | OK | Discrepancia | No comprobable |
|---|---|---:|---:|---:|
| H1 · Reus | 96 filas | 84 | 2 | 10 |
| H2 · Clubs de lectura | 77 filas | 72 | 3 | 2 |
| H3 · fichas en revisión | 5 fichas, 105 filas | 87 | 6 | 4 |
| H4 · falsos negativos | 36 exclusiones + 788 descartes | ver sección 4 | 2 posibles + 1 dudosa | solo título, CPV e importe |
| H5 · enlaces | 27 URL | 18 | 0 rotos | 3 no comprobables + 6 dudosas |

H3 y H4 se hicieron sobre el export de las 20:44 (run 125): 5 fichas en revisión y 788 descartes. Hoy son 3 y 790, porque P-004 llevó a los dos expedientes de Galicia a descartes por presupuesto.

**Verificación de Sonnet.** De las 13 discrepancias de H1 a H3 y las de H4: 9 confirmadas, 1 descartada como falso positivo (H3 D1: la nota de IHOBE sobre el APARTADO «L» de la Carátula es correcta, PCAP p. 8) y 3 matizadas. **Ninguna invalida un dato numérico**: importes, puntos, fórmula, baja temeraria y cierre coinciden con los documentos. Los problemas eran de etiquetado, de consistencia de la verificación y de avisos que faltaban. Sonnet rehízo con su propio script las 343 citas con página (339 literales; Reus 119/119, Clubs 120/120, IHOBE 68/68) y volvió a verificar unas 30 de las 156 filas OK de H1 y H2 (≈19 %), que son las de mayor riesgo; el resto lo confía a los Haiku con las citas comprobadas al 100 %.

**Discrepancias y cómo quedó cada una:**

| Id | Hallazgo | Estado |
|---|---|---|
| S-1 | Reus: el check «Hash de los documentos» constaba como superado sin haber comparado nada. | **Corregido** (D-014): el check solo aparece si el XML publica hashes. Reus ya no lo lleva; Clubs y `21021735` sí (2 coinciden, 0 no coinciden). |
| S-2 | Clubs: el check de encaje pasaba con detalle «uncertain» y la ficha era `fully_verified`. | **Corregido.** El juicio final («yes · confirmado al leer los pliegos») consta en el check, y por D-014 la ficha queda `partially_verified`. |
| S-3 | Reus: tipo de contrato «Suministros» sin decir que es mixto (art. 18 LCSP; XML `MixContractIndicator = true`). | **Corregido:** «Suministros (contrato mixto)». |
| S-4 | Clubs: procedimiento «abierto simplificado abreviado» (etiqueta del catálogo de PLACSP, código 14) frente a «sumario» en el pliego. | **Corregido** (D-018): nuevo campo `basic.document_naming`, que escribe el análisis y que `analyze` valida (la frase debe estar dentro de una de sus citas). Clubs: procedimiento «abierto simplificado sumario» (PCAP p. 1). La ficha muestra el dato oficial y debajo «En los pliegos aparece «…»», con sus fuentes. Comprobado en el navegador por el agente principal. |
| S-5 | Reus: una cita de la p. 5 (fila de tabla reconstruida) no sale literal en una nueva extracción con PyMuPDF; sí en el texto almacenado. Los tres importes están en esa página. | **Informativa**, sin acción. |
| R-1 | `21000568`: cierre del XML (27/10/2026) anterior a la publicación (24/11/2026), sin aviso. | **Corregido:** el cierre pasa a `pending_review` con una nota. No existe un flag específico: el aviso va en los campos. |
| R-2 | `21021735`: los «PCAP» y «PPT» son el mismo archivo (una memoria justificativa de 5 páginas); no hay pliegos. | **Corregido** (D-017): nuevo tipo de documento `MEMORIA`. Los dos documentos de `21021735` quedan como `MEMORIA` y los checks dicen «no hay PCAP: el XML enlaza en su lugar «01 Memoria Justificativa…», que no es un pliego» (lo mismo para el PPT). En la web, las fuentes muestran «Memoria p. N». |
| R-3 | `21021735`: 4 citas de la p. 4 no son literales (texto de columnas intercalado). El contenido es correcto. | **Corregido.** Las 4 citas sí eran literales en la **tabla** extraída de la p. 4 (PyMuPDF), que el validador también consulta; F10 solo miró el texto corrido. Aun así se sustituyeron por fragmentos literales del texto corrido (`docs/agent-reports/F12-S.md`) y el validador ahora busca el texto y las tablas por separado, sin coincidencias en la unión, con test. `analyze` (run 147): 16 análisis válidos, 0 no válidos. |
| R-4 | Expedientes de Galicia: fecha DOUE (23/11) distinta de la del perfil (24/11). | **Superada por los hechos:** el pipeline ya la anotaba y, con P-004, ambos pasan a descartes por presupuesto. La regla de SOURCES §12.2 (fecha del perfil) se mantiene. |
| R-5 | Varias fichas eran `fully_verified` con campos pendientes o no disponibles. | **Corregido** en dos pasos. D-014: un campo clave `pending_review` o `contradictory` impide `fully_verified`. Después, `keyFieldsCheck` (`scraper/export.ts`) también lo impide si algún dato clave de los cuatro bloques está `not_available` (`not_specified` sigue valiendo: es una ausencia comprobada). Véase O-1 en la sección 6. |
| R-6 | Posible duplicado CM 83/2026 y CM 100/2026 (FIIBAP, 225 €). | **Resuelto: no son duplicados** (comprobado por el agente principal). CM 83/2026 (id 20952608, última versión del 18/11) se declaró **desierto** el 18/11 (ResultCode 3; su documento es «03 Res Adju CM_83_26_desierto»). CM 100/2026 es el expediente nuevo con el mismo objeto: publicado el 18/11, rectificado el 24/11 y adjudicado el 27/11 a FONCAD GROUP SL por 165 € sin IVA. CM 83/2026 queda fuera de la ventana y no figura en el dataset. |
| F10 §6.8 | `review_flags` vacío con campos `pending_review` (IVA de Reus, total de Clubs). | **Resuelto por decisión** (D-016): los `review_flags` solo marcan dudas de selección de SPEC §6 (rectificación del día, contrato menor, lote bajo el límite en un expediente mayor, importe ambiguo, no verificable). Un campo pendiente que no decide la selección baja el nivel de verificación (D-014) pero no saca la ficha. Además, el IVA de Reus ya no está pendiente (D-019). Clubs, con el total de 100 puntos pendiente, queda `partially_verified` y con `review_flags: []`. |
| H3 D1 | Nota de IHOBE sobre el APARTADO «L». | **Falso positivo**, descartado. |
| — | Zona horaria `Europe/Madrid` no comprobable en los documentos. | **Resuelto como deducción con fuente** (D-019): la zona se deduce de la sede oficial del órgano en el XML. Sigue siendo cierto que ningún documento la escribe (sección 5). |

**Decisiones que cierran estos hallazgos (`PROGRESS.md`).** D-014, verificación honesta y su ampliación a `not_available` (R-5); D-016, `review_flags` solo con dudas de selección; D-017, tipo de documento `MEMORIA`; D-018, campo `basic.document_naming`; D-019, zona horaria deducida de la sede oficial e IVA calculado de los presupuestos verificados. Los cambios de contrato se hicieron a la vez en el pipeline, la web y los tests.

Otros avisos de F10 que no son errores del dato: en Clubs, el pliego se contradice sobre el tipo de contrato (cabecera «SUMINISTRO», pero «contrato de servicios» en la p. 50 y en el PPT p. 6). Ahora la ficha lo refleja con `document_naming` (tipo de contrato → «contrato de servicios», con esas dos citas) bajo el dato oficial de PLACSP. Una sola línea del Anexo I dice «Incluye mantenimiento: NO» mientras el resto del expediente lo incluye; el campo `maintenance` sigue `contradictory` con las dos citas. El problema está en el documento de origen y la ficha lo muestra tal cual. Según H2, el órgano que firma el PCAP (Director General, p. 36) no es el que figura en el XML; Sonnet no lo reverificó. En Reus, el pliego redondea 0,01 € (p. 5), irrelevante para la ficha.

## 4. Falsos negativos

**Línea base independiente.** Luna (Codex) construyó por separado, desde los XML originales, una lista de **52 expedientes TIC del 24/11** (33 del feed 643, 17 del 1044 y 2 del 1143; 28 bajo el umbral). El check `falsos_negativos` (run 154) comprueba que cada uno tiene un destino trazable en el dataset, en revisión o en el registro de descartes con motivo, y que ningún descarte es incompatible con su señal TIC o su presupuesto. Resultado: **0 falsos negativos** del cruce. Recontado hoy sobre los JSON: 52 = 2 seleccionadas + 1 en revisión + 25 exclusiones semánticas + 24 descartes del filtro por presupuesto.

**Qué significa y qué no.** Solo dice que ninguna de las 52 filas se quedó sin destino ni con un descarte incompatible (`CODEX-LUNA-cruce-fase10.md`). No prueba que la línea base sea exhaustiva, ni que las 36 exclusiones estén bien decididas, ni que se hayan leído los 790 descartes uno a uno.

**F10-H4 sobre los descartes.** Los 788 descartes que había entonces no tienen documentos descargados, así que H4 solo pudo usar título, CPV, importe y motivo. 122 coincidencias de términos TIC; 0 sospechosos; 5 dudosos (cableado, equipamiento de aula, «Lotu Basauri», comunicación y entorno digital de Mobility Lab, y 643-20957541); 25 con objeto TIC genuino pero con presupuesto igual o superior a 70.000 €. Un segundo barrido de Sonnet con otra lista de términos sobre los descartes por debajo del umbral devolvió 29 títulos, y ninguno era desarrollo de software, web, app, IA o digitalización. Sonnet no encontró falsos negativos entre ellos. No se puede descartar un expediente TIC cuyo título no lo diga.

**Las 36 exclusiones (F10-H4).** 31 correctas dentro del umbral, 2 correctas por superar los 70.000 € (`placsp-1044-20934686` y `placsp-643-21009612`), 1 dudosa y 2 posibles falsos negativos:

| Expediente | Objeto | Decisión |
|---|---|---|
| `placsp-1044-20972005` · Galdakao, 33.057,85 € | Asistencia técnica al Departamento de Informática: operación de 4 CPD, servidores, copias y soporte, sin desarrollo. | **D-015 (decisión del usuario, 29/11 a las 23:12): sigue excluido.** Con D-011, la infraestructura IT sin desarrollo no es «desarrollo web, software o IA». |
| `placsp-1044-20997736` · ICUB, 57.953,80 € | Oficina técnica que coordina proyectos web; el PPT excluye la realización directa de desarrollos. | **D-015: sigue excluido.** La gestión o consultoría de proyectos sin desarrollo tampoco encaja. |
| `placsp-1044-20997611` · Parlamento Vasco, 45.700 € | Mantenimiento de equipos y aplicaciones: el PPT solo relaciona servidores, librerías y una centralita. | Exclusión correcta por D-011 (hardware y telefonía). |

Para dos exclusiones el motivo escrito en el JSON no es el que decide (EuroCop, por exigir fabricante o partner, y Fortinet, por suscripción del fabricante); el resultado `no` es correcto en ambos. Para Galdakao, el motivo del pipeline aplica un criterio más estricto que el texto literal de D-011. El resultado depende del criterio estricto del usuario (prueba de trabajo): con una lectura más amplia de «servicio TIC», Galdakao e ICUB pasarían a candidatos.

## 5. Cobertura y limitaciones

**Qué se consultó.** Los feeds de sindicación de PLACSP: 643 (perfiles del contratante alojados en PLACSP), 1044 (plataformas agregadas, sin menores: Cataluña, País Vasco, Andalucía, Madrid, Galicia, Navarra y La Rioja) y 1143 (contratos menores). Las consultas reales se hicieron el 29/11/2026 entre las 17:52 y las 20:14 de Madrid (los ZIP mensuales actúan de almacén de páginas); la extracción se repitió después en modo `--offline` desde esa caché, sin peticiones nuevas. **Los datos reflejan lo publicado hasta esa consulta**: una rectificación posterior al 29/11 no está cubierta, incluido el plazo de cierre.

**No se declara cobertura total.** Lo que no cubre (SOURCES.md §9 y las limitaciones del propio dataset):

- Los órganos que publican solo fuera de PLACSP y de las plataformas agregadas (comunidades sin dataset localizado, SOURCES §6.4). TED y BOE se usan solo como contraste o apoyo, no como fuente de extracción.
- Feed 1044: sin importe con IVA, sin importe ni CPV por lote, sin criterios ni solvencia y sin hash de documentos. Los lotes inferiores a 70.000 € dentro de expedientes mayores solo se detectan leyendo el pliego.
- Feed 1143: solo contratos menores ya resueltos; un menor abierto a ofertas sin resolver puede no aparecer.
- `IssueDate` no trae hora, y puede haber diferencia entre la fecha del perfil y la del DOUE o el boletín.
- Importe: 740 de 38.006 expedientes del feed 643 tienen `TaxExclusiveAmount` = 0 y en 491 de 7.180 con lotes la suma no coincide; se envían a revisión, no se descartan.
- El filtro amplio (CPV y palabras clave) es una preselección; la decisión de encaje es de la revisión semántica con IA.

**Documentos.** 17 expedientes en la cola de documentos (los dos de Galicia salieron al pasar a descartes por presupuesto), 64 documentos, **61 descargados, 3 no disponibles** y 0 errores de fichero (`documents.json`, run 150). Los 3 son enlaces rotos en el origen (P-005, diagnóstico en la sección 6): el informe de necesidad de `placsp-1143-21000568` y dos anexos de `placsp-643-21009879` («Informe sobre consulta preliminares» y «Estudio Económico»; no son PCAP ni PPT y el desglose del presupuesto está en el PCAP, pp. 37-38). Cada ficha afectada explica la incidencia (sección 6). Hash del XML contra el hash calculado: 25 coinciden y 0 no coinciden, donde el XML publica hash. Se analizaron **55 de 61** documentos (16 análisis válidos y 1 expediente sin documentos analizables, `placsp-1143-21000568`).

**Otras limitaciones.**

- **Zona horaria:** ni el XML ni los pliegos indican la zona del plazo. Se deduce de la sede oficial del órgano en el XML (D-019): fuera de Canarias es `Europe/Madrid`, verificada y calculada, con la sede en la nota. Es una deducción con fuente, no un dato escrito en los documentos.
- **Enlaces a `contrataciondelestado.es`:** 6 dudosos (redirigen a páginas genéricas del portal) y 3 no comprobables porque el enlace está roto en el origen (P-005).
- **Alcance de la auditoría F10:** no se auditaron las otras 15 fichas con documentos ni se contrastaron las 36 exclusiones una a una con su PCAP. Las etiquetas del catálogo de PLACSP (procedimiento, CPV, estado) no están en local: solo se compararon los códigos.
- **Valoraciones de IA:** categorías, resúmenes y dificultad no tienen fuente documental; solo se comprobaron sus citas y su aritmética. La web las marca como «Generado por IA».
- **Pruebas de interfaz:** con 2 fichas, en Chrome headless y no en dispositivos físicos.
- **Despliegue:** no se ha desplegado en Cloudflare Pages, solo se ha compilado en local.
- **Hecho no confirmable:** esta redacción no ha vuelto a ejecutar build, `tsc` ni tests; usa los resultados que comunicó el agente principal el 30/11 a las 00:45-00:46.

## 6. Problemas abiertos y recomendaciones

**Incoherencia detectada al redactar este informe y ya corregida (O-1).** La ficha en revisión de IHOBE (`placsp-1044-20825532`) figuraba `fully_verified` con 8 de 8 checks superados, pero su análisis dice que no se ha podido leer la Carátula: 17 de sus campos están `not_available` (criterios, fórmula, baja temeraria, solvencia), no hay baremo y la dificultad es «Indeterminada». El check de D-014 solo miraba campos `pending_review` o `contradictory`. **Corrección aplicada por el agente principal tras este hallazgo:** el check pasa a llamarse «Datos clave de los cuatro bloques disponibles, sin campos pendientes de revisión ni contradictorios» y también impide `fully_verified` si algún dato clave está `not_available`. IHOBE queda `partially_verified`, con el detalle «presupuesto con IVA (no disponible); puntuación total del pliego (no disponible); fórmula económica (no disponible); baja temeraria (no disponible)». Niveles actuales, leídos de `data/processed/tenders.json` (export run 153): Reus `fully_verified`; Clubs de lectura, IHOBE y `21021735`, `partially_verified`; `21000568`, `unverified`. Recuento: 1 / 3 / 1.

**Resueltos desde la primera versión de este informe** (detalle en la sección 3): O-1 (nivel de IHOBE), S-4, R-2, R-3, R-6, `review_flags` (D-016), la zona horaria (D-019), el IVA pendiente (D-019), el aviso de contradicción del pliego de Clubs (D-018) y la limpieza de `C:\c\` (la carpeta ya no existe, comprobado el 29/11 a las 23:42). Para subir a git se limpió además el archivo temporal `data/processed/.tmp-text-jobs.json`, que el extractor ahora borra siempre.

**Siguen abiertos** (ninguno es un fallo del pipeline):

1. **P-005, enlaces rotos en el origen (diagnóstico del 30/11 a las 00:30, D-021).** No es un bloqueo ni lo resolvería un navegador automatizado:
   - Los 3 enlaces del XML (los 2 anexos de Clubs, que no son PCAP ni PPT, y el único documento de `21000568`, en revisión) devuelven «Error 500: java.lang.NullPointerException» del servidor de aplicaciones de PLACSP. El WAF deja pasar la petición.
   - Pasa igual en `contrataciondelestado.es` y en `contrataciondelsectorpublico.gob.es`, y también con un Chrome real con sesión. Chrome headless sin User-Agent de navegador recibe «Request Rejected» del WAF (H-004 de `PROGRESS.md`), que es otra cosa.
   - Los 3 documentos tampoco figuran en la página oficial de su expediente: son referencias que siguen en el XML pero ya no apuntan a ningún archivo.
   - Cada uno acumula 24 peticiones entre el 29/11 a las 18:05 y el 30/11 a las 00:42, con el mismo fallo en el otro dominio.
   - Sigue sin solución en el origen, pero **cada ficha afectada lo explica**: cada documento con un problema lleva `problem` (qué ha pasado, por qué, qué se ha hecho y la fecha), la ficha resumida muestra «N documentos con incidencias» con enlace al bloque «Incidencias con los documentos» de la sección 9, y la metodología enumera cada documento con su causa. `download-documents` hace ese diagnóstico con peticiones reales (lee el mensaje del servidor, reintenta en el otro dominio oficial y descarga de ahí si funciona, revisa si el documento figura en la página del expediente y resume el historial de peticiones).
   - En total hay 5 incidencias: los 3 enlaces rotos y, en `21021735`, una memoria mal ubicada en el lugar del PCAP y una copia subida otra vez en el del PPT (ambas explicadas y marcadas como resueltas, D-017).
2. **Limitación de la fuente: la zona horaria** se deduce de la sede del órgano, porque ningún documento la escribe. Es una deducción con fuente, no un dato verificado en el pliego.
3. **Limitación de la fuente: contradicción interna del pliego de Clubs** (tipo de contrato «suministro» o «servicios»; «Incluye mantenimiento: NO» frente al resto del expediente). La ficha la muestra, con el campo `maintenance` en `contradictory`; el error está en el documento de origen.

**Recomendaciones.**

- Antes de usar los datos de forma comercial, abrir los pliegos originales de Reus y Clubs (enlaces `#page=N` de la web) y confirmar el cierre en la plataforma, porque los plazos pueden rectificarse.
- Repetir el pipeline para fechas posteriores con `pnpm run pipeline`; está pensado para repetirse sin volver a descargar lo ya guardado, y `scrape --offline` sirve para aplicar cambios de lógica sobre la misma entrada.
- Ampliar la cobertura con las plataformas autonómicas propias que no están agregadas en PLACSP si se quiere acercarse a una búsqueda completa.
- Si el criterio de encaje se amplía a «servicio TIC» en general, reconsiderar Galdakao e ICUB (D-015) y repetir `analyze`, `export` y `audit`.
- Crear el repositorio git (la carpeta aún no lo es) y probar el despliegue en Cloudflare Pages (Fase 11), anotando el resultado.
