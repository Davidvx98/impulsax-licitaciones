# F10-H1 · Auditoría mecánica campo a campo · Licitación Reus (placsp-1044-20997668)

Expediente CONMIX-0310/2026 · Ajuntament de Reus · Auditor: F10-H1 (Haiku, verificación independiente).
Fecha de la revisión: 2026-11-29.

## Cabecera: qué se revisó y con qué método

- **Ficha revisada:** `scratchpad/f10/in/placsp-1044-20997668.json` (copia de `data/processed/tenders.json`, 10 secciones: basic, what, money, criteria, deadline, solvency, difficulty, documents, verification, review_flags).
- **Fuentes de verdad:**
  - PCAP `data/documents/placsp-1044-20997668/legal-ef2a5c08e2.pdf` (63 págs.) y PPT `technical-88d786d220.pdf` (47 págs.).
  - Texto por página de `data/processed/2026-11-24/text/placsp-1044-20997668/*.json` (campo `page_texts`, página 1 = índice 0).
  - Re-extracción de texto con PyMuPDF (`.venv` del proyecto, `python -I`, solo lectura; resultados en el scratchpad).
  - Lectura visual (imagen renderizada) de las págs. PCAP 10, 13 y 15, por texto solapado por sello de firma.
  - XML/ATOM de PLACSP: entrada 20997668 del feed `PlataformasAgregadasSinMenores_20261126_030048_2.atom`, extraído en solo lectura del ZIP `data/raw/placsp/1044/zip/PlataformasAgregadasSinMenores_202611@20261129.zip` (50 miembros revisados; la entrada solo aparece en el de 2026-11-26).
  - `data/processed/2026-11-24/documents.json`, `scrape-candidates.json`.
- **Scripts (solo en scratchpad, nada del proyecto modificado):** `check_citations.js` (citas contra texto almacenado), `check_citations_fresh.js` (citas contra re-extracción PyMuPDF), `check_struct.js` (XML, documents.json, sha256), `pg.js` (impresión de páginas).
- **Comprobaciones de integridad del texto:** para los 110 páginas de ambos PDF, el texto almacenado y la re-extracción tienen el mismo multiconjunto de caracteres (0 páginas con diferencias de contenido). Difiere solo el orden de lectura (en el PCAP, el sello de firma queda intercalado). Por eso las citas se comprobaron dos veces.
- **Fuera de alcance / no hecho:** no se consultó la web del perfil del contratante ni PLACSP en vivo (solo lectura local). La fecha de publicación se contrasta con el XML y con `scrape-candidates`, no con la web.

## Tabla de campos

Resultado: OK, DISCREPANCIA o NO_COMPROBABLE. Las citas abrevian: `PCAP pN` = legal-ef2a5c08e2 página N; `PPT pN` = technical-88d786d220 página N; `XML` = entrada ATOM 20997668.

| Campo | Valor en la ficha | Resultado | Evidencia literal (cita, documento, página) |
|---|---|---|---|
| basic.id / basic.expediente | placsp-1044-20997668 / CONMIX-0310/2026 | OK | XML `<cbc:ContractFolderID>CONMIX-0310/2026`; PCAP p1 «Expedient: CONMIX-0310/2026» |
| basic.contracting_body.name | Ajuntament de Reus | OK | XML `<cbc:Name>Ajuntament de Reus`; PCAP p1 «AJUNTAMENT DE REUS» |
| basic.contracting_body.profile_url | https://contractaciopublica.cat/perfil/1502462 | OK | XML `<cbc:BuyerProfileURIID>https://contractaciopublica.cat/perfil/1502462` |
| basic.publication_date_initial | 2026-11-24 | OK | XML `<cac-place-ext:ValidNoticeInfo>` → `NoticeTypeCode` **DOC_CN**, `IssueDate` 2026-11-24 (único aviso de la entrada); `scrape-candidates` publication.initial = 2026-11-24 (fuente perfil). No se usa `<updated>` (2026-11-24T14:03:29). |
| basic.title_full | texto completo del objeto | OK | Idéntico (811 caracteres) al `<title>` de la entrada XML |
| basic.status | PUB / «En plazo» | OK | XML `ContractFolderStatusCode` = PUB; scrape summary «Estado: EN PLAZO» |
| basic.contract_type | «Suministros», código 1 | DISCREPANCIA | Código 1 = XML `TypeCode` 1 (OK). Pero PCAP p4: «És un contracte mixt de subministraments i serveis a l'empara de l'article 18 de la Llei 9/2017», y XML `MixContractIndicator` = true; PCAP p1 portada «CONTRACTE MIXT». Ver D1. |
| basic.procedure | código 999, «Otros» | OK | XML `ProcedureCode` 999; PCAP p9 F «procediment obert simplificat sumari» (la denominación no está en la ficha; el código sí coincide con XML) |
| basic.cpv (4 códigos) | 72212220, 48983000, 72420000, 72200000 | OK | XML `ItemClassificationCode`: 72212220, 48983000, 72420000, 72200000 (mismo orden); PCAP p5 lista los mismos cuatro códigos |
| basic.location.nuts | ES514 | OK | XML `CountrySubentityCode` ES514 |
| basic.autonomous_community | Cataluña | NO_COMPROBABLE | No aparece literal en XML ni PCAP. Compatible con NUTS ES514 y con PCAP p21 «normativa … en l'àmbit de Catalunya». Es una derivación, no un dato del documento. |
| basic.lots | [] (sin lotes) | OK | PCAP p4, Lots: «No correspon la divisió de l'objecte del contracte en lots»; XML sin lotes |
| basic.official_url | contractaciopublica.cat/…/300948441 | OK | XML `<link href="https://contractaciopublica.cat/ca/detall-publicacio/d1a0b606-81fb-462d-b1c7-4766eb3b33f6/300948441"/>` |
| basic.categories / subcategories | IA, software, datos; chatbots, llm, rag, digitalizacion | NO_COMPROBABLE | Taxonomía interna del pipeline, no aparece en los documentos |
| what.summary (3.500 expedientes, 120.000 folios, 6 meses, SSO/AD/PAdES, ENS, accesibilidad) | ai_generated | OK | PPT p5 «de 3.500 expedients laborals que inclouen un total de 120.000 fulls»; PPT p4 «termini màxim de 6 mesos»; PPT p12 SSO/IAM; PPT p13 PADES-LTV; PPT p18 accesibilidad |
| what.main_tasks (3 tareas) | digitalización con IA; chatbot RAG; soporte 1 año + plan de retorno | OK | PPT p4 «usant IA i garantir el seu funcionament i suport tècnic al núvol durant 1 any»; PPT p5 «caldrà aplicar un pla de retorn» |
| what.functionalities (4) | clasificación/separación; firma PAdES-LTV; asistente con fuentes; backoffice | OK | PPT p7 «El model realitzarà la classificació de cada pàgina»; PPT p11 «L'assistent només respon a partir de la documentació oficial» y «citació de fonts» (p11); PPT p12 backoffice; PPT p13 «PADES-LTV» |
| what.mandatory_technologies: nube ENS media y en la UE | ENS media, UE | OK | PCAP p10 «certificació … RD 311/2022 … categoria mitja»; PCAP p7 «plataforma certificada de categoria mitjana de l'ENS … i dins la UE»; PCAP p17 «s'hauran de prestar i residir les dades dins la UE» |
| what.mandatory_technologies: RAG en servidor municipal Linux | servidor Linux, LLM pequeño/mediano | OK | PPT p12 «instal·lat en la infraestructura municipal existent basat en un servidor dedicat amb linux per projectes IA que pot executar LLMs de mida petita i mitjana». La nota «no un equipo que deba aportar la empresa» es una interpretación coherente con «infraestructura municipal existent». |
| what.mandatory_technologies: IAM Red Hat SSO / Keycloak, AD LDAP | Red Hat SSO, Keycloak, LDAP | OK | PPT p12 «redhat SSO (solució basada en el projecte de codi obert https://www.keycloak.org/)»; PPT p13 «MS Active Directory mitjançant protocol LDAP» |
| what.mandatory_technologies: contenedores, CI/CD, microservicios, GIT | Docker, Kubernetes, CI/CD, microservicios | OK | PPT p15 «solucions de contenidorització com Docker, Kubernetes, etc»; PPT p15 «CI/CD»; PPT p15 «Microserveis»; PPT p15 «El codi font i el desplegament haurà d'estar al GIT corporatiu» |
| what.mandatory_technologies: Zabbix | monitorización con Zabbix | OK | PPT p15 «a través de l'eina Zabbix» |
| what.mandatory_technologies: código abierto | exclusivamente | OK | PPT p14 «tecnologies exclusivament de codi obert» |
| what.deliverables (entornos test/producción, copias sólo en producción, propiedad, catalán) | 6 entregables | OK | PPT p14 «dos entorns: un de test … i un entorn de producció»; PPT p14 «Només al sistema de producció s'hauran de fer còpies de seguretat»; PPT p28 «propietat intel·lectual exclusiva de la corporació municipal»; PPT p29 «íntegrament en català»; PPT p40 pla de formació |
| what.integrations (4) | IAM/OIDC/OAuth/SAML; AD; firma REST PAdES-LTV; portal epsilon RH | OK | PPT p12 «OpenID Connect, OAuth 2.0 o SAML»; PPT p13 «WS API REST … PADES-LTV»; PPT p5 «portal empleat d'epsilon RH de Grupo Castilla» |
| what.maintenance: 1 año, correctivo, preventivo, consultas, nube 24x7 | 1 año; 4 tipos de servicio | OK | PPT p29 «un any dins el període de garantia»; PPT p29 13.2.1 correctiu, p30 13.2.2 preventiu, 13.2.3 consultes; PPT p30 13.2.4 «funcionant les 24 hores i els 365 dies de l'any» |
| what.maintenance: lunes a viernes 9:00–14:00, excepto festivos nacionales y autonómicos | horario | OK | PPT p29 13.1 «Horari laboral de dilluns a divendres de 9:00 a 14:00 excepte festius nacionals i autonòmics» |
| what.maintenance: «es valorarà millorar el horario» / único criterio = precio | nota | OK | PPT p29 «Es valorarà millorar l'horari de cobertura»; PCAP p9 F «amb un únic criteri d'adjudicació i quantificables de forma automàtica» (la ficha lo recoge literalmente) |
| what.maintenance: ticketing ITIL web; RPO ≤ 24 h | ITIL; RPO 24 h | OK | PPT p31 «sistema de ticketing de serveis TIC accessible via web conforme a la metodologia ITIL»; PPT p16 «RPO … en cap cas no podrà ser superior a 24 hores» |
| what.training (4) | formación funcional, técnica, gobernanza de datos, telemática | OK | PPT p40 «Formació funcional a tot el personal usuari intern»; «Formació als tècnics informàtics municipals…»; «Formació de Governança de Dades als tècnics de dades»; «podent ser de forma telemàtica» |
| what.accessibility (RD 1112/2018; Observatorio AGE) | RD 1112/2018; Observatorio | OK | PPT p18 «conforme el Real Decret 1112/2018, de 7 de setembre»; PPT p18 «de l'Observatori Accessibilitat web de l'Administració General de l'Estat» |
| what.security (ENS media; RGPD/LOPDGDD y DPD; cifrado, registro, SSO y 2FA; retorno y eliminación) | 4 puntos | OK | PCAP p10 (ENS mitja); PPT p14 «validat pel servei de DPD municipal»; PPT p45 «LOPDGDD»; PPT p17 «xifrades amb algorismes forts» y «SSO i el 2FA del personal usuari»; PPT p14 «Tots els accessos i usos … registrats»; PPT p5 «eliminació total de les dades municipals» |
| what.staffing (4) | responsable contrato/comercial, jefe proyecto, equipo 2 personas, soporte | OK | PCAP p11 «almenys 2 persones», «formació universitària amb una experiència mínima de 3 anys com a cap de projecte»; PCAP p11 «Responsable del contracte … Podrà ser la mateixa persona que la responsable comercial»; PCAP p12 «Tots els perfils hauran de tenir mínim 3 anys» |
| money.budget_without_tax | 28181.76 EUR | OK | XML `<cbc:TaxExclusiveAmount currencyID="EUR">28181.76`; PCAP p5 B2 tabla «28.181,76€»; PCAP p58 «preu màxim 28.181,76€» |
| money.budget_with_tax | 34099.93 EUR | OK | PCAP p5 B3 «El pressupost base de licitació total és de 34.099,93€, IVA inclòs» |
| money.vat_amount | 5918.17 (pending_review, computed) | OK | 34099.93 − 28181.76 = 5918.17 (aritmética). El PCAP no indica la cuota; la ficha lo marca pending_review, correcto. |
| money.vat_rate | 21 (pending_review, computed) | NO_COMPROBABLE | No aparece «21» ni «21 %» en PCAP ni PPT. Consistente con 34099.93 / 28181.76 = 1.210000. |
| money.estimated_value | 33818.11 EUR | OK | XML `<cbc:EstimatedOverallContractAmount currencyID="EUR">33818.11`; PCAP p5 B2 «el valor estimat del contracte és de 33.818,11 euros (més l'IVA…)» |
| money.duration | 18 meses (1 año y 6 meses) | OK | PCAP p9 D «La durada del contracte és d'un any i sis mesos»; XML `DurationMeasure unitCode="MON">18` |
| money.execution_period | 6 meses entrega + 1 año soporte | OK | PCAP p9 D «El termini de lliurament serà de 6 mesos … i 1 any posterior de suport»; PPT p4 «termini màxim de 6 mesos» |
| money.extensions (prórroga) | null, not_specified | OK | PCAP p21 cl. Cuarta «El contracte es podrà prorrogar d'acord amb l'establert a l'apartat D»; PCAP p9 D sólo fija 1 año y 6 meses. No hay duración ni número de prórrogas: el estado not_specified es correcto. |
| money.payment_method | factura electrónica; 30 días desde aprobación; 60 días total; art. 198 LCSP | OK | PCAP p40 27.2 «en els terminis i les condicions establertes en l'article 198 de la LCSP»; PCAP p41 27.3 «trenta dies … sense que … el termini global pugui superar els 60 dies» |
| money.partial_payments / billing_milestones | facturación por hitos; soporte trimestral | OK | PPT p35 «18. Facturació … a partir de l'acta de recepció conforme»; PPT p35 «es facturarà trimestralment» |
| money.guarantees | sin provisional ni definitiva; garantía 1 año | OK | PCAP p15 K «No s'exigeix, a l'empara de l'article 106»; PCAP p15 L «No s'exigeix … 159.6 f)»; PCAP p18 R «El termini és d'un any a partir de l'acta de recepció» |
| criteria.declared_total | 100 | OK | PCAP p13 H «CRITERIS AUTOMÀTICS (FINS A 100 PUNTS)» |
| criteria.item 1 (precio digitalización) | 67 pts; máx. 18.798,50 € sin IVA | OK | PCAP p13 «preu màxim 18.798,50€ sense IVA) fins a 67 punts» |
| criteria.item 2 (precio chatbot) | 13 pts; máx. 3.759,70 € sin IVA | OK | PCAP p13 «preu màxim 3.759,70€ sense IVA) fins a 13 punts» |
| criteria.item 3 (precio soporte/nube) | 20 pts; máx. 5.623,56 € sin IVA | OK | PCAP p13 «preu màxim 5.623,56€ sense IVA) fins a 20 punts» |
| criteria.points_check (suma vs total) | suma 100 = total 100 | OK | 67 + 13 + 20 = 100; total PCAP p13 = 100 |
| criteria.kind = price (3 ítems) | todos precio | OK | PCAP p13 los tres criterios son de precio (automáticos); PCAP p9 F «un únic criteri d'adjudicació» |
| criteria.price_formula.formula_original | Pi = Pmax * (IMax – Ov ) / (IMax – Om) | OK | Comparación carácter a carácter con PCAP p13 (texto PyMuPDF): ficha = «Pi = Pmax * (IMax – Ov ) / (IMax – Om)», código U+2013 (guion em/en de 0x2013) en ambas, asterisco U+002A, espacio antes de «)» idéntico. Visualmente igual en la página 13 renderizada. Sin saltos de línea relevantes. |
| criteria.price_formula.variables (Pi, Pmax, Om, Ov, IMax) y rounding | definiciones y dos decimales | OK | PCAP p13 «Pmax = Puntuació màxima del criteri», «Om = Import total més baix ofert pels licitadors (IVA exclòs)», «Ov = Import total del licitador que es valora (IVA exclòs)», «IMax = Imports màxim de licitació (IVA exclòs)», «La puntuació s'arrodonirà a dos decimals» |
| criteria.price_formula.note (aplicación por criterio) | interpretación de la ficha | NO_COMPROBABLE | El PCAP p13 dice «Import total» sin precisar si es por criterio o total de la oferta. La ficha lo declara interpretación. Ver Notas. |
| criteria.abnormal_low.pliego_text (umbrales 25/20/10 %, 4+ licitadores) | texto | OK | PCAP p15 I (leído en imagen renderizada): «sol licitador … 25 unitats percentuals»; «dos licitadors … 20 unitats percentuals»; «tres licitadors … 10 unitats percentuals»; «quatre o més licitadors … 10 unitats percentuals» |
| criteria.abnormal_low.legal_reference | sin art. 149; cl. 14.5 sólo art. 201 | OK | Búsqueda «149» en todo el PCAP: sin resultados. PCAP p32 «en aplicació del que estableix l'article 201 de la LCSP» |
| criteria.abnormal_low.procedure | 5 días hábiles; exclusión si no justifica | OK | PCAP p31 14.5 «termini de màxim de 5 dies hàbils»; PCAP p32 «quedant l'empresa licitadora exclosa del procediment» |
| deadline.date | 2026-12-09 | OK | XML `<cbc:EndDate>2026-12-09`; cálculo: PCAP p18 U.a «10 dies hàbils a comptar des de l'endemà de la publicació» (publicación 24/11) → 25/11 = día 1 … 9/12 = día 10, excluyendo sábados, domingos y el festivo 8/12 (calendario externo, no está en los documentos). Compatible. |
| deadline.time | 23:59:00 | OK | XML `<cbc:EndTime>23:59:00`. El PCAP no indica hora de cierre (ver deadline.timezone). |
| deadline.timezone | Europe/Madrid | NO_COMPROBABLE | No aparece en XML ni PCAP; la ficha cita SOURCES.md §4, que no es documento de la licitación. |
| deadline.deadline_iso | 2026-12-09T23:59:00+01:00 | OK | Fecha y hora coinciden con XML. El desfase +01:00 depende de la zona horaria, que es NO_COMPROBABLE (fila siguiente). |
| deadline.submission_platform | herramienta telemática del Perfil del Contratante | OK | PCAP p9 F «presentació telemàtica d'ofertes» disponible al Perfil del Contractant de l'Ajuntament de Reus; PCAP p18 U.c |
| deadline.submission_url | URL reconstruida (contractaciopublica.gencat.cat …idCap=1502462&ambit=&) | OK | PCAP p26–p27 11.2: «https://contractaciopublica.gencat.cat/ecofin_pscp/AppJava/cap.pscp?» + «reqCode=viewDetail&keyword=reus&idCap=1502462&ambit=&» (la URL está partida en dos líneas; reconstrucción correcta). Mismo enlace en PCAP p23 8.3. |
| deadline.submission_procedure | sobre único electrónico; PDF firmado; fuera de plazo no se admite | OK | PCAP p27 11.4 «El format dels documents electrònics admissible és el PDF i han d'estar signat electrònicament»; PCAP p27 11.2 «Les proposicions presentades fora de termini no seran admeses sota cap concepte»; PCAP p14 «DOCUMENTACIÓ A PRESENTAR AMB L'OFERTA AL SOBRE ÚNIC» |
| deadline.required_documentation (declaración, guion 16 puntos, medios, oferta) | 4 ítems | OK | PCAP p28 11.9 a) «Declaració responsable … d'acord amb l'Annex 1»; PCAP p28 11.9 b) «Proposició econòmica … Annex 2»; PCAP p14 guion 1–16 y «Serà causa d'exclusió»; PCAP p58 modelo de oferta |
| deadline.rectifications | [] | OK | XML: un único aviso (DOC_CN, 2026-11-24), sin rectificaciones |
| solvency.economic (seguro ≥ valor estimado; volumen ≥ 1,5 veces el valor anual medio) | 2 condiciones | OK | PCAP p10 (leído en imagen): «assegurança d'indemnització … no inferior al valor estimat del contracte»; «volum anual de negoci igual o superior a 1,5 vegades el valor anual mitjà del contracte» |
| solvency.technical (3 entidades; importe anual ≥ 50 % presupuesto IVA incl.; 3 anualidades) | 1 condición | OK | PCAP p10 «subministraments del mateix objecte del contracte per almenys 3 entitats … import anual igual o superior a la meitat del pressupost base de licitació (IVA inclòs) en les últimes 3 anualitats» |
| solvency.prior_experience (jefe de proyecto 3 años) | 3 años | OK | PCAP p11 «formació universitària amb una experiència mínima de 3 anys com a cap de projecte» |
| solvency.certifications (sin G4) | no se exigen | OK | PCAP p13 G4 «No s'exigeixen» |
| solvency.min_staff (equipo 2 personas, 3 años) | 3 bullets | OK | PCAP p11 «almenys 2 persones»; PCAP p12 «Tots els perfils hauran de tenir mínim 3 anys» |
| solvency.qualifications | formación universitaria jefe | OK | PCAP p11 «formació universitària» |
| solvency.registries (sin clasificación) | no se exige | OK | PCAP p11 G2 «La classificació empresarial alternativa … No s'exigeix» |
| solvency.security_ens | ENS categoría media, certificación en vigor | OK | PCAP p10 «certificació en vigor amb el RD 311/2022 … categoria mitja»; PCAP p14 punto 15 «Acreditació del compliment de l'ENS» |
| solvency.guarantees | no se exigen | OK | PCAP p15 K y L |
| solvency.exclusion_risks[0] (ENS) | — | OK | PCAP p10 G1; PCAP p14 punto 15 |
| solvency.exclusion_risks[1] (equipo no subcontratable, obligación esencial) | — | OK | PCAP p11 «Aquest perfil no podrà ser subcontractat»; PCAP p12 «té caràcter d'obligació contractual essencial» |
| solvency.exclusion_risks[2] (guion técnico, exclusión) | — | OK | PCAP p14 «Serà causa d'exclusió de l'oferta presentada en el cas que la documentació tècnica … no segueixi el guió» |
| solvency.exclusion_risks[3] (3 entidades) | — | OK | PCAP p10 G1 |
| solvency.exclusion_risks[4] (seguro, con cláusula) | — | OK | PCAP p10 G1 |
| solvency.exclusion_risks[5] (1,5 veces volumen) | — | OK | PCAP p10 (imagen) |
| solvency.exclusion_risks[6] (oferta > presupuesto) | — | OK | PCAP p8 B3 «En cap cas s'admetrà una oferta que superi el preu base de licitació» |
| solvency.exclusion_risks[7] (software abierto) | — | OK | PPT p14 «tecnologies exclusivament de codi obert»; PCAP p14 cláusula de exclusión |
| solvency.exclusion_risks[8] (UE) | — | OK | PCAP p17 M «La plataforma i els serveis s'hauran de prestar i residir les dades dins la UE» |
| solvency.exclusion_risks[9] (catalán) | — | OK | PPT p29 «íntegrament en català» |
| difficulty (puntuaciones y justificaciones) | ai_generated | NO_COMPROBABLE | Estimación propia, sin fuente documental, marcada así en la ficha. Aritmética: global = 0,3·7 + 0,2·6 + 0,15·6 + 0,15·6 + 0,1·5 + 0,1·6 = 6,2 (OK). «Técnica» 6,3 sólo es reproducible como media de 7, 6, 6 (hipótesis; la ficha no define la fórmula). |
| documents[legal].id / type / url_official / sha256 / local_path | legal-ef2a5c08e2, PCAP, URL, 74708d00…708fa | OK | documents.json idéntico (id, url_official, sha256, local_path); SHA-256 del fichero en disco = 74708d007fdb3580f0095068c7ac89ebc61545682ce46cdeb4c3191a205708fa |
| documents[legal].pages | 63 | OK | PyMuPDF (`.venv`, `-I`): page_count = 63; documents.json pages = 63 |
| documents[technical].id / type / url_official / sha256 / local_path | technical-88d786d220, PPT, URL, e7e4b6a8…26cd3 | OK | documents.json idéntico; SHA-256 del fichero = e7e4b6a8122b9c1731c34284e7f0cf54235c29fd3f1e9d655ba4710ab2a26cd3 |
| documents[technical].pages | 47 | OK | PyMuPDF: page_count = 47; documents.json = 47 |
| verification.checks[0] (datos básicos e importes del XML) | passed | OK | XML: importes 28181.76 y 33818.11, plazo 2026-12-09 23:59:00, CPV, procedimiento, lugar coinciden con la ficha |
| verification.checks[4] («Hash de los documentos (DocumentHash del XML)», passed = true, «0 coinciden, 0 no coinciden») | passed = true | DISCREPANCIA | No se comparó ningún hash. La entrada XML no contiene hash alguno (búsqueda de «hash» sin resultados); `documents.json` tiene `xml_hash: null` y `hash_check: "absent"` para ambos documentos. Ver D2. |
| verification.checks[7] («Importes del XML y de los pliegos coinciden», sin contradicciones) | passed | OK | 28181.76 (XML = PCAP p58) y 33818.11 (XML = PCAP p5) coinciden. Pero ver Notas sobre el redondeo de 0,01 € del PCAP p5. |
| verification.checks[1] («Revisión semántica verificada por el supervisor») | passed | NO_COMPROBABLE | Revisión humana/IA externa; no es comprobable con los documentos |
| verification.checks[6] («Análisis revisado por el supervisor: verified · claude-sonnet-5-5») | passed | NO_COMPROBABLE | Registro de otra auditoría; no comprobable. El encargo pide no fiarse de auditorías previas. |
| verification.level / audited_at / auditor | fully_verified; 2026-11-29T20:43:53 | NO_COMPROBABLE | Por la D2 el nivel «fully_verified» no está respaldado en el punto de hash. Fecha y autor no son comprobables con documentos. |
| review_flags | [] | NO_COMPROBABLE | Ver Notas: money.vat_amount y money.vat_rate están en pending_review y review_flags está vacío. |

## Discrepancias

### D1 · basic.contract_type: «Suministros» (código 1) frente a contrato mixto

- **Valor en la ficha:** `basic.contract_type` = `{code: "1", label: "Suministros"}`.
- **Original, PCAP p4 (doc legal-ef2a5c08e2), cita literal:** «És un contracte mixt de subministraments i serveis a l'empara de l'article 18 de la Llei 9/2017, de 8 de novembre, de contractes del sector públic … al qual se li aplicarà per a la seva adjudicació el règim jurídic dels contractes de subministraments.»
- **Confirmación adicional:** PCAP p1 (portada) «CONTRACTE MIXT». XML entrada 20997668: `<cbc:TypeCode>1` (correcto) y `<cbc:MixContractIndicator>true</cbc:MixContractIndicator>` (la ficha no lo recoge).
- **Por qué difiere:** el código 1 es el del XML y el régimen de adjudicación es el de suministros, así que la etiqueta «Suministros» no es falsa. Pero la ficha omite que el contrato es mixto (suministros y servicios) y que el XML lo marca como mixto. Es una omisión que puede inducir a error sobre el alcance (incluye soporte y servicio en la nube durante 1 año).
- **Gravedad sugerida:** leve (omisión de carácter mixto). Decisión para el supervisor.

### D2 · verification.checks[4]: verificación de hash marcada como superada sin comparación

- **Valor en la ficha:** `verification.checks[4]` = {name: «Hash de los documentos (DocumentHash del XML)», passed: true, detail: «0 coinciden, 0 no coinciden»}. `verification.level` = «fully_verified».
- **Evidencia:** la entrada XML de PLACSP (`<cac:LegalDocumentReference>` y `<cac:TechnicalDocumentReference>`) sólo contiene `<cbc:ID>` y `<cbc:URI>`, sin hash (búsqueda «hash» sin resultados en la entrada). `data/processed/2026-11-24/documents.json` → items[placsp-1044-20997668].documents[]: `xml_hash: null`, `hash_check: "absent"` para legal-ef2a5c08e2 y technical-88d786d220. `scrape-candidates` → record.documents[].hash: null.
- **Por qué difiere:** «passed: true» con «0 coinciden, 0 no coinciden» significa que no se compara nada, y el check no puede dar por superada la verificación. El nivel «fully_verified» depende de un check sin evidencia. Los SHA-256 de la ficha sí son correctos (comprobados contra el fichero en disco), pero no vienen del XML.
- **Gravedad sugerida:** media (check marcado como superado sin base). Decisión para el supervisor.

## Citas

Método: se recorrieron recursivamente todos los objetos de la ficha con `doc_id`, `quote` o `doc_type = XML_PLACSP`, incluidas las `references` de `difficulty.factors`. La comprobación exige que `quote` aparezca en el texto de la página `page` del documento `doc_id` (índice page−1), con normalización de espacios. Si no está, se busca tolerando diferencias tipográficas y de espacios, y después en las demás páginas. Para XML, la cita se busca en la entrada ATOM 20997668.

**Total de citas: 131** (PCAP 67, PPT 57, XML 7).

**Resultado contra el texto almacenado** (`data/processed/2026-11-24/text/…`), resultado de `check_citations.js`:
- **125 coinciden literalmente** tras normalizar espacios: PCAP 63/67, PPT 56/57, XML 6/7. Ninguna necesitó normalización tipográfica (comillas, guiones), así que no hay «diferencias menores».
- **0 fallos.** Ninguna cita aparece en otra página distinta de la indicada.
- **6 sin quote** (no comprobable literalmente, sólo página o nada):
  - `money.extensions.sources[0]` (PCAP, sin página ni quote) y `money.extensions.sources[1]` (PPT, sin página ni quote).
  - `criteria.abnormal_low.sources[2]` (PCAP p15, sólo página; la cita es «texto completo leído en imagen»).
  - `solvency.economic.sources[1]` (PCAP p10, sólo página; «leído en imagen»).
  - `solvency.exclusion_risks[5].sources[0]` (PCAP p10, sólo página; «leído en imagen»).
  - `deadline.timezone.sources[0]` (XML, sin quote).

**Resultado contra la re-extracción PyMuPDF del PDF** (`check_citations_fresh.js`): 124 coinciden, **1 fallo**:
- `money.budget_without_tax.sources[1]` (PCAP p5): cita «(20% pressupost durada inicial) 28.181,76€ 5.636,35€ 33.818,11€». Es una fila reconstruida de una tabla. En la extracción directa, la cabecera «(20% pressupost durada inicial)» y los valores van en líneas distintas. Los tres importes están en PCAP p5 y son correctos (28.181,76 + 5.636,35 = 33.818,11), así que es un fallo de formato de la cita, no de contenido.

**Otras citas observadas:**
- `basic.publication_date_initial` no tiene ninguna cita en la ficha (ver Notas).
- `money.vat_amount` y `money.vat_rate` tienen `sources: []`, correcto por tratarse de valores calculados.

## Notas

1. **Publicación inicial.** Sólo hay un aviso en la entrada XML (DOC_CN, 2026-11-24). La entrada está únicamente en el ZIP del feed 2026-11-26 (50 miembros revisados). `scrape-candidates` marca `initial_source: perfil` con fecha 2026-11-24. No hay contradicción. No se pudo comprobar la web del perfil.
2. **Aritmética del PCAP p5 (B3).** 22.746,19 + 4.549,24 = 27.295,43, pero el propio PCAP dice «27.295,42€». Es una diferencia de 0,01 € dentro del pliego, no de la ficha (la ficha no usa esas cifras). Los demás cálculos cuadran: 27.295,42 + 6.804,51 = 34.099,93; 28.181,76 + 5.636,35 = 33.818,11; 18.798,50 + 3.759,70 + 5.623,56 = 28.181,76; 22.746,19/1,21 = 18.798,50; 4.549,24/1,21 = 3.759,70; 6.804,51/1,21 = 5.623,56.
3. **Tipo de IVA.** El 21 % no aparece en los documentos. La ficha lo marca pending_review, lo cual es correcto. La cuota 5.918,17 es aritmética y coherente.
4. **Fórmula y «Import total».** El PCAP p13 define Om y Ov como «Import total» sin decir si es por criterio o por oferta total. La ficha interpreta que se aplica por criterio y lo declara así. No es un error de transcripción, pero es una ambigüedad del pliego que conviene tener presente.
5. **Hora y zona horaria del cierre.** La hora 23:59 sólo está en el XML. El PCAP no fija hora. La zona Europe/Madrid no está en ningún documento de la licitación; la ficha la atribuye a SOURCES.md §4.
6. **Plazo.** El cálculo de 10 días hábiles desde el 25/11 da 9/12 si se excluye el festivo del 8/12, que es un calendario externo, no está en los documentos. Coincide con el XML.
7. **Review_flags vacío.** `review_flags` = [] pero `money.vat_amount` y `money.vat_rate` están en pending_review. Convendría un flag que lo recoja.
8. **Calificación del contrato.** Además de D1, el PCAP p9 F habla de «un únic criteri d'adjudicació»; la ficha lo cita en `maintenance` y es literal. La contradicción aparente con los 3 criterios de precio (67/13/20) no es un error de la ficha: los tres son precio, es decir, un único criterio por precio con tres subcriterios.
9. **Citas sin quote o sin fuente.** `basic.publication_date_initial` no tiene `sources`; se contrasta aquí con el XML y `scrape-candidates`. `money.extensions` y `deadline.timezone` tienen citas sin quote (ver Citas). Son mejorables, no erróneas.
10. **Texto de los PDF.** En PCAP p10 y p15 el texto extraído tiene líneas solapadas por el sello de firma. Se verificaron visualmente en las imágenes renderizadas (en scratchpad): la regla de 1,5 veces el volumen (p10), los umbrales de baja anormal (p15) y la fórmula (p13) coinciden con la ficha.
11. **Orden de lectura.** El texto almacenado y la re-extracción tienen los mismos caracteres en todas las páginas, pero distinto orden de lectura (sello intercalado). Por eso D2 y la cita de tabla de PCAP p5 aparecen sólo en una de las dos comprobaciones.
12. **No comprobado.** Los campos `verification.checks[1]`, `[6]`, `level`, `audited_at`, `auditor`, `difficulty` (salvo aritmética) y las categorías internas dependen de procesos o juicios que no están en los documentos. Se marcan NO_COMPROBABLE.

## Recuento

- **OK:** 84
- **DISCREPANCIA:** 2 (D1, D2)
- **NO_COMPROBABLE:** 10
- **Total de filas de la tabla:** 96 (una por dato comprobado).

Ficheros de apoyo (solo en scratchpad): `C:\Users\lPent\AppData\Local\Temp\claude\dae05d87f38acd3d\7d499258-23cd-4911-a665-507a36f296ad\scratchpad\f10\h1\` (scripts `check_citations.js`, `check_citations_fresh.js`, `check_struct.js`, `pg.js`; resultados `citations.json`, `citations_fresh.json`; `entry_20997668.xml`; `fresh_pages.json`; imágenes `legal_p10.png`, `legal_p13.png`, `legal_p15.png`).
