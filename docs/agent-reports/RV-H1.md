# RV-H1 · Verificación de dos expedientes en «Pendientes de revisión»

- Agente: RV-H1 (Haiku). Fecha de trabajo: 30/11/2026. Solo lectura sobre el proyecto; no se ha modificado ningún archivo distinto de este informe.
- Expedientes: `placsp-1044-20825532` (IHOBE 1952) y `placsp-1143-21021735` (FIIBAP CM 100/2026).
- Convención: cada dato lleva fuente y estado (`verified`, `not_specified`, `not_available`, `contradictory`, `pending_review`). Las valoraciones propias van marcadas `ai_generated`.

## 0. Fuentes consultadas y cómo

| Fuente | Qué es | Cómo se obtuvo | Resultado |
|---|---|---|---|
| ZIP 1044 (caché) | `PlataformasAgregadasSinMenores_202611@20261130.zip` | Lectura con `zipfile` (Python `-I`), sin descargar | Entradas del expediente: `..._20261103_030105`, `..._20261117_023200`, `..._20261120_030048_3`, `..._20261126_030048`, `..._20261128_030105` (`<updated>` 02/11, 16/11, 18/11, 25/11 y 27/11 de 2026) |
| ZIP 1143 (caché) | `contratosMenoresPerfilesContratantes_202611@20261130.zip` | Igual | Entrada `..._20261128_031124` (`<updated>` 27/11/2026 14:28:09) |
| Página oficial IHOBE | `https://www.contratacion.euskadi.eus/webkpe00-kpeperfi/es/contenidos/anuncio_contratacion/expjaso748809/es_doc/index.html` | GET con curl, HTTP 200, 30/11/2026 08:55:47 (189.978 bytes, ISO-8859-1) | Estado «Plazo cerrado», histórico de 6 versiones, fechas y ficheros |
| Histórico IHOBE (5 versiones antiguas) | `historicoAnuncios?idExpediente=1402525 / 1418617 / 1420797 / 1424428 / 1424933` | GET, HTTP 200 x5, 08:56:56 a 08:57:02 | Diferencias entre versiones (ver §1.2) |
| Carátula IHOBE | `1952-C Sin.pdf` (tipo «Carátula», idFichero 6427318) | Comprobación y descarga GET, HTTP 200, 08:56:19-21. 495.997 bytes, 10 páginas. SHA-256 `d2d917a1e4c46ec2aaa60d761d40d446b28a5bd5da91fba2aa7bfdd47fa5bb0d`. Guardada en `scratchpad/rv/RV-H1/caratula-1952-C-Sin.pdf` | Contiene importes, plazo, solvencia, criterios y fórmula |
| Página oficial PLACSP FIIBAP | `https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=KUOqb2y4PIMl5NjlNci%2BtA%3D%3D` | GET con `-L`, HTTP 200, 08:57:41 (122.414 bytes) | Estado «Resuelta», importes, adjudicatario, tabla de anuncios y documentos |
| PDF/XML de anuncios FIIBAP | Anuncio 18/11, rectificación de anuncio 24/11, rectificación de pliego 24/11, anuncio de adjudicación 27/11, XML de la rectificación | GET con los enlaces `GetDocumentByIdServlet` de la propia página, HTTP 200, 08:58:30 a 08:58:41. En `scratchpad/rv/RV-H1/fiibap-*` | Texto extraído y comparado |

Textos locales y PDF del proyecto: `data/processed/2026-11-24/text/...` y `data/documents/...` (lectura, `pymupdf` con `-I`). Ninguna fuente ha fallado. No se ha descargado ningún ZIP.

---

## 1. placsp-1044-20825532 · IHOBE nº 1952 (Business Central)

### 1.1 Verificado

| Dato | Valor | Fuente | Estado |
|---|---|---|---|
| Objeto | Servicio de mantenimiento, desarrollos evolutivos, actualizaciones y soporte y acompañamiento al usuario para Microsoft Dynamics 365 Business Central | XML (ATOM 27/11) y página oficial | verified |
| Procedimiento | Concurso abierto (Abierto), servicios, tramitación ordinaria | Carátula, pág. 1; página oficial | verified |
| Publicación inicial | 02/11/2026 09:36:43 (DOC_CN) | Página oficial (histórico) y ATOM (`IssueDate` 2026-11-02) | verified |
| Fecha límite de presentación | 16/11/2026 12:00 | Página oficial («Fecha límite de presentación de ofertas...»); XML `TenderSubmissionDeadlinePeriod` 2026-11-16 12:00:00 | verified |
| Estado actual | Plazo cerrado (página oficial, versión «Actual» 27/11/2026 14:10). En el XML, `Estado: EV` desde la versión de 16/11/2026 | Página oficial; ATOM | verified |
| Calendario de apertura (versión actual) | Sobre de capacidad: 17/11/2026 09:00. Juicios de valor: 30/11/2026 09:00. Fórmulas: 01/12/2026 11:00 | Página oficial | verified |
| Presupuesto sin IVA | 25.200,00 € | XML `TaxExclusiveAmount`; Carátula apartado C, pág. 2; página oficial | verified |
| Presupuesto con IVA | 30.492,00 € (IVA 21 %, 5.292,00 €) | Carátula apartado C, pág. 2; página oficial («Presupuesto del contrato con IVA 30.492», «Tipo de IVA 21 %»). El 5.292 es cálculo 21 % sobre 25.200 | verified. El pipeline lo tiene como `not_available` |
| Valor estimado | 75.600,00 € (incluye prórroga de 50.400 €) | XML; Carátula apartado C, pág. 2 | verified |
| Plazo de ejecución | 12 meses desde la formalización | Carátula apartado I, pág. 3; XML 12 MON | verified |
| Prórroga | Anualidades, máximo dos años adicionales; duración total máxima tres años | Carátula apartados I (pág. 3) y N | verified. El pipeline lo tiene como `not_available` |
| Forma de pago | Certificación mensual de las horas efectivamente prestadas, precios unitarios, transferencia | Carátula apartado D, pág. 2 | verified. El pipeline lo tiene como no disponible |
| Bolsa de horas | Máximo 60 €/hora sin IVA; 420 horas anuales estimadas | Carátula apartado C, pág. 2 | verified. Cálculo: 420 × 60 = 25.200 (`ai_generated`, aritmética) |
| Garantías | Provisional: no procede (G). Definitiva: no procede (H). Revisión de precios: no procede (D) | Carátula, pág. 3 | verified |
| Criterios de adjudicación | Juicios de valor 60 (A 15, B 13, C 10, D 17, E 5). Precio 40. Total 100 | Carátula apartado L, págs. 5 y 9 | verified. El pipeline lo tiene como no disponible |
| Fórmula económica (literal) | «Puntuación = (Oferta más baja / Oferta presentada) x 40 ptos.» | Carátula apartado L, pág. 9 | verified |
| Umbral técnico | Las ofertas técnicas que no superen el 50 % de la valoración técnica quedan excluidas | Carátula apartado L, pág. 8 | verified |
| Ofertas anormales | Desproporcionada si excede en 20 unidades la media aritmética de bajas (art. 149 LCSP) | Carátula apartado L, pág. 9 | verified |
| Solvencia económica | Volumen anual de negocios en el ámbito del contrato ≥ 75.000 €, en el mejor de los tres últimos ejercicios | Carátula apartado K.1.a, pág. 3 | verified |
| Solvencia técnica (servicios) | Al menos 3 servicios de igual o similar naturaleza en los tres últimos años | Carátula apartado K.2.a, pág. 4 | verified |
| Solvencia técnica (personal) | Certificaciones: «Microsoft Solutions Partner – Business Applications». Certificaciones del equipo: MB-800 (al menos un perfil), PL-900, AZ-900, PL-300 o DP-600, MB-820 (perfil desarrollador). Experiencia: al menos un perfil con 5 años en Business Central | Carátula apartado K.2.b, pág. 4 | verified. Ver §1.4 |
| Partner o distribuidor | Sí se exige la certificación «Microsoft Solutions Partner – Business Applications» | Carátula K.2.b, pág. 4 | verified (cita literal). La interpretación se marca en §1.4 |
| Licencias como objeto | No. El objeto es asistencia técnica, soporte, desarrollos, integraciones, Power BI y documentación. No aparece compra ni reventa de licencias | Carátula apartado A, pág. 1; PPT pág. 1-3; PCAP cl. 2 | verified (ausencia de la palabra «licencia» como objeto) |
| Documentos del pliego (PCAP y PPT) | Coinciden con los de los ficheros locales (`legal-5dfd804da3`, `technical-8579cb707b`) | Página oficial (lista de ficheros: Carátula, DEUC, Anexos, PT, PCAP) | verified |

Búsqueda en PCAP y PPT locales (palabras pedidas): «partner», «socio», «distribuidor», «fabricante» y «suscripción» no aparecen. «Licencia» aparece solo en «permisos y licencias» de la cl. 16 del PCAP, sin relación con software. «Certificación» aparece en la cl. 8 (Registro de Licitadores). «Cualificación» aparece en la cl. 10 (comité de expertos). Ninguna de estas menciones es un requisito de producto.

### 1.2 Rectificaciones y cambios (pregunta 1)

El expediente tiene seis versiones publicadas. El histórico oficial y el ATOM coinciden en las fechas. Comparación de textos de las versiones del histórico (`diff -w`):

| Versión (histórico oficial) | ATOM (DOC_CN) | Cambio visible en el texto del anuncio |
|---|---|---|
| 02/11/2026 09:36:43 (inicial) | 2026-11-02 | Plazo 16/11 12:00. Sobre de capacidad 17/11 09:00. Juicios de valor 24/11 09:00. Fórmulas 01/12 11:00 |
| 16/11/2026 12:01:23 | 2026-11-16 | Sin cambio de fechas. Cambia el estado a «Plazo cerrado» (publicación posterior al plazo) |
| 18/11/2026 11:01:36 | 2026-11-18 | Sobre de capacidad pasa de 17/11 09:00 a 18/11 11:00 |
| 24/11/2026 12:26:27 | 2026-11-24 | Sobre de capacidad vuelve a 17/11 09:00. Juicios de valor pasan de 24/11 09:00 a 25/11 10:00 |
| 25/11/2026 14:45:16 | 2026-11-25 | Juicios de valor pasan de 25/11 10:00 a 27/11 10:00 |
| 27/11/2026 14:10 (actual) | 2026-11-27 | Juicios de valor pasan de 27/11 10:00 a 30/11 09:00 |

Lo que no cambia en ninguna versión: el plazo de presentación (16/11/2026 12:00), el presupuesto, el objeto y la fecha de fórmulas (01/12/2026 11:00).

Lectura: las rectificaciones son de calendario de apertura, no de plazo de presentación. Que el expediente aparezca como «rectificación del día» en el pipeline se debe a la DOC_CN del 24/11/2026 (`relation: rectification` en `data/processed/2026-11-24/scrape-review.json`). El `scrape-review.json` de la carpeta 2026-11-28 no contiene este expediente (el ATOM `20261128_030105` sí lo contiene, con `<updated>` 27/11).

### 1.3 Lo que falta o no encaja

- Plazo: el expediente está cerrado y no es posible presentar ofertas. Por tanto, no es un expediente abierto en 2026-11-30.
- El PCAP y el PPT que hay en local son los del expediente. La carátula, que el pipeline no tenía, sí está en la página oficial (ver §1.1). Se ha descargado y se ha leído por completo.
- Ficheros que la página oficial lista y no se han descargado (no afectan a las preguntas): Informe de insuficiencia de medios (`1952-MC Sin.pdf`), modelo de proposición económica (`Ihobe_OE_edit.pdf`), anexos IV, V, VI, anexos (`Ihobe-A.pdf`) y DEUC. Son relevantes solo para la ejecución y la solvencia, que ya constan en la carátula.
- Discrepancia de regla de fecha (ver §5): la publicación inicial es 02/11/2026, no 24/11/2026. Según CLAUDE.md §4 («la fecha que cuenta es la de publicación inicial»), no entra por fecha en el día analizado. El código (`scraper/scrape.ts`, línea 8) selecciona expedientes cuya inicial «o una rectificación» es la fecha D. Es una decisión del proyecto que hay que confirmar.

### 1.4 Propuesta (`ai_generated`)

- Propuesta: pasar a excluida por D-011 (criterio estricto), motivo: «el pliego exige la certificación Microsoft Solutions Partner – Business Applications (Carátula, apartado K.2.b, pág. 4), es decir, partner de Microsoft; el objeto no es venta de licencias». El objeto también incluye desarrollo y mantenimiento evolutivo, pero el partner es decisivo.
- Matiz de lectura: la certificación aparece en el párrafo de «Personal técnico» de K.2.b, aunque su sub-bullet es «Certificaciones», no «Certificaciones del equipo». Si el supervisor entiende que es solo un requisito de personal y no de empresa, el criterio D-011 no se activa. En ese caso sería candidata a seleccionada, con análisis Haiku y Sonnet del desarrollo, integraciones y Power BI de Business Central.
- Antes de cualquier decisión, hay que resolver la regla de fecha (§1.3 y §5). Con la regla de CLAUDE.md, el expediente queda fuera del día 24/11 independientemente de D-011.

### 1.5 Tabla cronológica de anuncios (IHOBE)

| Fecha y hora | Tipo (ATOM) | Hecho | Fuente |
|---|---|---|---|
| 02/11/2026 09:36:43 | DOC_CN (publicación inicial) | Anuncio inicial, plazo 16/11 12:00 | Página oficial; ATOM 20261103 |
| 16/11/2026 12:01:23 | DOC_CN | Cierre del plazo; estado «Plazo cerrado»; el ATOM pasa a EV | Página oficial; ATOM 20261117 |
| 18/11/2026 11:01:36 | DOC_CN | Capacidad: 18/11 11:00 | Página oficial; ATOM 20261120 |
| 24/11/2026 12:26:27 | DOC_CN | Capacidad: 17/11 09:00. Juicios: 25/11 10:00 | Página oficial; ATOM 20261126 |
| 25/11/2026 14:45:16 | DOC_CN | Juicios: 27/11 10:00 | Página oficial; ATOM 20261126 |
| 27/11/2026 14:10 | DOC_CN (última) | Juicios: 30/11 09:00 | Página oficial; ATOM 20261128 (updated 27/11 15:12) |
| 30/11/2026 09:00 | (apertura prevista) | Juicios de valor (sobre técnico) | Página oficial |
| 01/12/2026 11:00 | (apertura prevista) | Fórmulas (precio) | Página oficial |

---

## 2. placsp-1143-21021735 · FIIBAP CM 100/2026 (canal de denuncias)

### 2.1 Verificado

| Dato | Valor | Fuente | Estado |
|---|---|---|---|
| Expediente y órgano | CM 100/2026; Patronato de la FIIBAP (NIF G87300125) | XML y página oficial | verified |
| Objeto | Servicio de implantación del sistema interno de información (canal de denuncias) de la Fundación | XML; página oficial | verified |
| Tipo y procedimiento | Servicios; contrato menor (procedimiento 6); tramitación ordinaria. CPV 72263000 «Servicios de implementación de software» | XML; página oficial; anuncio | verified |
| Publicación inicial | 18/11/2026 12:22:42 (anuncio de licitación) | Página oficial; PDF del anuncio; ATOM DOC_CN 18/11 | verified |
| Presupuesto sin IVA | 225,00 € | XML `TaxExclusiveAmount` y `EstimatedOverallContractAmount`; memoria pág. 4; página oficial | verified |
| Presupuesto con IVA | 272,25 € (IVA 47,25 €, 21 %) | XML `TotalAmount`; memoria pág. 4 | verified |
| Valor estimado | 225,00 € | XML; memoria pág. 4 | verified |
| Duración | Máximo 3 meses desde la fecha de implantación | Memoria pág. 3; XML 3 MON | verified |
| Plazo de entrega | Sistema operativo y accesos para el 05/12/2026 | Memoria pág. 3; anuncio | verified |
| Criterios | Oferta técnica 30 (experiencia 20 = 5 pt por trabajo, máximo 4; equipo 10 = 2,5 pt por perfil, máximo 4). Oferta económica 70. Total 100 (sumado, no declarado) | Memoria pág. 4 | verified (suma `ai_generated`) |
| Fórmula económica (literal) | «P = pm * [1 + log (mo / O)]» | Memoria pág. 5 | verified. Lo que dice el texto: «log» decimal. No se indica expresamente que se aplique a los 70 puntos |
| Estado | Resuelta (RES) | Página oficial; XML | verified |
| Adjudicación | Acuerdo de 27/11/2026. FONCAD GROUP SL (NIF B70713532, PYME). 165,00 € sin IVA; 199,65 € con IVA. 1 oferta recibida (1 de PYME) | Página oficial; aviso de adjudicación PDF; XML `TenderResult` | verified |
| Publicación de la adjudicación | 27/11/2026 14:28:09 (DOC_CAN_ADJ) | Página oficial; PDF; ATOM | verified |

### 2.2 Rectificaciones (pregunta 1)

| Fecha y hora de publicación | Documento | Cambio | Fuente |
|---|---|---|---|
| 24/11/2026 09:21:12 | Rectificación de anuncio de licitación | Plazo de presentación pasa de 25/11/2026 12:00 a **27/11/2026 12:00**. El propio anuncio dice: «Donde se decía '25/11/2026' ahora se dice '27/11/2026'» | PDF rectificado (pág. 2 y 5); XML (`EndDate` 2026-11-25 de la referencia y 2026-11-27 actual) |
| 24/11/2026 09:22:11 | Rectificación de pliego | Mismo cambio de plazo, con la misma nota | PDF (pág. 2 y 5). El original del pliego no está disponible para comparar |

Comparación de los PDF: el anuncio rectificado y el original (18/11) solo difieren en fecha de publicación, sello de tiempo y el cambio de plazo. No hay más diferencias de contenido visibles.

Plazo de presentación vigente: 27/11/2026 12:00. Pipeline: `deadline` 27/11/2026 12:00, correcto.

### 2.3 Implantación, desarrollo o licencia (pregunta 2)

Textos literales de la memoria justificativa (página 2-4):

- «la FIIBAP no dispone de medios técnicos propios ni de personal especializado… resulta necesario contratar a una empresa especializada que proporcione una solución tecnológica específica, segura y adaptada a los requisitos legales aplicables, incluyendo el soporte técnico, mantenimiento y actualización del sistema» (pág. 1-2).
- «incluyendo la puesta a disposición de una plataforma tecnológica accesible desde la página web corporativa, así como su mantenimiento, soporte técnico y legal» (pág. 2).
- «La solución deberá consistir en una plataforma online segura, accesible las 24 horas del día durante todo el año» (pág. 2).
- «El contrato incluirá asimismo un servicio anual de asesoramiento y soporte jurídico especializado» (pág. 2).
- «el adjudicatario deberá poner a disposición de la Fundación un Representante del responsable Sistemas de Información Interna (RSII) ante la AIPI» (pág. 2-3).
- «la implantación, mantenimiento y soporte del Sistema Interno de Información se realicen mediante herramientas telemáticas y acceso remoto» (pág. 3).

La memoria no contiene las palabras «licencia», «suscripción», «SaaS», «desarrollo a medida», «código fuente» ni «propiedad» del software.

Valoración (`ai_generated`): el pliego no dice si la plataforma es un producto de terceros con licencia o suscripción, o una solución a medida. La palabra «puesta a disposición» y el carácter de plataforma online sugieren un servicio alojado, pero no es un dato verificado. Además, el objeto incluye componentes que no son software: asesoramiento jurídico anual y un representante externo ante la AIPI. Con D-011 no se puede concluir ni «licencia» ni «desarrollo».

### 2.4 Lo que falta o no encaja

- Los pliegos (PCAP y PPT) de CM 100/2026 no están en local. La fila «Pliego» (18/11/2026 12:23:26) de la página oficial no tiene enlaces directos: el acceso es un formulario JSF. Estado: `not_available`. No se ha hecho ninguna petición POST.
- Los dos ficheros locales (`legal-fe81708154.pdf` y `technical-693b31f282.pdf`) son el mismo documento. SHA-256 idéntico `a23ef27f787d737a6907ba82f2ae3a05fd905f208d753f7611e289f7bda8da0f`. Es la memoria justificativa (en el ATOM figura como legal y como técnico). Lo que el pipeline llama «legal» no es el PCAP.
- El acta de resolución y el resto de documentos del adjudicatario no están descargados.
- Fechas del 18/11 y el 24/11: el código DOC_CD del XML no está definido en el proyecto. Coincide por fecha con «Pliego» y «Rectificación de pliego» (inferencia por fecha, no por definición del código).
- Observación factual: el plazo de presentación venció el 27/11/2026 a las 12:00 y el acuerdo de adjudicación tiene fecha 27/11/2026. Es un dato del expediente, no una irregularidad detectada.
- Discrepancia de regla de fecha (ver §5): la publicación inicial es 18/11/2026, no 24/11/2026. Según CLAUDE.md §4 no entra por fecha en el día analizado.
- Contrato menor: es un motivo de revisión según SPEC §6 (D-016), no un motivo de exclusión.

### 2.5 Propuesta (`ai_generated`)

- Propuesta: seguir en revisión (`pending_review`). Motivo exacto: «D-011 no se puede aplicar con certeza: la memoria no indica si la plataforma es un producto con licencia o suscripción o un desarrollo a medida, y los pliegos PCAP y PPT no están disponibles para verificarlo. El objeto además incluye asesoramiento jurídico y un representante RSII externo, que no son software».
- Si el supervisor decide que la regla de fecha (CLAUDE.md §4) se aplica sin excepciones, el expediente queda fuera del día 24/11 por fecha (publicación inicial 18/11) y no hace falta valorar D-011.
- Para cerrarlo con D-011: obtener los pliegos PCAP y PPT de CM 100/2026 (o confirmar el producto de la plataforma en la adjudicación) y leer la cláusula de objeto y de solvencia.

### 2.6 Tabla cronológica de anuncios (FIIBAP)

| Fecha y hora | Tipo (ATOM / plataforma) | Hecho | Fuente |
|---|---|---|---|
| 18/11/2026 12:22:42 | Anuncio de licitación (DOC_CN) | Plazo de presentación 25/11/2026 12:00 | PDF; página oficial; ATOM DOC_CN 18/11 |
| 18/11/2026 12:23:26 | Pliego (DOC_CD) | Pliego publicado (sin enlace directo) | Página oficial; ATOM DOC_CD 18/11 (inferencia por fecha) |
| 24/11/2026 09:21:12 | Rectificación de anuncio (DOC_CN) | Plazo pasa a 27/11/2026 12:00 | PDF rectificado; ATOM DOC_CN 24/11 |
| 24/11/2026 09:22:11 | Rectificación de pliego (DOC_CD) | Mismo cambio de plazo | PDF; ATOM DOC_CD 24/11 |
| 27/11/2026 12:00 | (fin de plazo) | Fin de presentación de ofertas | ATOM EndDate; PDF |
| 27/11/2026 12:36 | (apertura prevista) | Apertura de la oferta económica | PDF de adjudicación |
| 27/11/2026 | Acuerdo de adjudicación | FONCAD GROUP SL, 165,00 € sin IVA | PDF de adjudicación |
| 27/11/2026 14:28:09 | Anuncio de adjudicación (DOC_CAN_ADJ) | Publicación de la adjudicación | PDF; página oficial; ATOM |

---

## 3. Resumen de discrepancias con el pipeline (`data/processed/tenders.json`, solo para informar)

1. IHOBE: `budget_with_tax`, `criteria.declared_total`, `criteria.price_formula`, `payment_method` (modalidad), `extensions`, `guarantees` y `abnormal_low` figuran como `not_available`. La carátula los contiene (ver §1.1). Deberían pasar a `verified` con fuente «Carátula apartados C, D, H, I, L, N».
2. IHOBE: `review_flags: rectification_on_date`. Es correcta la existencia de la rectificación del 24/11 (DOC_CN). No hay DOC_CN del 28/11. El expediente aparece en `scrape-review.json` de 24/11, 25/11 y 27/11. No aparece en 26/11, 28/11 ni 29/11.
3. FIIBAP: `legal` apunta a la memoria, no al PCAP, y es el mismo fichero que `technical`. El pipeline debería marcar el PCAP y el PPT como no disponibles.
4. FIIBAP: el pipeline tiene 225,00 € sin IVA como verificado, correcto (XML, memoria pág. 4 y página oficial).

## 4. Límites de la verificación

- No se ha verificado el contenido de las rectificaciones de pliego de FIIBAP más allá del cambio de plazo: no hay original del pliego.
- No se han verificado el DOC_CD ni el DOC_CAN_ADJ como códigos del catálogo PLACSP. Solo por coincidencia de fechas.
- No se ha leído `SOURCES.md` ni `QUALITY_REPORT.md`.

## 5. Decisión pendiente para el supervisor (regla de fecha)

- CLAUDE.md §4: «La fecha que cuenta es la de publicación inicial del anuncio de licitación, no el `<updated>` de la entrada ATOM». Ambos expedientes tienen publicación inicial distinta de 24/11/2026: IHOBE 02/11/2026 y FIIBAP 18/11/2026.
- `scraper/scrape.ts` (línea 8): «selects the files whose INITIAL tender notice (or a rectification) is dated D (SOURCES.md §12.2)». El código sí admite expedientes con rectificación en la fecha D, aunque la inicial sea otra. Es una discrepancia entre el código y CLAUDE.md que hay que resolver.
- Si se aplica CLAUDE.md, los dos expedientes salen de `review` por fecha, sin necesidad de valorar D-011.

## 6. Resumen para el supervisor (ai_generated)

- IHOBE 1952: cerrado (plazo 16/11/2026 12:00). Rectificaciones solo de calendario de apertura. Exigencia de partner Microsoft (Carátula K.2.b). Propuesta: excluida por D-011 (con matiz de lectura en §1.4).
- FIIBAP CM 100/2026: resuelto y adjudicado el 27/11/2026 a FONCAD GROUP SL por 165 € sin IVA. Rectificación del 24/11 cambia el plazo de 25/11 a 27/11 12:00. Naturaleza software (licencia o desarrollo) no determinable con los documentos disponibles. Propuesta: seguir en revisión.
- Ambos: publicación inicial distinta de 24/11. Decidir la regla de fecha antes de tomar la decisión de selección.
