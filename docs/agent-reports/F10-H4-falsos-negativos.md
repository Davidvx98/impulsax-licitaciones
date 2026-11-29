# F10-H4 · Auditoría mecánica de falsos negativos (2026-11-24)

Auditor: F10-H4 (Haiku, auditoría documental independiente). Solo lectura: no se han tocado `data/`, `src/`, `scraper/`, `analyzer/` ni `PROGRESS.md`. No se ha ejecutado `npm run` ni hecho peticiones de red. Los scripts temporales están en `C:\Users\lPent\AppData\Local\Temp\claude\dae05d87f38acd3d\7d499258-23cd-4911-a665-507a36f296ad\scratchpad\f10\h4\` (`scan.js` y `hits.json`).

Criterio aplicado: D-011 (estricto). ENCAJA si el objeto principal es un desarrollo o servicio TIC. NO ENCAJA si es la licencia o suscripción de un producto, o si el pliego exige fabricante o partner, o si es hardware, telefonía, impresión o servicio no tecnológico. Umbral: presupuesto base sin IVA < 70.000 €.

Fuentes usadas: `discarded.json` (semantic_exclusions), `classification.json` (judgment, evidence), `scrape-candidates.json` y `scrape-review.json` (presupuesto y CPV), `scrape-discarded.json` (788 descartes) y, para contrastar, `text/<key>/*.json` (page_texts) de 1044-20972005, 1044-20997611, 1044-20997736 y 643-20867653. Los 788 descartes no tienen documentos descargados (`data/documents` no contiene ninguna de sus claves), así que la parte B se basa solo en título, CPV, importe y motivo.

---

## Parte A · 36 exclusiones semánticas

Importes sin IVA tomados de `scrape-candidates.json` o `scrape-review.json` (`budget.tax_exclusive`). Los motivos del pipeline vienen de `discarded.json` (`reason`).

| key | título (resumido) | motivo del pipeline | veredicto | razón |
|---|---|---|---|---|
| placsp-1044-20635740 | Diseño, maquetación e impresión de revista municipal (Urnieta) | El objeto no es tecnológico | CORRECTA | «Contrato de servicios de diseño, maquetación e impresión»: servicio gráfico, sin software. 53.732,50 € |
| placsp-1044-20820026 | Alquiler de equipos de iluminación, sonido, pantallas y telones | Suministro de hardware o equipamiento | CORRECTA | Alquiler de material audiovisual para actos en la vía pública. 34.710,74 € |
| placsp-1044-20825462 | Suscripción anual de productos Autodesk (San Sebastián) | Licencias o suscripciones sin trabajos relevantes | CORRECTA | «Suscripción anual de los productos software AUTODESK»: suscripción de producto. 66.115,70 € |
| placsp-1044-20881484 | Licencia de software de copias de seguridad de servidores | Licencias o suscripciones sin trabajos relevantes | CORRECTA | «Suministro de la licencia del software»: licencia sin servicios de implantación. 5.418,90 € |
| placsp-1044-20891246 | Soporte FortiCare premium y suscripciones Fortinet (AMVISA) | Servicio informático que no es desarrollo web, software ni IA | CORRECTA | Renovación del soporte que debe prestar el fabricante Fortinet, más suscripciones de producto (D-011). El motivo del pipeline es distinto, pero el resultado es correcto. 35.050 € |
| placsp-1044-20972005 | Asistencia técnica al Departamento de Informática (Galdakao) | Servicio informático que no es desarrollo web, software ni IA | POSIBLE_FALSO_NEGATIVO | El PPT describe operación de infraestructura TIC (4 CPD, servidores, almacenamiento, copias de seguridad, soporte a incidencias). No es hardware ni telefonía, y D-011 habla de «desarrollo/servicio TIC». El motivo aplicado («ni desarrollo web, software ni IA») es más estricto que D-011. 33.057,85 € (dentro de umbral). Decisión del usuario. |
| placsp-1044-20997611 | Mantenimiento de equipos y aplicaciones informáticas (Parlamento Vasco) | Servicio informático que no es desarrollo web, software ni IA | DUDOSA | El PCAP y el CPV 72267100 («Mantenimiento de software») hablan de aplicaciones. El PPT, en cambio, relaciona sobre todo hardware (servidores Huawei, librerías IBM, HPE SimpliVity) y una centralita Mitel (telefonía, NO). La parte del PPT titulada «servicios software» no permite descartarlo sin leer el pliego completo. 45.700 € |
| placsp-1044-20997613 | Renovación de soporte y mantenimiento de 10 licencias perpetuas CA-PLEX | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Licencias perpetuas y soporte del fabricante, sin desarrollo ni implantación. 44.628,09 € |
| placsp-1044-20997632 | Suscripciones de software de textualización y dictado Invox (IML Galicia) | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Suscripciones de software comercial sin trabajos de desarrollo. 29.040 € |
| placsp-1044-20997641 | Plataforma GLPI en SaaS (Diputació de Tarragona y consells comarcals) | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Objeto principal: suscripción SaaS (licencia 3.600 €/año, hosting 4.800 €/año, mantenimiento 6.000 €/año) y partner (Silver Partner, D-011). Las mejoras puntuables (plugins con IA, API para SITMUN, hasta 55 de 100 puntos) son el punto más discutible, pero D-011 fija el objeto como suscripción. 57.600 € |
| placsp-1044-20997661 | Suscripción de licencias BIMcollab | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Licencias del programa, sin desarrollo ni implantación. 32.793 € |
| placsp-1044-20997673 | Anonimización de resoluciones SAIP en el Portal de Transparencia (Generalitat) | El objeto no es tecnológico | CORRECTA | Revisión y anonimización manual de documentos. El PPT dice que el anonimizador corporativo no basta y que hace falta supervisión humana. Precio unitario. El CPV 72512000 es engañoso. 14.235,80 € |
| placsp-1044-20997733 | Renovación de suscripción Red Hat (RHEL y JBoss) | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Suscripción de licencias de sistema operativo y middleware. 22.000 € |
| placsp-1044-20997736 | Oficina técnica para proyectos web del ICUB (Barcelona) | Servicio informático que no es desarrollo web, software ni IA | POSIBLE_FALSO_NEGATIVO | PPT p.1: «servicio de oficina técnica especializada en la planificación, coordinación y seguimiento de proyectos web, aplicaciones y otros servicios digitales», con soporte a la definición de soluciones tecnológicas. Es un servicio TIC, aunque el PPT excluye «la realización directa de desarrollos». D-011 literal (servicio TIC, web) encajaría. 57.953,80 € (dentro de umbral). Decisión del usuario. |
| placsp-1143-21022257 | Equipo informático para el grupo de Oncología (FIBHGM) | Suministro de hardware o equipamiento | CORRECTA | Compra de equipo informático (CPV 30230000). 1.340 € |
| placsp-643-20787996 | Pack anual de portal de empleo para ASEPEYO | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Suscripción de un portal de empleo ajeno y ya existente («ASEPEYO declara que no tiene plataforma propia»). No se pide desarrollo ni adaptación. Borde: hay publicación de ofertas y consultas a base de datos, pero el objeto principal es el pack. 53.170 € |
| placsp-643-20867653 | Mantenimiento y soporte del sistema EuroCop (Policía Local de Eivissa) | Licencias o suscripciones sin trabajos relevantes | CORRECTA | El motivo real es el F.6 del QCC: «empresa fabricante de EUROCOP o partner autorizado» (PCAP, anexo, p.8). D-011 lo deja en no. El motivo que figura en el JSON («licencias sin trabajos relevantes») no es el que aplica, pero el resultado es correcto. 39.669,42 € |
| placsp-643-20906179 | Renovación de 15 licencias Toad for Oracle | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Licencias de producto. 34.500 € |
| placsp-643-20906315 | Plataforma de escenario desmontable (LEADER) | El objeto no es tecnológico | CORRECTA | Material físico de evento. 21.983,47 € |
| placsp-643-20934686 | Acuerdo marco de contadores de agua y telelectura NB-IoT (Aguas de Málaga) | Suministro de hardware o equipamiento | CORRECTA (fuera de umbral) | Objeto principal: contadores (hardware), con lotes de conectividad NB-IoT. Presupuesto de 6.608.912,10 € sin IVA: fuera de umbral. |
| placsp-643-21008927 | Mantenimiento de control de presencia y firma biométrica (Burgos: VIDsigner y Evalos 8) | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Productos propietarios; el mantenimiento debe prestarlo el fabricante o un distribuidor autorizado (D-011 lo deja en no). 25.200 € |
| placsp-643-21009380 | Suministro de equipo informático y licencia de AutoCAD LT | Suministro de hardware o equipamiento | CORRECTA | Objeto mayoritario hardware; la licencia es accesoria. 15.185,56 € |
| placsp-643-21009401 | SaaS de nóminas y RR.HH. A3NNUVA (Calvià 2000) | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Suscripción SaaS de producto. La memoria exige Partner Gold y una bolsa de 90 h de integraciones solo figura en la memoria (D-011). 60.450 € |
| placsp-643-21009444 | Suministro de material informático y electrodomésticos (Fundació Institut Socioeducatiu s'Estel) | Suministro de hardware o equipamiento | CORRECTA | Hardware y electrodomésticos. 31.405,69 € |
| placsp-643-21009461 | Tres licencias Autodesk AEC Collection (Antequera) | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Licencias de producto; el soporte de instalación es accesorio. 33.600 € |
| placsp-643-21009516 | Estudio y seguimiento de fauna invertebrada (Castellón) | El objeto no es tecnológico | CORRECTA | Servicio científico-ambiental. 18.000 € |
| placsp-643-21009612 | Plan TIPS «Coria del Río avanza» (5 lotes) | Suministro de hardware o equipamiento | CORRECTA (fuera de umbral) | Expediente de 675.000 € sin IVA: fuera de umbral. Lotes A-D (578.961,43 €) son equipamiento y obra civil; lote E (96.038,57 €, plataforma software) también supera 70.000 €; lote C (68.471,13 €) son redes y telecomunicaciones. |
| placsp-643-21009630 | Línea de Internet por fibra y firewall (Londres) | Telecomunicaciones, conectividad o redes | CORRECTA | Objeto principal: conectividad. El firewall es accesorio. Hay frontera con ciberseguridad, pero el objeto es equipamiento y conectividad. 2.434,30 € |
| placsp-643-21009677 | Asistencia técnica en sostenibilidad urbana SIRBEC (Lugo y municipios portugueses) | El objeto no es tecnológico | CORRECTA | Consultoría territorial, sin objeto tecnológico. 60.000 € |
| placsp-643-21009748 | Alquiler de plataformas elevadoras sin conductor (SERCOMOSA) | El objeto no es tecnológico | CORRECTA | Maquinaria. 12.100 € |
| placsp-643-21009758 | Promoción y reactivación del comercio de Cieza | El objeto no es tecnológico | CORRECTA | Campañas de marketing. 19.934,71 € |
| placsp-643-21009773 | Suministro e instalación de sistema de megafonía | Suministro de hardware o equipamiento | CORRECTA | Equipamiento de audio. 25.938,99 € |
| placsp-643-21009788 | Licencia ChemDraw University Edition con mantenimiento (Universidad de Sevilla) | Licencias o suscripciones sin trabajos relevantes | CORRECTA | Licencia de producto. 21.098 € |
| placsp-643-21009809 | Licencias DocuWare y bolsa de 50 h (Santander) | Licencias o suscripciones sin trabajos relevantes | CORRECTA | El PPT declara que la prestación principal es el suministro de licencias y que el soporte no es un servicio independiente. 23.170 € |
| placsp-643-21009820 | Apoyo logístico y distribución de material informático (Ejército del Aire) | Servicio informático que no es desarrollo web, software ni IA | CORRECTA | Logística de material informático, no servicio TIC. 16.800 € |
| placsp-643-21009829 | Acuerdo marco de portátiles para alumnos (Navantia) | Suministro de hardware o equipamiento | CORRECTA | Hardware. En el JSON de revisión el importe figura como 0 (no comprobable), pero el objeto es hardware y el importe no cambia el veredicto. |

Recuento Parte A: 31 CORRECTA dentro de umbral; 2 CORRECTA fuera de umbral (placsp-1044-20934686 y placsp-643-21009612, ambos ≥ 70.000 €); 1 DUDOSA (placsp-1044-20997611); 2 POSIBLE_FALSO_NEGATIVO (placsp-1044-20972005 y placsp-1044-20997736). Total 36.

Nota sobre el etiquetado: en dos casos el motivo que figura en el JSON no es el que decide el resultado (EuroCop, por F.6 de fabricante o partner, y Fortinet, por suscripción del fabricante). En el caso de Galdakao el motivo del pipeline aplica un criterio («desarrollo web, software ni IA») que no aparece en D-011.

---

## Parte B · 788 descartes del filtro

### Método

- Escaneo de `title` de los 788 descartes de `scrape-discarded.json` con `scan.js`. Normalización: minúsculas, sin acentos, sin punto medio ni variantes de apóstrofo. Búsqueda con límites de palabra (`\b`).
- Términos (familias): software; programari; programa informático; web/webs; páginas web; aplicación(es)/aplicació(ns); app/apps; plataforma(s); IA; inteligencia artificial (incl. intel·ligència); digitalización/digitalització; digital; sede electrónica / seu electrònica; administración electrónica; ciber*; datos; dades; big data; BI / inteligencia de negocio; portal*; desarrollo/desenvolupament/desenvolvemento; sistemas de información / sistema d'informació; informática/informàtic; tecnologías de la información / tecnolog*; TIC; cloud/nube/núvol; chatbot/xatbot; ERP; CRM; base(s) de datos/dades; gestor/gestión documental; licencia(s)/llicència(s); mantenimiento de software; hosting/alojamiento web; correo electrónico; SaaS; API; GIS/SIG; ofimática; eLearning/teleformación; intranet/extranet; IoT/sensor*/telelectura; firma electrónica/digital; telemátic*/electrónic*; automatización/robot*; e-administración/e-gov; sistema(s) (genérico); servidor*/red(es); gestión de expedientes/trámites.
- Términos sin ninguna coincidencia (25 familias): programari; programa informático; páginas web; app/apps; IA; digitalización/digitalització; sede electrónica/seu electrònica; big data; portal; chatbot/xatbot; CRM; mantenimiento de software; hosting; correo electrónico; SaaS; API; GIS/SIG; ofimática; eLearning; intranet/extranet; IoT/sensores; firma electrónica; e-administración; gestión de expedientes/trámites.
- Complemento por CPV: se buscaron CPV de TIC (72*, 48*, 302*, 503*, 64*, 3212*, etc.) en los descartes sin coincidencia de título. Resultado: 27 casos, ninguno TIC genuino con importe < 70.000 € que no esté ya en la lista de abajo.
- Revisión manual: las 122 coincidencias, los 289 descartes «below» sin coincidencia (lectura de títulos), los 14 de `solo_cpv_exclusion` con importe «below» y los 10 de importe 0.

### Recuento de coincidencias

- Coincidencias de términos: 122 de 788 (15,5 %).
- Clasificación de las 122:
  - FUERA_DE_UMBRAL con objeto TIC genuino: 25 (todos ≥ 70.000 €).
  - Licencia o suscripción (NO por D-011), ≥ 70.000 €: 3.
  - Hardware, telecomunicaciones o red (NO por D-011): 13 (9 con importe < 70.000 €, 4 ≥ 70.000 €).
  - DUDOSO (< 70.000 €): 4.
  - RUIDO (no TIC): 77.
- SOSPECHOSO_TIC: 0. Ningún descarte de < 70.000 € es un objeto TIC genuino claro descartado por error.
- DUDOSO en total: 5 (4 de las coincidencias y 1 de `solo_cpv_exclusion`, que no tenía coincidencia de título).

### SOSPECHOSO_TIC

Ninguno.

### DUDOSO (5)

| key | título | budget_without_tax | reason | cpv | official_url | por qué |
|---|---|---|---|---|---|---|
| placsp-643-21009626 | «Mantenimiento del sistema de cableado estructurado y electrónica de las redes del CGEMAD-VITRUVIO (MADRID)» | 40.437,06 | solo_cpv_exclusion | 50334400, 32421000 | https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=5uQnCRKVqlAeC9GJQOEBkQ%3D%3D | Infraestructura de red y cableado: TIC en sentido amplio, pero D-011 excluye hardware y telecomunicaciones. Depende de si la infraestructura de red cuenta como TIC. Sin documentos. |
| placsp-643-20876875 | «Suministro del equipamiento necesario para la implantación del Aula CIS del Batallón de Cuartel General…» (Melilla) | 59.300,00 | solo_cpv_exclusion | 30200000 | https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=xTu0I8yzrbBVq4S9zvaQpQ%3D%3D | CPV de equipos informáticos. El título no dice si hay software. Probablemente hardware (NO). NO_COMPROBABLE sin pliego. |
| placsp-1044-20707870 | «Servicio de desarrollo, implantación y dinamización del proyecto “Lotu Basauri”» | 62.510,74 | sin_senal_tic | 80310000 | https://www.contratacion.euskadi.eus/webkpe00-kpeperfi/es/contenidos/anuncio_contratacion/expjaso750877/es_doc/index.html | El título habla de «desarrollo» e «implantación» pero no revela si es una plataforma digital o un proyecto social o urbano. NO_COMPROBABLE: sin documentos. |
| placsp-1044-20997692 | «Servicio integral de comunicación, difusión y gestión del entorno digital de Mobility Lab Vitoria-Gasteiz» | 42.000,00 | sin_senal_tic | 79340000 | https://www.contratacion.euskadi.eus/webkpe00-kpeperfi/es/contenidos/anuncio_contratacion/expjaso744343/es_doc/index.html | Servicio de comunicación (CPV 79340000). «Entorno digital» y «Espacio de Datos» lo acercan a TIC, pero el objeto principal parece comunicación. |
| placsp-643-20957541 | «Curso Diseño y creaciones digitales» (Centro de Recuperación de Lardero) | 11.384,10 | sin_senal_tic | 80400000 | https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=hO2GRIU4Nq4eIBJRHQiPkQ%3D%3D | Formación (CPV 80400000). «Digitales» no implica TIC. Muy probablemente NO; se lista solo por la palabra clave. |

### FUERA_DE_UMBRAL (TIC genuino, ≥ 70.000 € sin IVA): 25

Ejemplos (5):
- placsp-643-20715790: gestión de la demanda TIC centralizada (Conselleria de Sanidad), 2.312.934 €.
- placsp-643-21009589: aplicación informática de gestión tributaria IIVTNU, 447.091 €.
- placsp-643-21009714: sistema de IA generativa, 5.000.000 €.
- placsp-1044-20831508: mantenimiento y evolución de MS Power BI, 187.000 €.
- placsp-1044-20997797: gestión de contenidos y dinamización digital de webs y redes sociales (Bizkaia), 190.000 €.

Lista completa de los 25 (key): 643-20715790, 643-20780396, 643-20807020 (firewall; límite ciber/hardware), 643-20906309, 643-20935265, 643-20967765 (gestión documental; límite), 643-21009357, 643-21009543, 643-21009579 (seguimiento marítimo; límite), 643-21009589, 643-21009714, 643-21009769, 1044-20673841, 1044-20711923, 1044-20734005, 1044-20761853, 1044-20777544, 1044-20820032, 1044-20831508, 1044-20858411, 1044-20987032, 1044-20997551, 1044-20997715, 1044-20997797, 1044-20997806.

Además, sobre umbral y NO por D-011: 3 licencias (643-20983325 SAP, 643-21009495 MathWorks, 1044-20800319 Dynatrace) y 4 hardware o red (643-21008753, 643-21009837, 1044-20849624, 1044-20997548).

### RUIDO (no TIC): 77

Ejemplos (5): placsp-643-20815627 (electricidad para un centro de tecnologías), placsp-643-20967670 (sistema de lubricación), placsp-643-21009438 (licencia de uso común de una caseta), placsp-643-21009456 (espectáculo itinerante), placsp-643-21009815 (diseño de stand del Mando Conjunto del Ciberespacio en una feria).

Hardware, telecomunicaciones o red (NO por D-011) entre las coincidencias, con importe < 70.000 €: placsp-643-21008485, placsp-643-21009384, placsp-643-21009775, placsp-643-21009904, placsp-1044-20997596, placsp-1044-20997735, placsp-1044-20997756, placsp-1143-21000392, placsp-1143-21000476.

### budget_status y umbral

- Valores presentes: `over` 437, `below` 341, `zero` 10. El valor «ok» no existe.
- Consistencia del umbral: todos los `below` son < 70.000 € y todos los `over` son ≥ 70.000 €. Límite: `max_budget` 70000, `budget_basis` sin_iva.
- Importe 0 o ausente (10): 643-19861627, 643-20958014, 643-20983118, 643-21008111, 643-21009082, 643-21009429, 643-21009474, 643-21009547, 1044-19835264 y 1044-20997601. Ninguno es TIC. El caso 1044-19835264 (grabación y streaming de órganos de gobierno, `solo_cpv_exclusion`) es audiovisual, no TIC. Así que el filtro de importe no esconde ningún TIC en estos casos.

### solo_cpv_exclusion con objeto potencialmente TIC

Total de `solo_cpv_exclusion`: 38. Resultado: ninguno TIC genuino con importe < 70.000 €. Los potencialmente TIC son:

| key | título (resumido) | importe sin IVA | veredicto |
|---|---|---|---|
| 643-20876875 | Equipamiento Aula CIS (Melilla) | 59.300 | DUDOSO (ver arriba) |
| 643-21009626 | Cableado y electrónica de redes CGEMAD | 40.437 | DUDOSO (ver arriba) |
| 643-21008485 | Renovación del soporte de servidores HP (Mutua de Andalucía) | 800 | NO: hardware y soporte de fabricante |
| 643-21009323 | Equipamiento audiovisual Sala Multiusos (Hospital Mutua Montañesa) | 34.054 | NO: audiovisual hardware |
| 643-21009384 | Mantenimiento de equipos electrónicos de transmisión y antenas (BAM) | 10.000 | NO: telecomunicaciones hardware |
| 643-21009389 | Equipamiento audiovisual MUCAC | 59.497 | NO: audiovisual hardware |
| 643-21009397 | Renting de equipo multifunción A3/A4 | 11.184 | NO: impresión |
| 643-21009546 | Telefonía fija, móvil e Internet (El Viso) | 18.720 | NO: telefonía (D-011 explícito) |
| 643-21009607 | Pantallas LED tipo videowall (UPM) | 30.000 | NO: hardware audiovisual |
| 643-21009644 | Reparación de equipos aeronáuticos (Park Air y Becker, Aena) | 50.000 | NO: hardware |
| 643-21009775 | Reparación de equipos de comunicaciones (Aena) | 20.000 | NO: telecomunicaciones hardware |
| 643-21009904 | Conmutadores de red (Universidad Internacional de Andalucía) | 18.924 | NO: hardware de red |
| 1044-19835264 | Grabación y streaming de órganos de gobierno (Barcelona) | 0 | NO_COMPROBABLE en importe; audiovisual, no TIC |
| 1044-20870899 | Ordenadores portátiles (Área de Seguridad de Bilbao) | 33.058 | NO: hardware |
| 1044-20997586 | Impresoras de tickets (Vall d'Hebron) | 11.050 | NO: impresión y hardware |
| 1044-20997587 | Ampliación de cabina de almacenamiento con discos NL-SAS (Vall d'Hebron) | 59.504 | NO: hardware de almacenamiento |
| 1044-20997670 | 82 portátiles estándar | 59.860 | NO: hardware |
| 1044-20997735 | Transporte de señales de TV y radio por infraestructura de telecomunicaciones (Badalona) | 10.500 | NO: telecomunicaciones |
| 1044-20997756 | Videovigilancia de rampas mecánicas | 34.711 | NO: hardware |
| 1143-21000392 | Antena satelital y servicio Starlink | 6.612 | NO: telecomunicaciones |
| 1143-21001685 | Auriculares para aula de inglés | 750 | NO: hardware |

Solo de importe ≥ 70.000 € (fuera de umbral, todos NO por D-011 salvo que se indica): 643-20967727 (mantenimiento de equipos DELL, 364.274 €), 643-21008753 (videovigilancia), 643-21009532 (comunicaciones satelitales de flota), 643-21009778 y 643-21009782 (equipos de Aena), 643-21009806 (telecomunicaciones de Cantabria), 643-21009837 (cableado de red de datos), 1044-20783748 (reprografía), 1044-20792321 (segmento espacial), 1044-20849624 (red IP de transmisión de datos del Metro de Bilbao), 1044-20943784 (puesto de mando CITRAM), 1044-20997548 (equipación de conmutación de red), 1044-20997805 (CECOS, atención y gestión de la demanda).

Anulada (1): placsp-1044-20783820, material fungible de esterilización. RUIDO.

---

## Resumen con cifras

- **Parte A (36):** 31 CORRECTA dentro de umbral, 2 CORRECTA fuera de umbral (placsp-1044-20934686 y placsp-643-21009612), 1 DUDOSA (placsp-1044-20997611), 2 POSIBLE_FALSO_NEGATIVO (placsp-1044-20972005 y placsp-1044-20997736). Los dos POSIBLE_FALSO_NEGATIVO dependen de si «servicio TIC» en D-011 incluye operación de infraestructura y servicios de proyectos web sin desarrollo directo, y es decisión del usuario.
- **Parte B (788 descartes):** 122 coincidencias de términos (15,5 %). SOSPECHOSO_TIC: 0. DUDOSO: 5. FUERA_DE_UMBRAL con TIC genuino: 25. RUIDO entre coincidencias: 77. Hardware, telecomunicaciones o red NO por D-011 entre coincidencias: 13.
- **Umbral y budget_status:** `over` 437 (todos ≥ 70.000 €), `below` 341 (todos < 70.000 €), `zero` 10 (ninguno TIC). No existe el valor «ok».
- **solo_cpv_exclusion (38):** ninguno TIC genuino < 70.000 €; 2 DUDOSO y el resto hardware, telecomunicaciones, impresión o telefonía.
- **Limitaciones:** la parte B se basa solo en títulos, CPV, importes y motivos. No hay documentos descargados de los descartes, así que los DUDOSO no se pueden resolver. No se hizo ninguna petición de red.
