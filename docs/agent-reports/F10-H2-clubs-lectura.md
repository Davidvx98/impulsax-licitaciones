# F10-H2 · Auditoría mecánica campo a campo · Clubes de lectura (placsp-643-21009879)

Expediente 300/2026/00590 · Área de Gobierno de Cultura, Turismo y Deporte (Madrid) · Auditor: F10-H2 (Haiku, mecánico, independiente de la ficha y de auditorías previas).

## Qué se revisó y con qué método

- **Ficha**: copia en `scratchpad/f10/in/placsp-643-21009879.json`. Comprobado que es idéntica (deep-equal) a la entrada `basic.id = placsp-643-21009879` de `data/processed/tenders.json`.
- **Textos por página**: `data/processed/2026-11-24/text/placsp-643-21009879/` (PCAP `legal-5e4e059f0a`, PPT `technical-09ed5ca28c`, memoria `general-a827774b21`, acuerdo de iniciación `general-b07ceaf036`, aprobación `general-dcb324deab`). Página 1 = índice 0.
- **Originales**: PDF y `.bin` en `data/documents/placsp-643-21009879/`. Los tres `.bin` tienen cabecera `%PDF-1.7` (son PDF aunque la extensión sea `.bin`); se leyeron como PDF con PyMuPDF sin ejecutarlos. PyMuPDF se usó desde `.venv` del proyecto con `python -I` (no hay PyMuPDF en el Python del sistema).
- **XML oficial**: el ZIP `data/raw/placsp/643/zip/licitacionesPerfilesContratanteCompleto3_202611@20261129.zip` se extrajo (solo el miembro `licitacionesPerfilesContratanteCompleto3_20261126_205008_15.atom`) a `scratchpad/f10/h2/xml/`. La entrada `.../licitacionesPerfilContratante/21009879` está en la línea 8833 a 9152.
- **Metadatos**: `data/processed/2026-11-24/documents.json` (clave `placsp-643-21009879`) y `data/processed/2026-11-24/scrape-candidates.json`.
- **Citas**: script `scratchpad/f10/h2/check_citas.js` (recorre todos los `sources[]` y `references[]` con `doc_id` y `quote`; normaliza espacios; comprueba la cita en la página `page` indicada).
- **Hashes y páginas**: `scratchpad/f10/h2/pdfcheck.py` y `bincheck.py` (PyMuPDF). Imagen de la fórmula renderizada en `scratchpad/f10/h2/p41_formula.png` y leída visualmente.
- **Negativos** («no hay solvencia», «no hay garantía»): búsqueda por palabras clave en PCAP, PPT, memoria y acuerdos.
- **Puntos del baremo**: suma calculada a partir de los máximos del pliego y del XML.

Los datos del XML se contrastaron directamente con el fichero extraído, no con el `record` de `scrape-candidates`.

## Tabla de comprobaciones

| Campo | Valor en la ficha | Resultado | Evidencia literal (cita, documento, página) |
|---|---|---|---|
| basic.publication_date_initial | 2026-11-24 | OK | XML, entrada 21009879: `ValidNoticeInfo` DOC_CN `IssueDate` 2026-11-24 («Perfil del contratante»). `scrape-candidates` publication.initial = 2026-11-24. El `<updated>` es 2026-11-24T09:03 (concepto distinto; coincide en fecha). Sin rectificaciones (solo DOC_CD y DOC_CN). |
| basic.expediente | 300/2026/00590 | OK | XML `ContractFolderID` 300/2026/00590. PCAP p.1 «Expediente 300/2026/00590». |
| basic.title_full | Contrato de suministro de una plataforma para la gestión de clubs de lectura virtuales y las licencias de ebooks necesarias para su desarrollo | OK | XML `cbc:Name` (mismo texto con espacio final). PCAP p.35 «TÍTULO: CONTRATO DE SUMINISTRO DE UNA PLATAFORMA...». |
| basic.contracting_body (nombre, NIF, DIR3, perfil) | Área de Gobierno de Cultura, Turismo y Deporte; P2807900B; LA0007396; URL de perfil | OK | XML: nombre, `PartyIdentification` NIF P2807900B, DIR3 LA0007396, `BuyerProfileURIID` idéntico. Ver Notas: el PCAP p.36 identifica otro órgano de contratación. |
| basic.location (ciudad, CP, NUTS) | Madrid; 28014; ES300 | OK | XML `PostalZone` 28014; `CountrySubentityCode` ES300. |
| basic.administration_type / autonomous_community | ENTIDADES LOCALES / Comunidad de Madrid | OK | XML `ParentLocatedParty` (ENTIDADES LOCALES, Comunidad de Madrid). |
| basic.procedure.code | 14 | OK | XML `cbc:ProcedureCode` 14. |
| basic.procedure.label | Abierto simplificado abreviado | DISCREPANCIA | PCAP p.10: «...el contrato se adjudicará por procedimiento abierto simplificado sumario...». Ver Discrepancias D1. |
| basic.contract_type (código 1, Suministros) | Suministros | OK | XML `TypeCode` 1 y `SubTypeCode` 1. PCAP p.35 a p.60 cabecera «SUMINISTRO: ABIERTO SIMPLIFICADO SUMARIO SIN LOTES». Ver Notas (el PCAP p.50 y el PPT p.6 dicen «contrato de servicios»). |
| basic.cpv | 30211300 Plataformas informáticas. | OK | XML `ItemClassificationCode` 30211300. PCAP p.35 §1.2 «Código/s CPV: 30.211300-4. Plataformas informáticas.» |
| basic.status (PUB, En plazo) | PUB; En plazo | OK | XML `ContractFolderStatusCode` PUB. «En plazo» es derivado: plazo 2026-12-11 posterior a la fecha de revisión 2026-11-29. |
| basic.official_url | URL detalle_licitacion idEvl=8B%2BBQLiuBxw3vLk2DU2Ddg%3D%3D | OK | XML `<link href>` idéntico; `scrape-candidates` official_url idéntico. |
| basic.platform / basic.source_feed | PLACSP; ATOM leído del ZIP | OK | La entrada 21009879 está en el miembro `licitacionesPerfilesContratanteCompleto3_20261126_205008_15.atom` del ZIP `..._202611@20261129.zip`. |
| basic.lots | [] (sin lotes) | OK | PCAP p.35 §1.4 «División en lotes: NO». XML sin criterios por lote. |
| money.budget_without_tax | 28820.96 EUR | OK | PCAP p.37 §5 «Presupuesto (IVA excluido): 28.820,96 euros». XML `TaxExclusiveAmount` 28820.96. Acuerdo `general-b07ceaf036` p.1 «con un presupuesto de 28.820,96 euros». Desglose PCAP p.38: 25.964,83 + 2.856,13 = 28.820,96 (cálculo). |
| money.vat_amount | 6052.4 | OK | PCAP p.37 §5 «IVA: 6.052,40 euros [Tipo/s:21%]». 21 % de 28.820,96 = 6.052,40 (cálculo). |
| money.vat_rate | 21 | OK | PCAP p.37 §5 «[Tipo/s:21%]». |
| money.budget_with_tax | 34873.36 EUR | OK | PCAP p.37 §5 «Presupuesto base de licitación: 34.873,36 euros, IVA incluido.» XML `TotalAmount` 34873.36. Aprobación `general-dcb324deab` p.1 «34.873,36 euros». |
| money.estimated_value | 57641.92 EUR (incluye prórroga) | OK | PCAP p.37 §4 «Valor estimado: 57.641,92 euros, IVA excluido.» y «Se incluye en el valor estimado la prórroga del contrato.» XML `EstimatedOverallContractAmount` 57641.92. Igual a 2 x 28.820,96 (cálculo). |
| money.duration (24 meses) | 24 | OK | PCAP p.39 §8 «Plazo Total: 24 meses, computables desde la fecha establecida en la notificación de la adjudicación». XML `DurationMeasure` 24 MON. |
| money.execution_period (inicio previsto 1-12-2026) | 24 meses desde la notificación; inicio previsto 1 dic 2026 | OK | PCAP p.39 §8 «estando previsto su inicio el 1 de diciembre de 2026». XML `StartDate` 2026-12-01. Ver Notas (anualidades con IVA). |
| money.extensions | Prórroga hasta 24 meses; máximo 4 años | OK | PCAP p.39 §8 «Podrá prorrogarse hasta 24 meses. La duración máxima del contrato, incluida la prórroga será 4 años». XML `ContractExtension`. |
| money.payment_method | Factura trimestral = importe adjudicado / 8; pago a 30 días | OK | PCAP p.38 §7 «Se formalizará una factura con periodicidad trimestral. El importe de la factura será el resultado de dividir el importe adjudicado entre 8.» PCAP p.21 cláusula 25 «treinta días». |
| money.partial_payments | Sin plazos parciales ni recepciones parciales | OK | PCAP p.39 §8 «Plazos Parciales: NO Recepciones parciales: NO». |
| money.billing_milestones | null (not_specified) | OK | No aparecen hitos de facturación; el pago es trimestral (PCAP p.38 §7). |
| money.guarantees | null (not_specified) | OK | Búsqueda de «garantía provisional», «garantía definitiva» y «fianza» sin resultados en PCAP, PPT, memoria y acuerdos. PCAP p.50 §24 «No se determina por los siguientes motivos». |
| criteria.items[0] Oferta económica | 35 pts; tipo price | OK | PCAP p.40 «1.Oferta económica. Hasta 35 puntos» y «Se asignarán 35 puntos a la proposición que oferte el mayor porcentaje de descuento». XML `WeightNumeric` 35. |
| criteria.items[1] Plazo de resolución de incidencias | 20 pts | OK | PCAP p.41 «2.1 Plazo de resolución de incidencias: Hasta 20 puntos». XML: 12 (2.1.1) + 6 (2.1.2) + 2 (2.1.3) = 20. |
| criteria 2.1.1 (incidencias alta, 12 pts) | Tramos 12 / 10 / 8 | OK | PCAP p.41 «Respuesta en menos de 1 hora: 12 puntos.»; «...igual o superior a 1 hora e inferior a 2: 10 puntos.»; «...2 horas e inferior a 3: 8 puntos.» |
| criteria 2.1.2 (incidencias media, 6 pts) | Tramos 6 / 4 / 3 | OK | PCAP p.41 «Respuesta en menos de 8 horas: 6 puntos.»; «...8 horas e inferior a 12: 4 puntos.»; «...12 horas e inferior a 24: 3 puntos.» |
| criteria 2.1.3 (incidencias baja, 2 pts) | Tramos 2 / 1 | OK | PCAP p.42 «Respuesta en menos de 24 horas: 2 puntos.»; «...inferior a 72: 1 punto.» |
| criteria.items[2] Plazo de disponibilidad de ebooks | 15 pts; tramos 15/10/5/3/1/0 | OK | PCAP p.42 «2.2 Plazo de disponibilidad de libros electrónicos: Hasta 15 puntos» y tramos (menos de 8 h: 15; 8-12: 10; 12-16: 5; 16-20: 3; 20-24: 1; 24 h: 0). XML `WeightNumeric` 15. |
| criteria.items[3] Contenidos adicionales | 30 pts (4 x 7,5) | OK | PCAP p.42 «2.3 Contenidos adicionales de la plataforma: Hasta 30 puntos». PCAP p.43: cuatro apartados de 7,5 puntos. XML `WeightNumeric` 30. |
| criteria: suma de puntos y total | 100 (declared_total, pending_review) | OK | El pliego no escribe la cifra «100». Máximos declarados: 35 (p.40) + 65 «Hasta 65 puntos» (p.41) = 100. Desglose 20 + 15 + 30 = 65. XML: 35 + 15 + 12 + 2 + 30 + 6 = 100. El estado pending_review es correcto. |
| criteria.items[*].kind (automático / precio / improvements) | Ver valores | OK | PCAP p.40 «Criterios valorables en cifras o porcentajes»; no hay criterios de juicio de valor. «improvements» es terminología de la ficha, no del pliego. |
| criteria.price_formula.formula_original | Y = M x X/K | OK | Fórmula en imagen (PCAP p.41, imagen xref 38; render en `scratchpad/f10/h2/p41_formula.png`): Y = M x X/K, con X/K como fracción. La «x» es la letra x como multiplicador. Linearización equivalente. |
| criteria.price_formula variables | Y, M, X, K | OK | PCAP p.41 «Y: Puntuación resultante de la oferta a valorar»; «M= Máxima puntuación a otorgar (35 puntos).»; «X: Descuento ofertado sobre el PBL sin IVA.»; «K: Mayor descuento ofertado de las ofertas admitidas». |
| criteria.abnormal_low.value.pliego_text | Texto literal de los tres supuestos | OK | Literal en PCAP p.44 (comprobado con normalización de espacios: coincide íntegro). |
| criteria.abnormal_low.procedure (bajas adicionales y 5 días) | 0,40 / 0,10 / 0,03 como máximo; 0,50 ebooks; 0,10 x 4; 5 días hábiles | OK | PCAP p.43-44 §15: gravedad alta «Un 0,40%», media «Un 0,10%», baja «Un 0,03%»; disponibilidad «a. Un 0,50%»; contenidos «Un 0,10%» x 4. PCAP p.44 «Plazo para la justificación de la anormalidad de la oferta: 5 días hábiles». |
| criteria.abnormal_low.legal_reference | art. 149.2 LCSP (cláusula 17); cláusula 21 | OK | PCAP p.10 cláusula 17 «...artículo 149.2 LCSP»; PCAP p.13 cláusula 21 (citada en la sección Citas). |
| deadline.date | 2026-12-11 | OK | XML `TenderSubmissionDeadlinePeriod/EndDate` 2026-12-11 (también `DocumentAvailabilityPeriod`). |
| deadline.time | 23:59:00 | OK | XML `TenderSubmissionDeadlinePeriod/EndTime` 23:59:00. |
| deadline.timezone | Europe/Madrid | NO_COMPROBABLE | El XML no indica zona horaria. Ningún documento del expediente la menciona (búsqueda de «hora peninsular», «hora oficial», «hora de Madrid» sin resultados). La ficha la justifica con SOURCES.md y con el HTML del expediente, que no están en mi lista de lectura ni he podido abrir. |
| deadline.deadline_iso | 2026-12-11T23:59:00+01:00 | OK | Fecha y hora del XML. El desfase +01:00 es el de Madrid en diciembre (cálculo). La zona en sí es NO_COMPROBABLE (fila anterior). |
| deadline.submission_platform | PLACSP | OK | PCAP p.11 cláusula 18: «...presentación de la oferta en PLACSP...». |
| deadline.submission_procedure | Único archivo; envío en dos fases con plazo de 24 horas; sobre cerrado al Registro si no se completa en la plataforma | OK | PCAP p.11 cláusula 18 «en un plazo máximo de 24 horas; de no efectuarse esta segunda remisión en el plazo indicado, se considerará que la oferta no ha...». PCAP p.40 §13 «Único sobre o archivo electrónico». PCAP p.11 «Los licitadores deberán enviar, en sobre cerrado, el dispositivo...». |
| deadline.submission_url | null (not_specified) | OK | Ningún documento da URL de presentación. El XML tiene `EndpointID` https://contrataciondelestado.es (genérico). Coherente con la ficha. |
| deadline.rectifications | [] | OK | XML `ValidNoticeInfo` solo DOC_CD y DOC_CN (2026-11-24). `scrape-candidates` rectification_dates []. |
| deadline.required_documentation | Sobre único, UTE, vinculadas, 7 días hábiles | OK | PCAP p.12 cláusula 20 «Dentro de este sobre los licitadores deberán incluir:»; PCAP p.16 cláusula 23 «Además, en el plazo de 7 días hábiles, deberá presentar cualquier otra documentación...». |
| solvency.economic / technical / prior_experience / certifications / guarantees | null (not_specified) | OK | La palabra «solvencia» no aparece en PCAP, PPT, memoria ni acuerdos. PCAP p.40 §11 «Habilitación empresarial. Procede: NO» y §12 «Pólizas de seguros. Procede: NO». No hay certificaciones exigidas para la oferta (el ENS es obligación de ejecución). |
| solvency.min_staff / qualifications | Equipo suficiente, sin número mínimo; formación de grado universitario, FP u otras afines | OK | PPT p.4 §4 «un equipo de trabajo suficiente y debidamente cualificado...»; «Se considerará adecuada, según corresponda, la formación de grado universitario...». |
| solvency.registries (Registro Oficial de Licitadores) | Inscripción a la fecha final, o solicitud acreditada | OK | PCAP p.9 cláusula 14: «deberán estar inscritos en el correspondiente Registro Oficial de Licitadores...»; «...también se considerará admisible la proposición del licitador que acredite haber presentado la solicitud de inscripción...». |
| solvency.security_ens | ENS categoría MEDIA; CCN-STIC 803 | OK | PPT p.11 «El Esquema Nacional de Seguridad (ENS), aprobado por el Real Decreto...»; PPT p.12 «...según la categoría MEDIA. El adjudicatario deberá realizar un análisis de riesgos conforme a la guía CCN- STIC 803». Diferencia menor: el PPT escribe «CCN- STIC» con espacio. |
| solvency.exclusion_risks[0] (inscripción en el Registro) | Requisito | OK | PCAP p.9 cláusula 14 (ver fila anterior). |
| solvency.exclusion_risks[1] (terceros Estados) | Sin acuerdo internacional: no pueden participar | OK | PCAP p.36 §1.8 «NO tienen derecho a participar en la licitación al no ser signatario de un acuerdo internacional...». |
| solvency.exclusion_risks[2] (declaración responsable) | Anexo II | OK | PCAP p.53 Anexo II «no está incurso en prohibición de contratar alguna...». PCAP p.12 cláusula 20 «no aceptándose aquellas que contengan omisiones, errores o tachaduras...». |
| solvency.exclusion_risks[3] (certificaciones AEAT/TGSS; 3 %) | Penalidad del 3 % del presupuesto base sin IVA | OK | PCAP p.18 cláusula 23 «Certificación positiva expedida por la Agencia Estatal de la Administración tributaria...». PCAP p.19: «...procediéndose a exigirle el importe del 3% del presupuesto base de licitación, IVA excluido, en concepto de penalidad». |
| solvency.exclusion_risks[4] (discapacidad 2 %, 50 o más) | Declaración en Anexo II | OK | PCAP p.53 Anexo II «Emplea a 50 o más trabajadores... Cumple con la obligación de que entre ellos, al menos, el 2% sean trabajadores con discapacidad...». |
| what.summary (texto) | Arrendamiento de plataforma SaaS; 24 meses + 24; memoria: proveedor propietario del software; 65 de 100 puntos | OK | PCAP p.35 §1.1 «Arrendamiento de una plataforma...»; PCAP p.39 §8 (duración). Memoria p.2 «...al ser el propietario el software». Ver Notas (la cita de la ficha no contiene «propietario»). |
| what.main_tasks | Salas con lectura mensual de octubre a junio (3 títulos al mes en total); préstamo; asistencia técnica | OK | PPT p.2 «Se realizará una lectura mensual por cada sala del club de lectura de octubre a junio (3 títulos al mes en total)». PPT p.3 «...asistencia técnica (telefónica, por correo...)». |
| what.functionalities | 365 días / 24 h; código numérico; perfiles; imagen corporativa; ayuda guiada; 3 clubes y 500 usuarios; chat, foro, histórico; marketplace epub/PDF con DRM o streaming | OK | PPT p.1 «Será accesible a través de internet los 365 días del año, los 7 días de la semana y las 24 horas del día»; «...requisitos de imagen corporativa del Ayuntamiento de Madrid»; PPT p.2 «...al menos 3 clubes de lectura de forma simultánea para 500 usuarios/as concurrentes por cada uno»; «...ayuda guiada a los administradores/as»; «...histórico de lecturas y actividades...»; «...DRM y/o tecnología en streaming». |
| what.mandatory_technologies | RD 1112/2018; ENS MEDIA; TLS 1.2 y security.txt RFC 9116 sin acuerdo con IAM; formación en Teams; CPV | OK | PPT p.1 «...RD 1112/2018, de 7 de septiembre...»; PPT p.12 «...TLS 1.2 o superior...», «...ruta /.well-known/security.txt... RFC 9116» y «no exista acuerdo previo con IAM»; PPT p.3 «...a través de la herramienta de Microsoft Teams»; PCAP p.35 CPV. |
| what.maintenance (estado contradictory) | Responsabilidad de mantenimiento; incidencias 3 h / 24 h / 72 h | OK | PPT p.3 «El contratista será responsable del mantenimiento de la plataforma durante el tiempo contratado...»; PCAP p.36 §1.4 «...mantenimiento, software y licencias debe realizarse por un solo empresario y desarrollador...»; PCAP p.38 §5 «Incluye mantenimiento: NO». Contradicción real de los documentos; el estado es correcto. Incidencias: PPT p.3 «máximo 3 horas», «máximo 24 horas», «máximo 72 horas». |
| what.deliverables | Licencias en 24 h; copias diarias 7 días; informe de obligaciones sociales; datos abiertos con serie histórica | OK | PPT p.3 «...plazo máximo de 24 horas» y «copias de seguridad diarias con períodos de retención de 7 días»; PPT p.5 §6 «...un informe relativo al cumplimiento de las obligaciones sociales...»; PPT p.10 «...junto con sus metadatos, incluyendo la serie histórica de la información...». |
| what.training | Bolsa de 12 h/año; formación de 3 h en los 3 primeros meses (condición especial de ejecución) | OK | PPT p.3 «Habrá una bolsa de 12 horas/año...». PCAP p.45 §16 «...con una duración mínima de 3 horas...»; «...durante los tres primeros meses de ejecución del contrato». |
| what.integrations | FACe > 5.000 EUR; identidad corporativa o Cl@ve; tenant Microsoft; API de datos; integración automática de ebooks | OK | PCAP p.39 §7 «...remitirlas al Ayuntamiento de Madrid a través de FACe en tanto el importe de éstas sea superior a 5.000 euros.»; PPT p.12 «...Plataforma de Identidad Corporativa del Ayuntamiento de Madrid o el sistema estatal Cl@ve...»; PPT p.14 «...será el adjudicatario el encargado de gestionar su inclusión en él»; PPT p.9 «...a través de las API adecuadas...»; PPT p.2 «...se integren de forma automática con el club de lectura». |
| what.security | PoC ENS; datos cifrados en tránsito; registros 2 años; EDR; CCN-STIC-817; RGPD y LO 3/2018 | OK | PPT p.11 «...Punto de Contacto (PoC)... conforme al artículo 13 del ENS»; PPT p.12 «La información no pública deberá cifrarse en tránsito fuera del Ayuntamiento.»; PPT p.13 «Cada recurso de computación deberá contar con un sistema EDR activo...», «...durante al menos dos años...», «...guía CCN-STIC-817»; PPT p.8 «...Ley Orgánica 3/2018... y al Reglamento (UE) 2016/679». |
| what.staffing | Equipo suficiente; coordinador técnico o responsable y sustituto; formación adecuada | OK | PPT p.4 §4 «un equipo de trabajo suficiente y debidamente cualificado...»; §5 «designará como interlocutor una persona como coordinador técnico o responsable, así como un...»; PPT p.4 «...sustituciones necesarias...». |
| what.accessibility | RD 1112/2018; diseño móvil y navegadores; criterios de accesibilidad universal (cláusula 6.b) | OK | PPT p.1 «Deberá cumplir con los requisitos exigidos en el RD 1112/2018...»; PPT p.5 §6 b) «...los criterios de accesibilidad universal y de diseño universal...». |
| documents[] (7 entradas: id, tipo, título, url_official, sha256, estado) | 5 descargados y 2 no disponibles | OK | Comparado con `documents.json` (clave placsp-643-21009879): mismos id, type, title, url_official, sha256 y status en las 7 entradas. |
| documents legal-5e4e059f0a: páginas y hash | 60 páginas; sha256 7bc9fa6a... | OK | PyMuPDF: 60 páginas. sha256 7bc9fa6a096d445397efbc211f9001aa6b76c0df5a11439633e33791cd70b4aa (igual que la ficha). SHA-1 en base64 H5cvQT61BkaIa0pfVqo9IQeGYVI= = `DocumentHash` del XML. |
| documents technical-09ed5ca28c: páginas y hash | 14 páginas; sha256 14cca84e... | OK | PyMuPDF: 14 páginas. sha256 igual que la ficha. SHA-1 base64 OPa2pjSB3llT1yGJAFe68/D9TSY= = `DocumentHash` del XML. |
| documents general-a827774b21, general-b07ceaf036, general-dcb324deab: páginas y hash | 2 páginas cada una; sha256 igual | OK | Son PDF (cabecera %PDF-1.7, extensión .bin). PyMuPDF por flujo: 2 páginas cada uno. sha256 4126503a..., 9de379c9..., 63ab0702... iguales que la ficha. No ejecutados. |
| documents general-06c03e95f4, general-1163e1db40 (no disponibles) | unavailable (HTTP 500) | OK | `documents.json`: status unavailable, http_status 500 en ambos. |
| verification.checks[1] y verification.level | checks[1] passed = true con detail «uncertain»; level fully_verified | DISCREPANCIA | Ver D2. |
| review_flags | [] | DISCREPANCIA | Ver D3. |
| difficulty.* (puntuaciones, factores) | Ver valores | NO_COMPROBABLE | Valoración de IA (`origin` ai_generated, la ficha lo declara). No es dato oficial. Sus citas sí se comprobaron (sección Citas). |

## Discrepancias

**D1. basic.procedure.label**
- Ficha: «Abierto simplificado abreviado».
- Original: `legal-5e4e059f0a`, PCAP, p. 10 (cláusula 10 del Anexo I): «...de conformidad con lo dispuesto en el artículo 159.6 LCSP, el contrato se adjudicará por procedimiento abierto simplificado sumario, de acuerdo con lo establecido en el apartado 10 del Anexo I al pliego...». También PCAP p. 39 §10: «Procedimiento: abierto simplificado sumario.» Y la cabecera de todas las páginas del Anexo I: «SUMINISTRO: ABIERTO SIMPLIFICADO SUMARIO SIN LOTES».
- Por qué difiere: la etiqueta de la ficha no coincide con la denominación del pliego. El código PLACSP 14 (XML `ProcedureCode` 14) sí coincide con la ficha. La palabra «abreviado» no aparece en ningún documento del expediente. Parece que la etiqueta viene de una tabla de códigos, no del expediente. Decide el supervisor si se usa la denominación del pliego («sumario») o se marca la etiqueta como derivada del código.

**D2. verification.checks[1] (y verification.level)**
- Ficha: check «Revisión semántica verificada por el supervisor» con `passed: true` y `detail: "uncertain · Suministro de una plataforma... Comprobar en el pliego."`. El `level` es `fully_verified`.
- Original: `data/processed/2026-11-24/documents.json`, clave placsp-643-21009879: `classification_status: "uncertain"`.
- Por qué difiere: el check aparece como aprobado mientras su propio detalle dice «uncertain» y el documento de clasificación lo mantiene como incierto. Por eso el nivel `fully_verified` está sobrestimado para este punto.

**D3. review_flags**
- Ficha: `review_flags = []`.
- Original: `documents.json` → `classification_status: "uncertain"`. `scrape-candidates.json` → notes del candidato: «Señal débil: solo palabras clave de peso 1 (revisión semántica obligatoria)».
- Por qué difiere: la ficha no levanta ninguna marca de revisión pese a que el propio sistema marca la revisión semántica como obligatoria. No es un dato erróneo, pero el estado de revisión no está reflejado.

## Citas

Resultado del punto 11 (script `scratchpad/f10/h2/check_citas.js`, resultados en `scratchpad/f10/h2/citas.json`):

- **Citas con quote en documentos**: 120 (105 en `sources[]` y 15 en `references[]` de `difficulty.factors`).
  - **Coinciden**: 120 de 120, tras normalizar espacios. Ninguna diferencia menor de comillas, guiones ni saltos de línea en las citas.
  - **No coinciden**: 0.
- **Citas al XML oficial (`doc_type` XML_PLACSP, sin `doc_id`)**: 8 entradas. 7 con quote (28820.96, 34873.36, 57641.92, 2026-12-11 x2, 23:59:00 x2 y 2026-12-11 en `date`) están en el bloque de la entrada 21009879 del ATOM: **7 de 7 OK**. Una (`deadline.timezone`) no tiene quote y el XML no tiene zona horaria.
- **Entradas con `doc_id` sin quote**: 36. Son 35 entradas `not_specified` (documentos consultados sin cita: money.billing_milestones, deadline.submission_url y solvency.*) y `criteria.price_formula.sources[0]` (fórmula en imagen, página 41, sin quote). Estas no tienen cita literal que comprobar. Los negativos se verificaron por búsqueda de palabras clave (ver tabla) y la fórmula visualmente.
- **Comprobaciones de página**: todas las citas del script se encuentran en la página indicada. Ninguna aparece solo en otra página.
- **Página 44**: los textos de la ficha que citan la página 44 (tres citas de §15 y la cita de `abnormal_low`) coinciden en ambos extractores. Ver Notas.

## Notas

1. **Texto extraído del PCAP p. 44**: el texto almacenado difiere de una re-extracción con PyMuPDF solo en las etiquetas de fila de la tabla de bajas (p. ej. «Plazo de disponibilidad de libros electrónicos», «Contenidos adicionales de la plataforma»), que aparecen desordenadas o duplicadas. Las cifras y reglas son idénticas. Las citas de la ficha en p. 44 están presentes en ambos textos.
2. **Tipo de contrato dentro del pliego**: la cabecera dice SUMINISTRO y el XML tiene `TypeCode` 1 (Suministros). Pero el PCAP p. 50 §24 dice «un contrato de servicios de arrendamiento de una plataforma informática» y el PPT p. 6 dice «el presente contrato de servicios». La ficha no lo señala. Es una incoherencia de los documentos, no de la ficha.
3. **Órgano de contratación**: la ficha usa el del XML (Área de Gobierno, LA0007396, NIF P2807900B). El PCAP p. 36 §2 indica «Órgano de contratación: Director General de Bibliotecas, Archivos y Museos», DIR3 LA0000826. La ficha no lo recoge.
4. **Anualidades**: la tabla del PCAP p. 38 §5 indica «(IVA incluido)». La ficha no lo dice. Comprobado: 4 facturas trimestrales al año de (28.820,96 / 8) x 1,21 = 4.359,17 cada una, que suman 17.436,68. El cuadre de la ficha es correcto.
5. **Paráfrasis de la memoria**: la ficha dice que «la memoria dice que el proveedor es el propietario del software». La memoria p. 2 dice «...al ser el propietario el software». La cita de la ficha (`general-a827774b21` p. 2) no contiene la palabra «propietario». La idea sí está en la memoria, pero la cita no la respalda literalmente.
6. **Puntos del baremo**: el pliego no escribe el total «100». Lo único literal son «Hasta 35 puntos» (p. 40) y «Hasta 65 puntos» (p. 41), que suman 100. La ficha lo marca `pending_review` y es coherente con ello.
7. **Zona horaria del plazo**: no comprobable (ver tabla). Si el supervisor quiere confirmarla, hace falta el HTML del expediente o la fuente que cita la ficha.
8. **Difficulty**: estimación de IA declarada como tal. Solo se comprobaron sus citas y las fechas en que se apoya.
9. **Nota de borrador en criteria.abnormal_low**: la ficha dice que el texto del borrador alteraba la tercera regla y que se corrigió con el pliego. No es verificable con los documentos disponibles; la versión del pliego es la que consta en el PCAP p. 44 (coincide con la ficha).
10. **Estudio económico**: no disponible (HTTP 500, `documents.json`). La ficha lo dice bien: no se puede separar el coste de la plataforma del de las licencias de ebooks.
11. **Documentos .bin**: tienen la cabecera de PDF y se leyeron como tales. No se ejecutaron.
12. **Limitaciones**: no pude abrir SOURCES.md, el HTML del expediente ni `tenders.json` más allá de la comparación de la entrada, porque no estaban en la lista de archivos permitidos. El Anexo II (PCAP p. 53) se verificó solo por las citas y la búsqueda de palabras clave, no en su totalidad.

## Recuento

OK: 72 · DISCREPANCIA: 3 (D1, D2, D3) · NO_COMPROBABLE: 2 (zona horaria; difficulty). Total: 77 filas en la tabla.
