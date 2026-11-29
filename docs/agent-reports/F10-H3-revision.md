# F10-H3 · Auditoría mecánica de las 5 fichas «en revisión»

- Fecha de la auditoría: 2026-11-29. Auditor: F10-H3 (Haiku), en solitario, solo lectura.
- Base del proyecto: `C:\Users\lPent\Desktop\Impulsax\`. Las rutas de abajo son relativas a esa carpeta.
- Fuente de verdad usada: XML/ATOM de PLACSP de los ZIP mensuales `data/raw/placsp/1044/zip/` y `data/raw/placsp/1143/zip/` (extraídos en el scratchpad, todas las versiones del expediente), PDF en `data/documents/` y textos por página en `data/processed/2026-11-24/text/`. Reglas de `CLAUDE.md`.
- Sin peticiones de red. No se ejecutó ningún PDF ni `npm run`. Solo se leyeron ficheros.
- Scripts de lectura (scratchpad, `f10\h3\`): `summ.js`, `xmlsum.js`, `entry.js`, `quotes.js`, `t.js`.
- Incidencia del propio auditor: ver «Notas», apartado N10.

## Recuento

| Ficha | OK | DISCREPANCIA | NO_COMPROBABLE |
|---|---|---|---|
| placsp-1044-20825532 (Euskadi, exp. 1952) | 21 | 1 | 1 |
| placsp-1044-20997798 (Galicia, PcPG/2026/829643) | 15 | 1 | 1 |
| placsp-1044-20997799 (Galicia, PcPG/2026/829642) | 15 | 1 | 1 |
| placsp-1143-21000568 (CMENOR/2026/CONSE/024) | 18 | 1 | 1 |
| placsp-1143-21021735 (CM 100/2026) | 18 | 2 | 0 |

Flags: en las cinco fichas el motivo de revisión es cierto según la fuente. No falta ningún flag de los que el auditor pudo comprobar.

---

## 1. placsp-1044-20825532 (IHOBE, expediente 1952)

Flags de la ficha: `rectification_on_date`. Fuente: entrada `/20825532` en `PlataformasAgregadasSinMenores_20261128_030105.atom` y en las versiones de los feeds 20261103, 20261117, 20261120_3, 20261126 y 20261128.

| Campo / flag | Valor en la ficha | Resultado | Evidencia literal (cita o campo XML, archivo, página) |
|---|---|---|---|
| review_flag `rectification_on_date` (existencia) | rectification_on_date | OK | Cinco `ValidNoticeInfo` DOC_CN posteriores a la inicial (2026-11-02): 2026-11-16, 2026-11-18, 2026-11-24, 2026-11-25, 2026-11-27. La inicial no se repite el mismo día. |
| Ausencia de `minor_contract` | — | OK | `cbc:ProcedureCode` = 1 (Abierto) en todas las versiones. No aplica. |
| Motivo «cambia datos» de la definición del flag | «cambia datos» | NO_COMPROBABLE | El XML no dice qué cambió (el detalle «está en la plataforma»). Indicio: el `cbc:URI` del PCAP cambia en cada versión del feed (`idFichero` 13739947, 13876378, 13901510, 14010516, 14032068). Eso sugiere reemplazo de documentos, pero no lo prueba. |
| Título | «Servicio de mantenimiento, desarrollos evolutivos, actualizaciones y soporte y acompañamiento al usuario para Microsoft Dynamics 365 Business Central» | OK | `cbc:Name` de `cac:ProcurementProject` y `atom:title`, idénticos. |
| Órgano de contratación | Sociedad Pública de Gestión Ambiental, IHOBE, S.A.-Director general | OK | `cac-place-ext:LocatedContractingParty` / `cbc:Name`. Administración «IHOBE, S.A.» en `ParentLocatedParty`. |
| Fecha de publicación inicial | 2026-11-02 | OK | El primer DOC_CN es `IssueDate` 2026-11-02 en `PlataformasAgregadasSinMenores_20261103_030105.atom`. Solo medio «Perfil del contratante». |
| Presupuesto sin IVA | 25200 | OK | `cac:BudgetAmount/cbc:TaxExclusiveAmount` = 25200 (feed 20261128). El PCAP (p. 2) dice que el presupuesto figura en la Carátula, que no está en los documentos. |
| Presupuesto con IVA | null (no disponible) | OK | No hay `cbc:TotalAmount` en el XML. |
| Valor estimado | 75600 | OK | `cbc:EstimatedOverallContractAmount` = 75600. |
| Procedimiento | Abierto (código 1) | OK | `cbc:ProcedureCode` = 1. |
| Tipo de contrato | Servicios (código 2) | OK | `cbc:TypeCode` = 2. |
| CPV | 72000000 | OK | `cbc:ItemClassificationCode` = 72000000. La etiqueta de texto no viene en el XML, solo el código. |
| Estado | EV → «Pendiente de adjudicación» | OK | `cbc-place-ext:ContractFolderStatusCode` = EV. Mapeo en `scraper/lib/codes.ts`. |
| Lotes | ninguno | OK | No hay `cac:ProcurementProjectLot` en el XML. |
| Plazo de presentación | 2026-11-16 12:00 (+01:00) | OK | `cbc:EndDate` 2026-11-16 y `cbc:EndTime` 12:00:00, iguales en todas las versiones. PCAP p. 6 (cláusula 7) cita correctamente el criterio de «se inicia la transmisión». |
| Duración | 12 meses | OK | `cbc:DurationMeasure unitCode="MON"` = 12. |
| NUTS | ES213 | OK | `cbc:CountrySubentityCode` = ES213. |
| Criterios y fórmula | no disponibles | OK | Coherente: ni el PCAP ni el PPT contienen criterios ni fórmula (búsqueda sin resultados en ambos). |
| Nota de `criteria.declared_total` | «Los criterios de adjudicación figuran en el APARTADO “L” de la Carátula» | DISCREPANCIA | Ver Discrepancia D1. |
| Documentos (2 PDF) | PCAP `legal-5dfd804da3`, PPT `technical-8579cb707b` | OK | `documents.json`: `local_path` existe. SHA-256 del fichero = `source_sha256` del texto en ambos casos (d69e34a6…, 64d15b49…). |
| Hash del XML (`DocumentHash`) | «0 coinciden, 0 no coinciden» | OK | El XML de este expediente no trae `DocumentHash`. El 0/0 es correcto. |
| Citas `sources[]` con `doc_id` | 68 citas | OK | `quotes.js`: 68/68 aparecen literales en la página indicada de su `doc_id`. Desglose: 0 dudosas. |
| Ausencia de `unverifiable` | — | OK | Hay documentos descargados y los importes del XML coinciden con los pliegos (sin contradicciones). |

---

## 2. placsp-1044-20997798 (AMTEGA, PcPG/2026/829643)

Flags de la ficha: `unverifiable`. Fuente: entrada `/20997798` en `PlataformasAgregadasSinMenores_20261126_030048_4.atom` (única versión).

| Campo / flag | Valor en la ficha | Resultado | Evidencia literal (cita o campo XML, archivo, página) |
|---|---|---|---|
| review_flag `unverifiable` | unverifiable | OK | No hay `cac:LegalDocumentReference` ni `cac:TechnicalDocumentReference` en el XML. El lote `ID_LOTE` 0 no tiene `cac:BudgetAmount`. El importe total (319730.4) supera el límite de 70000 de `scrape-review.json`, así que el importe por lote no se puede comprobar. Coherente con la definición del flag. |
| Ausencia de `minor_contract` | — | OK | `ProcedureCode` = 1 (Abierto). |
| Título | «AMT-2027-0017: Servicio de evolución, mantenimiento y soporte técnico especializado del sistema de gestión de toponímia.» | OK | `atom:title` y `cbc:Name` idénticos. |
| Órgano de contratación | AMTEGA, dir3 A12019976, perfil N=215 | OK | `cbc:Name`, `DIR3` = A12019976, `ID_OC_PLAT` = 215 (URL `consultaOrganismo.jsp?N=215`). |
| Fecha de publicación inicial | 2026-11-24 | DISCREPANCIA | Ver Discrepancia D2. |
| Presupuesto sin IVA | 319730.4 | OK | `cbc:TaxExclusiveAmount` = 319730.4. |
| Presupuesto con IVA | null | OK | No hay `cbc:TotalAmount` en el XML. |
| Valor estimado | 634176 | OK | `cbc:EstimatedOverallContractAmount` = 634176. |
| Lote L0 | título «L0 - AMT-2027-0017: … sistema de g ...» | OK | `cac:ProcurementProjectLot`, id 0; el título está truncado con «...» también en el XML. Sin importe de lote en el XML (es el caso que activa `unverifiable`). |
| Procedimiento | Abierto (1) | OK | `ProcedureCode` = 1. |
| Tipo de contrato | Servicios (2) | OK | `TypeCode` = 2. |
| CPV | 72000000 | OK | `ItemClassificationCode` = 72000000. |
| NUTS | ES11 | OK | `CountrySubentityCode` = ES11. |
| Estado | PUB → «En plazo» | OK | `ContractFolderStatusCode` = PUB; `codes.ts`: PUB = «En plazo». |
| Plazo de presentación | 2026-12-28 14:00 | OK | `EndDate` 2026-12-28, `EndTime` 14:00:00. |
| Forma de presentación | «Presentación manual y/o electrónica» | OK | `SubmissionMethodCode` = 3, que `codes.ts` traduce como «Manual y/o electrónica». |
| Criterios, pliegos, garantías, etc. | no disponibles | NO_COMPROBABLE | No hay documentos enlazados en el XML, así que no se pueden contrastar. Se tomó la ausencia de la fuente. |
| Ausencia de rectificaciones | `rectifications` = [] | OK | Solo hay un DOC_CN (2026-11-24). |

---

## 3. placsp-1044-20997799 (SERGAS, PcPG/2026/829642)

Flags de la ficha: `unverifiable`. Fuente: entrada `/20997799` en `PlataformasAgregadasSinMenores_20261126_030048_4.atom` (única versión).

| Campo / flag | Valor en la ficha | Resultado | Evidencia literal (cita o campo XML, archivo, página) |
|---|---|---|---|
| review_flag `unverifiable` | unverifiable | OK | Sin `DocumentReference` en el XML. Lote L0 sin `BudgetAmount`. Importe 644151.11 sobre el límite de 70000. Coherente. |
| Ausencia de `minor_contract` | — | OK | `ProcedureCode` = 1. |
| Título | «AB-ASS1-26-071. Servicio de soporte de segundo nivel de las aplicaciones informáticas gestionadas en él Área Sanitario de Santiago de Compostela y Barbanza» | OK | `atom:title` y `cbc:Name` idénticos. |
| Órgano de contratación | Consellería de Sanidade- SERGAS, dir3 A12003000, perfil N=11 | OK | `cbc:Name` «Consellería de Sanidade- SERGAS»; `DIR3` = A12003000; `ID_OC_PLAT` = 11. |
| Fecha de publicación inicial | 2026-11-24 | DISCREPANCIA | Ver Discrepancia D3. |
| Presupuesto sin IVA | 644151.11 | OK | `TaxExclusiveAmount` = 644151.11. |
| Presupuesto con IVA | null | OK | No hay `TotalAmount`. |
| Valor estimado | 1277655.12 | OK | `EstimatedOverallContractAmount` = 1277655.12. |
| Lote L0 | «L0 - AB-ASS1-26-071. Servicio de soporte de segundo nivel…» | OK | `ProcurementProjectLot` id 0 sin importe. |
| Procedimiento / tipo / CPV | Abierto / Servicios / 72416000 | OK | `ProcedureCode` 1, `TypeCode` 2, `ItemClassificationCode` 72416000. |
| NUTS | ES111 | OK | `CountrySubentityCode` = ES111. |
| Estado | PUB → «En plazo» | OK | `ContractFolderStatusCode` = PUB. |
| Plazo de presentación | 2026-12-22 14:00 | OK | `EndDate` 2026-12-22, `EndTime` 14:00:00. |
| Forma de presentación | «Presentación manual» | OK | `SubmissionMethodCode` = 2 (`codes.ts`: «Manual»). |
| Criterios, pliegos, etc. | no disponibles | NO_COMPROBABLE | Sin documentos enlazados en el XML. |

---

## 4. placsp-1143-21000568 (Consell de l'Audiovisual, CMENOR/2026/CONSE/024)

Flags de la ficha: `minor_contract`, `unverifiable`. Fuente: entrada `/21000568` en `contratosMenoresPerfilesContratantes_20261126_031606_4.atom`.

| Campo / flag | Valor en la ficha | Resultado | Evidencia literal (cita o campo XML, archivo, página) |
|---|---|---|---|
| review_flag `minor_contract` | minor_contract | OK | `cbc:ProcedureCode` = 6, que `scraper/lib/codes.ts` traduce como «Contrato menor». |
| review_flag `unverifiable` | unverifiable | OK | El XML lista 1 documento (INFORME NECESIDAD CMENOR 2026-CONSE-024.pdf) y no está descargado. Coherente. |
| Ausencia de `rectification_on_date` | — | OK | Un solo DOC_CN (2026-11-24). El DOC_CAN_ADJ de la misma fecha es la adjudicación, no una rectificación. |
| Título | «Servicio de comunicación corporativa mediante la web del Consell de l'Audiovisual de la Comunitat Valenciana (CACV) y la red social X» | OK | `atom:title` y `cbc:Name` idénticos. |
| Órgano de contratación | Presidencia del Consell de l'Audiovisual de la Comunitat Valenciana, NIF Q1200471I, dir3 A10039052 | OK | `cbc:Name`, NIF `Q1200471I`, `DIR3` = A10039052 presentes en el XML. |
| Administración | COMUNIDADES Y CIUDADES AUTÓNOMAS | OK | Texto presente en el bloque de clasificación del XML. |
| Fecha de publicación inicial | 2026-11-24 | OK | DOC_CN único, `IssueDate` 2026-11-24, medio «Perfil del contratante». |
| Presupuesto sin IVA | 8388.43 | OK | `TaxExclusiveAmount` = 8388.43. |
| Presupuesto con IVA | 10150 | OK | `TotalAmount` = 10150. |
| IVA e IVA % (calculados) | 1761.57 y 21 | OK | 10150 − 8388.43 = 1761.57. 10150 / 8388.43 = 1.21 (redondeo). Marcados como calculados en la ficha. |
| Valor estimado | 8388.43 | OK | `EstimatedOverallContractAmount` = 8388.43. |
| Duración | 12 meses | OK | `PlannedPeriod` / `DurationMeasure` = 12 MON. |
| Plazo de presentación | 2026-10-27 12:59 | DISCREPANCIA | La ficha copia fielmente `EndDate` 2026-10-27 y `EndTime` 12:59:00. Esa fecha es anterior a la publicación (2026-11-24) y no tiene marca de anomalía. Ver Discrepancia D4. |
| Procedimiento | Contrato menor (6) | OK | `ProcedureCode` = 6. |
| Tipo de contrato | Servicios (2) | OK | `TypeCode` = 2. |
| CPV | 79340000 | OK | `ItemClassificationCode` = 79340000. |
| NUTS | ES522 | OK | `CountrySubentityCode` = ES522. |
| Estado | RES → «Resuelta» | OK | `ContractFolderStatusCode` = RES. |
| Documento `INFORME NECESIDAD…pdf` | estado «unavailable», HTTP 500 | NO_COMPROBABLE | El auditor no tiene red y no repite la descarga. El estado viene del registro del pipeline (`documents.json`: `status` unavailable, nota «HTTP 500»). |
| Lotes | ninguno | OK | No hay `ProcurementProjectLot`. |

---

## 5. placsp-1143-21021735 (FIIBAP, CM 100/2026)

Flags de la ficha: `minor_contract`, `rectification_on_date`. Fuente: entrada `/21021735` en `contratosMenoresPerfilesContratantes_20261128_031124.atom`, más `text/placsp-1143-21021735/*.json` y los PDF de `data/documents/placsp-1143-21021735/`.

| Campo / flag | Valor en la ficha | Resultado | Evidencia literal (cita o campo XML, archivo, página) |
|---|---|---|---|
| review_flag `minor_contract` | minor_contract | OK | `ProcedureCode` = 6 («Contrato menor»). Además, la memoria (p. 1) dice «MEMORIA JUSTIFICATIVA CONTRATO MENOR». |
| review_flag `rectification_on_date` | rectification_on_date | OK | El DOC_CN tiene dos `AdditionalPublicationDocumentReference` con `IssueDate` 2026-11-18 y 2026-11-24. La segunda fecha es posterior a la inicial. La rectificación es real. |
| Ausencia de `unverifiable` | — | OK | Los documentos están descargados y el hash del XML coincide (ver fila «Hash»). |
| Título | «Servicio de  implantación del sistema interno de información (canal de denuncias) de la Fundación» | OK | `atom:title` idéntico, con doble espacio incluido. |
| Órgano de contratación | Patronato de la Fundación para la Investigación e Innovación Biosanitaria de Atención Primaria (FIIBAP), NIF G87300125 | OK | `cbc:Name` y `NIF` = G87300125 en el XML. |
| Administración y ubicación | OTRAS ENTIDADES DEL SECTOR PÚBLICO; Madrid, 28003, ES300 | OK | Texto presente en el XML («OTRAS ENTIDADES DEL SECTOR PÚBLICO», «Madrid», «28003», NUTS ES300). |
| Fecha de publicación inicial | 2026-11-18 | OK | Primer DOC_CN `IssueDate` 2026-11-18, medio «Perfil del contratante». |
| Presupuesto sin IVA | 225 | OK | `TaxExclusiveAmount` = 225. Memoria p. 4: «Importe, IVA no 225,00 € incluido» (cita verificada). |
| Presupuesto con IVA | 272.25 | OK | `TotalAmount` = 272.25. Memoria p. 4: «Importe IVA incluido 272,25 €» (verificada). |
| IVA e IVA % (calculados) | 47.25 y 21 | OK | 272.25 − 225 = 47.25; 272.25 / 225 = 1.21. Marcados como calculados. |
| Valor estimado | 225 | OK | `EstimatedOverallContractAmount` = 225. Memoria p. 4: «Valor estimado, IVA 225,00 € no incluido» (verificada). |
| Duración | 3 meses | OK | `PlannedPeriod` = 3 MON. Memoria p. 3: «Vigencia del contrato: máximo hasta 3 meses desde fecha de» (cita literal). |
| Ejecución / operatividad | 5 de diciembre de 2026 | OK | Memoria p. 3: «proporcionar los accesos correspondientes para el día 5 de diciembre de 2026» (literal). |
| Plazo de presentación | 2026-11-27 12:00 | OK | `EndDate` 2026-11-27 y `EndTime` 12:00:00. |
| Procedimiento / tipo / CPV / NUTS / estado | Contrato menor / Servicios / 72263000 / ES300 / Resuelta | OK | `ProcedureCode` 6, `TypeCode` 2, CPV 72263000, NUTS ES300, `ContractFolderStatusCode` RES. |
| review_flag / documentos: «PCAP descargado» y «PPT descargado» | dos documentos: `legal-fe81708154` (PCAP) y `technical-693b31f282` (PPT) | DISCREPANCIA | Ver Discrepancia D5. Los dos son el mismo archivo. No hay PCAP ni PPT. |
| Hash del XML (`DocumentHash`) | «2 coinciden, 0 no coinciden» | OK | El XML trae `DocumentHash` = `Saj/SkPYorqwUxyI4o9JlLJFjjQ=`. Es el SHA-1 en base64 del PDF local (calculado: `Saj/SkPYorqwUxyI4o9JlLJFjjQ=`). Coincide en los dos documentos. |
| Citas `sources[]` con `doc_id` | 36 citas | DISCREPANCIA | `quotes.js`: 32/36 literales en la página indicada. 4 no son literales. Ver Discrepancia D6. |
| Criterios | 30 técnica (20 + 10) + 70 económica = 100 | OK | Memoria p. 4: «Oferta técnica: hasta 30 puntos», «Oferta económica: hasta 70 puntos», «hasta 20 puntos», «hasta 10 puntos». Subcriterios: 5 × 4 = 20 y 2,5 × 4 = 10. Suma 100 correcta. |
| Fórmula | P = pm × [1 + log(mo / O)] | OK | Memoria p. 5: «P = pm * [1 + log (mo / O ) ]» (literal). |

---

## Discrepancias

Cada una se puede comprobar con la fuente indicada. No se han modificado datos.

**D1. placsp-1044-20825532, nota de `criteria` (menor, texto de nota).**
- Ficha: `criteria.declared_total.note` dice «Los criterios de adjudicación figuran en el APARTADO “L” de la Carátula». La nota de `price_formula` remite también a esa Carátula.
- Fuente: `data/processed/2026-11-24/text/placsp-1044-20825532/legal-5dfd804da3.json`, página 9 (índice 8): «…valores anormales o desproporcionados… se estará a recogido en el APARTADO “L” de la Carátula». El APARTADO L se cita solo para ofertas anormales.
- Búsqueda de «criterios de adjudicación» en el PCAP y en el PPT: sin resultados. No hay ninguna cita que sitúe los criterios en el APARTADO L.
- Efecto: la nota atribuye a la Carátula un contenido que no consta en la fuente. El dato (no disponible) es correcto.

**D2. placsp-1044-20997798, fecha de publicación inicial (con posible efecto en la regla de fecha).**
- Ficha: `basic.publication_date_initial` = 2026-11-24.
- Fuente: `zip1044\PlataformasAgregadasSinMenores_20261126_030048_4.atom`, entrada `/20997798`, bloque `cac-place-ext:ValidNoticeInfo` DOC_CN con dos `AdditionalPublicationStatus`: «Perfil del contratante» con `IssueDate` 2026-11-24, y «DOUE» con `IssueDate` 2026-11-23.
- `scrape-review.json` (key `placsp-1044-20997798`): `initial_any` 2026-11-23, `initial` 2026-11-24 (`initial_source` perfil), `profile_differs` true. Nota del pipeline: «La fecha del perfil del contratante y la de otro medio (DOUE/boletín) no coinciden».
- Regla de `CLAUDE.md` §4: la fecha que cuenta es la de la publicación inicial del anuncio. La menor de las publicaciones DOC_CN de esta entrada es 2026-11-23. La ficha usa 2026-11-24. El supervisor debe decidir cuál es la publicación inicial.
- Este caso no activa ningún review_flag. No está en el motivo de revisión.

**D3. placsp-1044-20997799, fecha de publicación inicial.**
- Mismo caso que D2. Entrada `/20997799` en el mismo feed: DOC_CN con «Perfil del contratante» 2026-11-24 y «DOUE» 2026-11-23. `scrape-review.json`: `initial_any` 2026-11-23, `profile_differs` true.

**D4. placsp-1143-21000568, plazo de presentación anómalo y sin marca.**
- Ficha: `deadline.deadline_iso` = 2026-10-27T12:59:00+01:00 (fuente: `EndDate` 2026-10-27 y `EndTime` 12:59:00).
- Fuente: `zip1143\contratosMenoresPerfilesContratantes_20261126_031606_4.atom`, entrada `/21000568`: `cac:TenderSubmissionDeadlinePeriod/cbc:EndDate` = 2026-10-27. La publicación DOC_CN es 2026-11-24, y la fecha de cierre es anterior a esa publicación.
- La ficha copia el valor sin error de transcripción, pero es imposible en el calendario y el pipeline no lo marca. Hay que revisarlo (posible error en la plataforma).

**D5. placsp-1143-21021735, documentos: «PCAP» y «PPT» son el mismo fichero.**
- Ficha: `documents[0]` = `legal-fe81708154` (tipo PCAP) y `documents[1]` = `technical-693b31f282` (tipo PPT). Ambos con título «01 Memoria Justificativa CM_100_2026_Canal de denuncias_36125206.pdf».
- Ambos ficheros locales (`data/documents/placsp-1143-21021735/legal-fe81708154.pdf` y `technical-693b31f282.pdf`) tienen el mismo SHA-256 `a23ef27f787d737a6907ba82f2ae3a05fd905f208d753f7611e289f7bda8da0f` y el mismo tamaño (306611 bytes). `documents.json` registra el mismo hash para los dos.
- El contenido es una memoria justificativa (página 1: «MEMORIA JUSTIFICATIVA CONTRATO MENOR»). No hay PCAP ni PPT en el expediente.
- Efecto: `verification.checks` dice «PCAP descargado: ✓» y «PPT descargado: ✓», lo que es inexacto. El análisis de «pliegos» se ha hecho sobre la memoria. El XML tiene dos `DocumentIdParam` distintos que apuntan a un fichero con el mismo nombre; el contenido descargado es idéntico en ambos.

**D6. placsp-1143-21021735, cuatro citas no literales en la página indicada.**
Todas están en `data/processed/2026-11-24/text/placsp-1143-21021735/technical-693b31f282.json`, página 4 (índice 3). El texto de la página intercala texto de otra columna de la memoria («Régimen de certificación y pagos», «Criterios de adjudicación»), así que la cita reconstruida no aparece tal cual en el texto extraído:
- `money.payment_method.sources[0]`: «Es decir, una vez implantado el sistema de información y recibida la factura correspondiente». En el texto aparece «…implantado el sistema de / certificación y / información y recibida la factura correspondiente…».
- `money.billing_milestones.sources[0]`: «A la entrega del servicio. Es decir, una vez implantado el sistema de información». Mismo intercalado.
- `criteria.items[0].subcriteria[0].sources[1]`: «Se otorgarán 5 puntos por cada trabajo acreditado hasta un máximo de 4 trabajos.» En el texto aparece «…trabajo acreditado hasta / adjudicación / un máximo de 4 trabajos.»
- `difficulty.factors[1].references[0]`: la misma cita que la anterior.
- El contenido de las citas es correcto. Lo que falla es que la cadena no es literal en el texto extraído. Ver PDF p. 4 para confirmar a mano.

---

## Notas

N1. Verificación «Revisión semántica verificada por el supervisor» con `passed: true` en las cinco fichas, aunque tres tienen detalle «uncertain»: placsp-1044-20997799, placsp-1143-21000568 y placsp-1143-21021735. El check marca como superado algo que la propia ficha indica como no resuelto.

N2. `verification.level` = «fully_verified» en placsp-1044-20825532 y placsp-1143-21021735, pero ambas tienen campos «not_available» o «pending_review» (criterios, presupuesto con IVA en la primera; `what.summary`, IVA y dificultad provisional en la segunda). La etiqueta está sobrevalorada.

N3. `classification.json`: placsp-1044-20825532 y placsp-1044-20997798 aparecen con `status: selected` y `section: review`. Las otras tres aparecen como `uncertain`. El supervisor debe decidir si las dos primeras deben estar seleccionadas o en revisión.

N4. Información de adjudicación no mostrada en las fichas (no es error, para contexto): placsp-1143-21021735 tiene DOC_CAN_ADJ 2026-11-27 y un `LegalMonetaryTotal` con `TaxExclusiveAmount` 165 en `AwardedTenderedProject`. placsp-1143-21000568 tiene DOC_CAN_ADJ 2026-11-24 con adjudicatario «NEXORA SOLUTIONS, S.L.» (nombre de un lote en el XML).

N5. Posible duplicado (fuera de las cinco fichas): «CM 83/2026», id 20952608, en `zip1143\contratosMenoresPerfilesContratantes_20261119_030625_1.atom`. Mismo título exacto que CM 100/2026, mismo órgano (FIIBAP), mismo importe 225 EUR, estado RES. Conviene comprobar si son dos expedientes distintos.

N6. Las etiquetas de texto de CPV y de algunos estados vienen del catálogo del proyecto (`scraper/lib/codes.ts`), no del XML. Solo se han comprobado los códigos.

N7. Los `DocumentHash` del XML son SHA-1 en base64. Verificado en placsp-1143-21021735.

N8. No se ha tocado nada del proyecto. Las únicas escrituras del auditor son este informe y los ficheros temporales del scratchpad (`C:\Users\lPent\AppData\Local\Temp\claude\dae05d87f38acd3d\7d499258-23cd-4911-a665-507a36f296ad\scratchpad\f10\h3\`), incluidos los dos ZIP extraídos (`zip1044`, `zip1143`).

N9. Ningún flag faltante detectado. Ninguna de las cinco fichas tiene un flag que la fuente exija y no esté marcado. El caso más cercano es D4 (anomalía de fecha sin marca), que no es un flag de los definidos.

N10. Incidencia del auditor: durante la extracción de los ZIP escribí por error en una ruta sin letra de unidad y se creó un árbol de 144 ficheros bajo `C:\c\Users\lPent\AppData\Local\Temp\claude\...` (copias de los XML de los ZIP, no del proyecto). Intenté borrar `C:\c` y el borrado fue bloqueado por la comprobación de seguridad. No se ha reintentado ni se ha usado otra herramienta. **Hay que borrar `C:\c` a mano.** Las copias correctas están en el scratchpad, `f10\h3\zip1044` y `f10\h3\zip1143`.
