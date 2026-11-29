# K6-A · Borrador de análisis de pliegos (ejecutor)

Fecha de los borradores: 2026-11-29 (`reviewed_at` +01:00). Modelo declarado: `claude-haiku-5-5`. Reviewer: `draft`.

Archivos escritos (solo los míos):
- `data/processed/2026-11-24/ai/analysis-draft/placsp-643-21009612.json`
- `data/processed/2026-11-24/ai/analysis-draft/placsp-643-20867653.json`
- `data/processed/2026-11-24/ai/analysis-draft/placsp-1143-21021735.json`
- `data/processed/2026-11-24/render/placsp-643-21009612-legal-834899d593-p123.png` (fórmula del lote E, en imagen)
- `docs/agent-reports/K6-A-analysis-draft.md` (este informe)

El comando `analyze --keys=...` regenera también `analysis/templates/<key>.json` de estos tres expedientes (mismo contenido). No he tocado PROGRESS.md ni ningún otro archivo.

---

## 1. placsp-1143-21021735 (implantación del canal de denuncias, contrato menor CM 100/2026)

- **fits_confirmed:** `uncertain`. Categorías: `software`, `saas_integraciones`. Hay una plataforma online, pero el objeto principal parece el asesoramiento jurídico y el representante RSII. No hay pliego técnico.
- **Importes:** 225,00 € sin IVA; 272,25 € con IVA; valor estimado 225,00 €. Coinciden con `xml.budget`. La cuota de IVA (47,25 €) y el tipo (21 %) no están escritos: se deducen y van como `pending_review` con `origin: computed`.
- **Criterios:** dos apartados: oferta técnica 30 (experiencia 20 + equipo 10) y oferta económica 70. El total de 100 no está escrito: `declared_total` = not_specified.
- **Fórmula de precio:** `P = pm * [1 + log (mo / O ) ]` (pág. 5), literal. Definición de `mo` ambigua ("mejor descuento" / "precio más económico").
- **Baja temeraria:** no consta en los documentos (not_specified).
- **Plazo:** vigencia máxima de 3 meses; sistema operativo el 5/12/2026. Plazo de presentación: no consta (remite a la invitación o anuncio, que no está en el expediente). XML: 27/11/2026 12:00 sin zona horaria, no contrastado.
- **Requisitos excluyentes:** ninguno. No hay solvencia, clasificación, certificaciones ni ENS. Experiencia y equipo son criterios puntuables, no requisitos.
- **Dificultad (ai_generated):** técnica 3, solvencia/admin 2, integraciones 2, carga 2, plazo 8, preparación de oferta sin puntuar (no hay documentación de presentación). Estado provisional.
- **No está en los documentos:** plazo y lugar de presentación; zona horaria; pliego técnico; tecnologías; garantías; prórroga; forma de presentación; baja temeraria.
- **Dudas para el supervisor:**
  1. Los dos documentos (`legal-fe81708154`, tipo PCAP, y `technical-693b31f282`, tipo PPT) tienen el mismo contenido: la memoria justificativa. No hay pliego de cláusulas ni de prescripciones técnicas.
  2. Encaje: ¿plataforma SaaS (software) o servicio jurídico con plataforma? Lo dejo en `uncertain`.
  3. Presupuesto de 225 € para plataforma, soporte, asesoría jurídica y RSII durante tres meses: anómalo; verificar.
  4. Ambigüedad de `mo` en la fórmula.
- **Validación:** `análisis: válidos 1 · no válidos 0 · pendientes 0` (individual).

## 2. placsp-643-20867653 (mantenimiento de EUROCOP, Policía Local de Eivissa)

- **fits_confirmed:** `yes`. Categorías: `software`, `mantenimiento`.
- **Importes:** 39.669,42 € sin IVA; IVA 8.330,58 € (21 %); 48.000,00 € con IVA; valor estimado 39.669,42 €. Coinciden con el XML.
- **Criterios:** oferta económica 60 (fórmula `P = 60 X (OB/O)`) y criterios por fórmula 40 (cuatro subcriterios de 10: horario de soporte, formación adicional, tiempo de respuesta ante fallos graves y bolsa de horas de evolutivo). Total de 100 deducido de la ponderación 60 % + 40 % (`pending_review`). Cuadra con el XML.
- **Fórmula y baja temeraria:** sí, ambas. Baja anormal con un único licitador: más de 25 puntos porcentuales bajo el presupuesto y, además, puntuación de criterios distintos del precio por encima del 30 %. Dos licitadores: 20 % y criterio de puntuación. Tres o más: 10 % y desviación media. Remite a los arts. 149 y 159.4 LCSP.
- **Plazo:** duración 4 años (48 meses). Presentación en la PLACE: 10 días hábiles desde la publicación del anuncio, ampliados en 2 días hábiles desde la publicación del decreto de 24/11/2026 (`general-ce822ad274`). Hora límite: 23:59. Fecha absoluta: no consta; XML 26/11/2026 23:59.
- **Requisitos excluyentes:** certificación ENS categoría media por certificadora acreditada por ENAC; habilitación de fabricante o partner autorizado de EUROCOP (F.6); responsable con experiencia en EUROCOP (F.5). Solvencia económica y técnica: `F.0 = NO`. Clasificación potestativa (art. 77.1 LCSP).
- **Dificultad (ai_generated):** técnica 7, solvencia/admin 7, integraciones 8, carga 6, plazo 3, preparación de oferta 5. Estado provisional.
- **No está en los documentos:** fecha absoluta de presentación; zona horaria; plazo total de ejecución (el CCC lo deja en blanco); fecha de publicación del decreto de ampliación.
- **Dudas para el supervisor:**
  1. Inicio de la ejecución: PPT, desde la formalización; CCC, desde la recepción del decreto de adjudicación (`execution_period` = contradictory).
  2. Entorno tecnológico: PPT 4.3 pide servidores municipales; PPT 4.7 dice que el software se ofrece como servicio fuera del CPD (`mandatory_technologies` = contradictory).
  3. Prórroga: CCC `D = NO` (y XML). El PPT (apartado 9) menciona "prórrogas" con preaviso de 2 meses.
  4. Solvencia: `F.0 = NO`, pero F.5 y F.6 fijan condiciones técnicas y de habilitación. Lo dejo como `pending_review`.
  5. Desglose de costes (CCC A.4) suma 39.669,43 €, 0,01 € más por redondeo; el PPT escribe "3.966,943 €".
  6. Pagos parciales: el CCC dice facturación semestral, no "pagos parciales"; dejado como `pending_review`.
- **Validación:** `análisis: válidos 1 · no válidos 0 · pendientes 0` (individual).

## 3. placsp-643-21009612 (suministro TIPS de Coria del Río, cinco lotes)

- **fits_confirmed:** `uncertain`. Categoría: `software`. Solo el lote E es software (ver notas).
- **Lotes de software (xml.lots):**
  - Lote 5 = lote E, Plataforma Municipal de Gestión Urbana: 96.038,57 € sin IVA. Es el único software; el PPT dice "prestación exclusivamente de software".
  - Lote 1 = A, movilidad y seguridad vial, 248.036,77 €: equipamiento.
  - Lote 2 = B, control de accesos y videovigilancia, 121.551,44 €: equipamiento e integración.
  - Lote 3 = C, redes, comunicaciones e información ciudadana, 68.471,13 €: equipamiento de red y telecomunicaciones.
  - Lote 4 = D, alumbrado solar y riego, 140.902,09 €: equipamiento.
  - El equipamiento (A–D) es el 85,8 % del importe.
- **Importes (expediente):** 675.000,00 € sin IVA; IVA 141.750,00 € (21 %); 816.750,00 € con IVA; valor estimado 675.000,00 € sin prórrogas ni modificaciones.
- **Criterios (lote E, apartado 19):**
  - juicio de valor 20 (adecuación técnica 10; plan de implantación 5; plan de interoperabilidad 5; umbral mínimo 10);
  - proposición económica 45 (fórmula `Puntuación = 45 x (1 - (Pof - Pb) / Pb)`);
  - criterios técnicos automáticos 23 (B.1 a B.5);
  - ampliación del alcance del suministro 12 (C.1 a C.3).
  - Total 100, deducido de 20 + 80 (`pending_review`). Cuadra con el XML (100 por lote).
- **Baremo general:** los lotes A–D tienen la misma estructura de 20 + 80. Umbrales de solvencia por lote: A 372.055,15 € / 173.625,73 €; B 182.327,16 € / 85.086,00 €; C 102.706,70 € / 47.929,79 €; D 211.353,13 € / 98.631,46 €; E 144.057,86 € / 67.226,99 € (negocio / técnica anual).
- **Fórmula y baja temeraria:** sí, ambas. Fórmula leída en la imagen de la página 123 (PNG renderizado). Baja anormal: 20 puntos porcentuales por debajo de la media aritmética de las ofertas; con un único licitador, menos del 75 % del presupuesto. Justificación en 7 días hábiles.
- **Plazo:** ejecución de 3 meses (cuadro; lote E: desde el día siguiente a la formalización). Garantía de 3 años desde el acta de recepción. Prórroga: no. Presentación en la PLACE: la fecha la fija el anuncio (cláusula 24), que no está en el expediente. XML: 28/12/2026 23:59. El PPT pide un mínimo de 35 días naturales desde el envío al DOUE.
- **Requisitos excluyentes (lote E):** volumen anual de negocios ≥ 144.057,86 € IVA excluido; experiencia en servicios similares de ≥ 67.226,99 € anuales en los tres últimos años (o ISO 9001); conformidad con el ENS categoría media (o compromiso expreso); técnico con formación en ciberseguridad o ENS; póliza de responsabilidad civil de 150.000 € antes de la adjudicación. Garantía definitiva del 5 %; garantía complementaria del 1 % si la oferta es anormal.
- **Dificultad (ai_generated):** técnica 8, solvencia/admin 7, integraciones 8, carga 7, plazo 8, preparación de oferta 6. Estado provisional.
- **No está en los documentos:** fecha y hora de presentación; zona horaria; anuncio y DOUE; fecha de inicio de la ejecución.
- **Dudas para el supervisor:**
  1. Valor estimado del lote E: el anexo del lote E (pág. 117) dice 96.068,57 €, y con ese importe el total con IVA no cuadra (116.236,67 ≠ 116.206,67). La tabla de lotes, el PPT y el XML dan 96.038,57 €. Se toma 96.038,57 € por cuadre; discrepancia interna del PCAP.
  2. Mantenimiento: el cuadro dice "no comprende mantenimiento, soporte, suscripciones ni servicios recurrentes", pero el PPT exige disponibilidad del 97 % anual, informes semestrales y formación. `maintenance` = contradictory.
  3. Cláusula 17 (Registro Oficial de Licitadores): habla de procedimiento simplificado; este es abierto sujeto a regulación armonizada. `pending_review`.
  4. Encaje: la decisión sobre `fits_confirmed` (uncertain) es del supervisor. Los lotes A–D no se han analizado en detalle, solo identificado su tipo y su importe.
- **Validación:** `análisis: válidos 1 · no válidos 0 · pendientes 0` (individual; un fallo inicial de página en `security` se corrigió a la 123).

---

## 4. Comprobación final

Comando (los tres expedientes a la vez, tras las correcciones):

```
npm run analyze -- --date=2026-11-24 --accept-drafts --keys=placsp-643-21009612,placsp-643-20867653,placsp-1143-21021735
```

Salida final:

```
18:24:18 INFO  [analyze] analyze: fin  run_id=39 counts={"valid":3,"invalid":0,"pending":0} text={"documents_with_text":13,"needs_ocr":0,"without_extraction":0}
analyze 2026-11-24 (solo placsp-643-21009612, placsp-643-20867653, placsp-1143-21021735)
  texto: 13 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 3 · no válidos 0 · pendientes 0
18:24:18 INFO  [analyze] Fin de analyze  run_id=39 exit_code=0 log_file=c:\Users\lPent\Desktop\Impulsax\logs\analyze-20261129-182416-12196.jsonl
```

## 5. Resumen

Tres borradores escritos y validados (`válidos 3`). Los dos primeros tienen encaje claro o dudoso con software; el tercero es un suministro en el que solo el lote E (96.038,57 € sin IVA) es software. Las discrepancias principales para el supervisor son: valor estimado del lote E (96.068,57 € frente a 96.038,57 €); mantenimiento (cuadro frente a PPT); inicio de la ejecución y entorno tecnológico en 20867653; prórroga y solvencia en 20867653; y el encaje de los tres expedientes. PROGRESS.md no se ha actualizado (fuera de mi propiedad de archivos).
