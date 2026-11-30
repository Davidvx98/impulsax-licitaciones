# RV-H2 · Verificación de dos expedientes en «Pendientes de revisión»

Agente: RV-H2 (Haiku 5.5). Fecha de la comprobación: 30/11/2026, entre las 08:55 y las 09:04 (hora de la sesión, Madrid).
Alcance: solo lectura del proyecto. No se ha modificado ningún archivo de `data/`, código, `PROGRESS.md` ni `SOURCES.md`. No se ha ejecutado ningún comando del pipeline. No se han usado HEAD ni se han descargado los ZIP mensuales.
Descargas: `C:/Users/lPent/AppData/Local/Temp/claude/dae05d87f38acd3d/74c52583-720a-44c4-8a97-660300067877/scratchpad/rv/RV-H2/` (cuerpos, cabeceras y textos extraídos). Scripts auxiliares: `.../scratchpad/rv/scripts/`.

Leyenda de estados: `verified`, `not_specified`, `not_available`, `contradictory`, `pending_review`. Las valoraciones propias se marcan `ai_generated`.

---

## 1. placsp-1143-21000568 · CMENOR/2026/CONSE/024 (CACV, servicio de comunicación corporativa)

### 1.1 Verificado

**Datos del XML (ATOM de sindicación 1143, `contratosMenoresPerfilesContratantes_20261126_031606_4.atom`, leído del ZIP en caché `..._202611@20261130.zip`; el ZIP es local, no se ha descargado).**
- Entrada `datosAbiertosMenores/21000568`, `<updated>` 2026-11-24T13:02:08.601+01:00 (única versión en el feed). Estado `RES`.
- Presupuesto sin IVA (`TaxExclusiveAmount`) 8388.43 EUR; con IVA (`TotalAmount`) 10150 EUR; valor estimado (`EstimatedOverallContractAmount`) 8388.43 EUR. Estado `verified`. Fuente: XML, sección `cac:BudgetAmount`.
- CPV 79340000. Procedimiento 6 (contrato menor). Duración 12 meses (`DurationMeasure MON 12`). Ubicación ES522. Estado `verified`.
- Adjudicación: `ResultCode 8`, `AwardDate` 2026-11-20, 1 oferta recibida, PYME sí, adjudicatario NEXORA SOLUTIONS, S.L., NIF B86065653. Estado `verified`.
- Publicación inicial: `ValidNoticeInfo` DOC_CN con `IssueDate` 2026-11-24; la página oficial da «24/11/2026 13:00:31 Anuncio de Licitación». Estado `verified`. Fecha que cuenta según CLAUDE.md §4.
- Documento enlazado en XML: solo el informe de necesidad (`INFORME NECESIDAD CMENOR 2026-CONSE-024.pdf`, `DocumentIdParam=ZQ/VHP7...`, `DocumentHash` mV/W9uxqjpbysXXBUt0ekMuv2bU=). Además, `ACTA_ADJ` «Resolucion adjudicacion.pdf» (`DocumentIdParam=KbEB4q2r...`), que el pipeline no lista.

**Contradicción en el plazo de presentación.** El XML (`EndDate` 2026-10-27, `EndTime` 12:59:00) y el anuncio oficial de licitación («Hasta el 27/10/2026 a las 12:59») dan una fecha anterior a la publicación del 24/11/2026. Estado `contradictory`. Lo confirma el texto oficial del anuncio de adjudicación. El pipeline lo tiene como `pending_review`, y el campo debe seguir así.

**Página oficial (`official_url`, GET con `-L` y el User-Agent del proyecto, HTTP 200, 08:55:16, 116.368 bytes).** Enlace: `https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=UxrTkkicklnN3k3tjedSGw%3D%3D`.
- Estado: «Resuelta». Presupuesto base sin impuestos 8.388,43 €; valor estimado 8.388,43 €. Tipo Servicios. CPV «79340000 - Servicios de publicidad y de marketing». Procedimiento «Contrato menor». Número de licitadores 1.
- Resultado: adjudicatario NEXORA SOLUTIONS, S.L.; importe de adjudicación 8388.43 € (IVA excluido).
- Anuncios: 24/11/2026 13:00:31 «Anuncio de Licitación»; 24/11/2026 13:02:08 «Adjudicación».
- La página lista 6 enlaces de documentos, todos del anuncio y de la adjudicación. El id del informe (`ZQ/VHP7...`) no aparece en el HTML. El acta (`KbEB4q2r...`) tampoco.

**Anuncios oficiales de la misma licitación (GET, HTTP 200, 08:56 a 08:57, en `p1143_doc1..6`).**
- DOC_CN (anuncio de licitación), HTML y PDF: «Subtipo: Servicios de publicidad». CPV 79340000 «Servicios de publicidad y de marketing». Valor estimado 8.388,43 €; importe 10.150 €; importe sin impuestos 8.388,43 €. Plazo de ejecución 12 meses. Objeto: «Servicio de comunicación corporativa mediante la web del Consell de l'Audiovisual de la Comunitat Valenciana (CACV) y la red social X». Plazo de presentación «Hasta el 27/10/2026 a las 12:59» (ver contradicción).
- DOC_CAN_ADJ (anuncio de adjudicación), PDF: fecha del acuerdo 20/11/2026; plazo de formalización desde el 01/12/2026; ofertas recibidas 1; adjudicatario NEXORA SOLUTIONS, S.L., NIF B86065653, PYME sí. Importes de adjudicación 8.388,43 € sin impuestos y 10.150 € con impuestos.

**Resolución de adjudicación (acta, PDF firmado electrónicamente, 8 páginas, 282.324 bytes).** GET en los dos dominios, HTTP 200, 09:01:56 y 09:02:04, ambos con el mismo tamaño. Fuente: `https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?...KbEB4q2r...` (el dominio `contrataciondelsectorpublico.gob.es` responde igual).
- Objeto del contrato (texto oficial): «la contratación de una empresa que administre, mantenga y actualice en la web corporativa del CACV y en la red social X la información institucional del CACV».
- Presupuesto base de licitación 10.150,00 € (con IVA, según el acta); valor estimado 8.388,43 €; IVA 1.761,57 €; anualidades 845,83 € (2026) y 9.304,17 € (2027).
- Justificación de necesidad: «No se tienen los medios técnicos y personales» para la prestación. Se menciona el informe de necesidad y el «Pliego de Prescripciones Técnicas», que no están publicados.
- Propuesta de adjudicación de la Secretaría General del CACV de 17/11/2026. Oferta de NEXORA SOLUTIONS, S.L. de 8.388,43 € (IVA excluido). Duración 12 meses desde el 1 de diciembre de 2026.
- No aparece ninguna mención a desarrollo de software ni a programación. Estado `verified` para el texto, con la lectura de `acta1143.txt`.

**Informe de necesidad (`ZQ/VHP7...`), GET directo, dos dominios.**
- `contrataciondelestado.es`: HTTP 500, 42 bytes, cuerpo «Error 500: java.lang.NullPointerException», 08:55:08.
- `contrataciondelsectorpublico.gob.es`: HTTP 500, mismo cuerpo, 08:55:09.
- Coincide con P-005 y con las 27 peticiones del pipeline. Estado `not_available`.

**Otras fuentes (búsqueda y lectura, no son fuentes oficiales de la licitación).**
- Portal de transparencia del CACV, `https://cdacv.es/portal-transparencia/` (GET 200, 09:03:47). No lista contratos individuales. Su sección «Contractació» enlaza a PLACSP y a `https://gvaoberta.gva.es/es/registre-oficial-contractes-gva`. El texto de la página no menciona CMENOR/2026/CONSE/024 ni la licitación. Estado `verified` para la ausencia.
- Pie de página de ese mismo portal, en HTML crudo: «Desenrotllat per Nexora». Dato `verified` como texto de la página. No prueba que sea la misma empresa que NEXORA SOLUTIONS, S.L. Estado `pending_review`.
- GVA Oberta / CONREG (`gvaoberta.gva.es`, lectura con WebFetch): página informativa sin registros. No menciona el CACV ni el expediente. No se ha encontrado URL pública de consulta por expediente que se pueda verificar, así que la búsqueda en CONREG queda `not_available`.
- Gobierto Contratación (`https://contratos.gobierto.es/adjudicatarios/nexora-solutions-s-l`, GET 200, 09:03:50): fila «CMENOR/2026/CONSE/024», cierre 27 oct 2026, adjudicación 20 nov 2026, importe 8.388,43 €, 1 oferta. Es un agregador de terceros; coincide con el XML. Estado `verified` solo como secundario.
- Un resultado de búsqueda mencionaba otro contrato menor del CACV a NEXORA (CMENOR-2025-CONSE-035-2025/33186, mantenimiento de la web, 1.200 €). No he podido confirmarlo en la página, porque la lectura de Gobierto no lo muestra. Queda `not_available`; no se usa como dato.

### 1.2 Qué falta y por qué
- Informe de necesidad (único documento enlazado en XML): HTTP 500 en origen en ambos dominios. No aparece en la página oficial.
- Pliego de prescripciones técnicas y pliego de cláusulas: no están en el XML, ni en la página oficial, ni en el anuncio. Las resoluciones solo los mencionan. `not_available`.
- Por eso no se puede comprobar si el contrato incluye desarrollo técnico sobre la web (la duda `unverifiable` del pipeline).
- Cualquier búsqueda en GVA Oberta/CONREG por expediente no ha podido verificarse: `not_available`.

### 1.3 Propuesta (`ai_generated`)
- Las fuentes oficiales (CPV 79340000, subtipo «Servicios de publicidad», objeto de «comunicación corporativa», acta con «administre, mantenga y actualice ... la información institucional») describen una gestión de contenidos y comunicación, sin desarrollo de software. Con el criterio estricto de D-011 y D-015, eso no es «desarrollo web / software / IA».
- Propuesta: pasar a **excluida**, con motivo «comunicación y publicidad (CPV 79340000); las fuentes oficiales no declaran desarrollo ni programación sobre la web».
- Condición: si el supervisor exige certeza sobre el alcance técnico, el expediente debe seguir en revisión con motivo exacto `pending_review` en «alcance técnico sobre la web: el informe de necesidad y el pliego técnico no son accesibles (HTTP 500 en origen)». Además, el adjudicatario figura como «Desenrotllat per Nexora» en el portal de transparencia del CACV, lo que sugiere que podría haber trabajo técnico sobre la web, pero no está verificado.
- Campos a dejar como están: plazo de presentación `contradictory`; importes y adjudicatario `verified`; `minor_contract` sigue como duda de selección (D-016).

---

## 2. placsp-643-21025378 · UME, acuerdo marco de sistemas de simulación (2026/SP03038000/00003276E)

### 2.1 Verificado

**XML (ATOM 643, entrada `licitacionesPerfilContratante/21025378`, `<updated>` 2026-11-29T12:41:46+01:00).** Leído del feed `d45745e9e4ce_licitacionesPerfilesContratanteCompleto3.atom` (página viva de 29/11 20:02). El ZIP de 30/11 no contiene el expediente, así que no se ha usado.
- Estado PUB. Tipo 1 (suministros), `MixContractIndicator` true. Procedimiento 1 (abierto). Sistema de contratación: acuerdo marco (`SubTypeCode` 2).
- `TotalAmount` 0 y `TaxExclusiveAmount` 0 (presupuesto base no aplicable: ver PCAP, cláusula D). `EstimatedOverallContractAmount` 11707387.09 (valor estimado, `verified`). Estado del 0 como presupuesto base: `not_available`.
- Plazo de presentación: 2026-12-28 10:00:00, zona Europe/Madrid. Estado `verified`.
- Criterios (`WeightNumeric`): C2 precio unitario 50 (`OBJ`); C3 aumento de años de garantía 10 (`OBJ`, voluntario); C1 valoración técnica 40 (`SUBJ`, juicio de valor). Suma 100. Estado `verified`.
- Plazo de ejecución: inicio 2026-02-02 (aproximado según anuncio), 4 años. `verified`.
- Lotes: no hay lotes en el XML.
- Documentos enlazados: PCAP «41 PCAP AM ATLANTIS N2.pdf» y PPT «12 PPT AM Simulacion 2026 UME.pdf».
- Anuncio de licitación DOC_CN, `IssueDate` 2026-11-29 (`verified`).

**Página oficial (`official_url`, GET con `-L`, HTTP 200, 08:55:24, 117.288 bytes).** Enlace: `https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=nvy5Rq5xChq8ebB%2FXTwy0A%3D%3D`.
- Estado «Publicada». Presupuesto base de licitación sin impuestos 0,00 €. Valor estimado 11.707.387,09 €. Tipo Suministros. Lista de 11 CPV, entre ellos 34150000 Simuladores y varios de desarrollo de software.
- Fecha fin de presentación 28/12/2026 10:00. DOUE: envío 29/11/2026 12:41:46. Pliego: 30/11/2026 08:13:28.
- Enlaces de documentos: 6 (anuncio DOC_CN en HTML, XML y PDF; DOC_CD «Documento de Pliegos» en HTML, XML y PDF).

**Anuncio de licitación (DOC_CN, PDF de 6 páginas, descargado en 08:57:50, HTTP 200).**
- «Importe Máximo del Acuerdo Marco 11.707.387,09 EUR». Importe 0 EUR; importe sin impuestos 0 EUR. Valor estimado 11.707.387,09 EUR.
- Número previsto de operadores 1; número máximo de participantes 16; duración 4 años; justificación: «Mejorar la instrucción de los miembros de la UME en el empleo de drones y vehículos tácticos y logísticos».
- Criterios: C2 precio unitario 50 puntos; C3 garantía 10 puntos; C1 valoración técnica 40 puntos (30 + 5 + 5 según el PCAP).
- Apertura: sobre 1 documentación administrativa 29/12/2026 11:30; sobre 2 juicio de valor 08/01/2027 11:15; sobre 3 oferta económica 15/01/2027 11:00 (fecha estimativa).

**Documento de pliegos DOC_CD (PDF, publicado 30/11/2026 08:13, HTTP 200 en su descarga).** Índice con «Pliego Prescripciones Técnicas» y «Pliego Cláusulas Administrativas». Los mismos datos del anuncio.

**Pliegos enlazados en el XML: retry con GET en los dos dominios.**

| Documento | Dominio | HTTP | Bytes | Hora | SHA-1 base64 | Coincide con XML |
|---|---|---|---|---|---|---|
| PCAP `41 PCAP AM ATLANTIS N2.pdf` | contrataciondelestado.es | 200 | 2.042.251 | 08:58:29 (36 s) | 5WuNFtq6nwI4tcV6Og/aDlAtsa8= | sí |
| PCAP | contrataciondelsectorpublico.gob.es | 200 | 2.042.251 | 08:59:09 | 5WuNFtq6nwI4tcV6Og/aDlAtsa8= | sí |
| PPT `12 PPT AM Simulacion 2026 UME.pdf` | contrataciondelestado.es | 200 | 853.113 | 08:59:42 | yUx2u804CYoua2tSCgRVWLUrV+0= | sí |
| PPT | contrataciondelsectorpublico.gob.es | 200 | 853.113 | 08:59:51 | yUx2u804CYoua2tSCgRVWLUrV+0= | sí |

- Ambos PDF son válidos (cabecera `%PDF`), y el texto se extrae en todas las páginas (PCAP 118 páginas, PPT 73 páginas).
- Los fallos del pipeline (HTTP 500 y rechazos del WAF entre 01:04 y 01:15 del 30/11) no se reproducen ahora. Estado `verified` como hecho de 08:58-08:59. Las entradas `problem` de `documents.json` y de `review` quedan desfasadas.

**Contenido del PCAP (`pcap643_pages.txt`, sección por sección).**
- Cl. 2.2, naturaleza contractual: «contrato mixto de suministro y servicios, siendo la prestación principal el suministro» (arts. 16, 18 y 34.2 LCSP). Reparto del valor estimado: suministro (plataforma de gestión, puestos de sala táctica y de dron) 6.829.878,84 € (58,34 %); servicios (nueva aeronave o sensórica, recreación de equipos, escenarios, mantenimiento) 4.877.508,25 € (41,66 %). Los servicios incluyen «desarrollos software realizados a medida» y entrega de código fuente. `verified`.
- Cl. 2.5, CPV: 34150000 «Simuladores (PRINCIPAL)». `verified`.
- Cl. D (presupuesto base de licitación del AM): «No procede». `verified`.
- Cl. 6 (lotes): no división justificada, con lote único según el art. 99.3.b LCSP. `verified`.
- Cl. 7.1 (valor estimado): 11.707.387,09 € IVA excluido, como «límite económico máximo global» de los contratos basados. Las cantidades son de referencia, no límites individuales. `verified`.
- Cl. 7.2 y siguientes: calendario orientativo de adquisiciones 2027 a 2031 y mantenimiento estimado del 5 %.
- Cláusula 13 (criterios): C2 precio unitario, 50 puntos, fórmula en dos fases con valor de referencia del 85 % del precio unitario máximo (coeficientes Cp por ítem: 0,20; 0,10; 0,10; 0,16; 0,16; 0,28). Juicio de valor C1 de 40 puntos. C3 de 10 puntos. Total 100. `verified`.
- Presunción de anormalidad: sección «Ofertas incursas en presunción de anormalidad», pág. 59 del índice. No se ha leído el umbral concreto. `not_specified` en este informe.
- Fabricante o partner: no se ha encontrado ninguna exigencia de ser fabricante ni partner autorizado (búsquedas «fabricante», «partner», «distribuidor», «autorizado por el fabricante»). Solo hay referencias a «certificados de fabricante» como documentación, «cuando resulte aplicable». Estado `not_specified`.
- Vigencia: 4 años, sin prórrogas. Único empresario en el AM.

**Contenido del PPT (`ppt643_pages.txt`).**
- 1.1: «ACUERDO MARCO PARA EL SUMINISTRO DE SISTEMAS DE SIMULACIÓN ... PARA LA INSTRUCCIÓN Y ADIESTRAMIENTO TÁCTICO DE LA UME». Adquisición de salas tácticas, simuladores de dron, simuladores para equipos complejos y escenarios de simulación. `verified`.
- Tabla 2 (precios unitarios máximos, sin IVA): plataforma de gestión de simulación «incluye HW, SW, Puesto Instructor y Observador» 251.535,86 €; puesto de simulación de sala 27.195,47 €; puesto de simulador de dron 58.800,00 €; aeronave/sensórica específica 19.975,54 €; recreación de equipos y sistemas complejos 101.368,80 €; escenarios complejos 943.920,00 €. `verified`.
- Garantía del equipamiento y software suministrado: 3 años (2.2.1). Licencias del software (2.2.1, líneas ~1078-1141) y código fuente de los desarrollos específicos (~1092). Secciones de escenarios (2.2.8), mantenimiento (2.2.9), actividades del contratista (sección 3) y formación. No se ha leído el PPT en detalle.

**Búsqueda en otras fuentes.** No procede para este expediente. La fuente oficial (PLACSP) y los pliegos descargados bastan.

### 2.2 Qué falta y por qué
- Presupuesto base de licitación sin IVA: no existe (el PCAP dice «No procede» y el XML y el anuncio dan 0). Estado `not_available` como presupuesto base; el valor estimado de 11.707.387,09 € es `verified`.
- Umbral de anormalidad de la cláusula 14: no leído. `not_specified` en el informe.
- Lectura detallada de los anexos técnicos del PPT: no hecha; la conclusión sobre el objeto no depende de ellos.

### 2.3 Propuesta (`ai_generated`)
- **Importe:** el único importe sin IVA verificado es el valor estimado del acuerdo marco (11.707.387,09 €), que es el límite máximo global. Eso excluye el umbral de 70.000 € (`presupuesto_superior`). El `ambiguous_amount` queda resuelto en esa dirección, aunque el presupuesto base no exista.
- **Objeto:** la prestación principal, según el propio órgano (PCAP cl. 2.2 y CPV principal 34150000), es el suministro de sistemas de simulación con equipos y software. Con el criterio estricto de D-011, el suministro de equipos es `no`. El 41,66 % del valor son servicios de desarrollo a medida, que no cambian la conclusión, porque el objeto principal sigue siendo el suministro.
- Propuesta: pasar a **excluida**, motivos `presupuesto_superior` (valor estimado 11.707.387,09 € sin IVA; sin presupuesto base) y `suministro_equipos` (prestación principal de suministro, 58,34 % del valor, CPV 34150000 como principal).
- Si el supervisor considera que el criterio económico es solo el presupuesto base, y este no existe, el expediente seguiría en revisión solo por importe, pero el objeto ya basta para `no`.

---

## 3. Observaciones para el pipeline (sin modificar datos)
- Los documentos 643 (PCAP y PPT) ya se pueden descargar y su SHA-1 coincide con el XML. Las incidencias de `documents.json` son de 30/11 01:15 y están desfasadas.
- El acta de adjudicación del 1143 (`ACTA_ADJ`) está en el XML y se puede descargar (HTTP 200 en los dos dominios), pero el pipeline no lo incluye en `documents`.
- El informe de necesidad del 1143 sigue sin poder descargarse (HTTP 500).

## 4. Resumen de estados
- 1143: `contradictory` (plazo), `not_available` (informe, pliego técnico), `pending_review` (alcance técnico y relación con «Nexora» del portal del CACV). Importes y adjudicatario `verified`.
- 643: `verified` (importes, valor estimado, plazo, criterios, documentos, SHA-1). `not_available` (presupuesto base). `not_specified` (anormalidad, exigencia de fabricante o partner: no se ha encontrado).
