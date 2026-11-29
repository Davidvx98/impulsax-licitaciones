# K6-E2 · Borrador de análisis de pliegos (ejecutor, Haiku)

Expediente: `placsp-643-21009879` (suministro de una plataforma para la gestión de clubes de lectura virtuales y licencias de ebooks, Dirección General de Bibliotecas, Archivos y Museos, Área de Gobierno de Cultura, Turismo y Deporte de Madrid; expediente municipal 300/2026/00590).

Fecha del borrador: 2026-11-29 (`reviewed_at` +01:00, obtenido de `date -Iseconds`). Modelo declarado: `claude-haiku-5-5`. Reviewer: `draft`.

Archivos escritos (solo los míos):
- `data/processed/2026-11-24/ai/analysis-draft/placsp-643-21009879.json`
- `data/processed/2026-11-24/render/placsp-643-21009879-legal-5e4e059f0a-p41.png` (página 41 del PCAP, con la fórmula en imagen)
- `docs/agent-reports/K6-E2-analysis-draft.md` (este informe)

No he tocado PROGRESS.md, otros borradores, versiones verificadas ni código.

Documentos leídos de verdad (todos con texto, sin OCR):
- `legal-5e4e059f0a`: PCAP, 60 págs. (completo, incluidos los anexos I a IV).
- `technical-09ed5ca28c`: PPT, 14 págs. (completo).
- `general-b07ceaf036`: acuerdo de iniciación, 2 págs.
- `general-a827774b21`: memoria justificativa, 2 págs.
- `general-dcb324deab`: documento de aprobación del expediente, 2 págs.

No descargados (WAF «Request Rejected»): `general-06c03e95f4` (informe sobre consultas preliminares) y `general-1163e1db40` (estudio económico). No se ha leído su contenido; cualquier dato que pudiera venir de ellos queda sin verificar.

---

- **fits_confirmed:** `yes`. Categorías: `software`, `saas_integraciones`. Subcategorías: ninguna. Es el arrendamiento de una plataforma SaaS con mantenimiento y soporte. Duda sobre el hosting y las licencias de ebooks (ver dudas 3).
- **Importes:** 28.820,96 € sin IVA; IVA 6.052,40 € (21 %); 34.873,36 € con IVA; valor estimado 57.641,92 € (incluye la prórroga). Coinciden con el XML y con el acuerdo de iniciación y el documento de aprobación.
- **Criterios:** cuatro bloques, 100 puntos en total (el pliego no escribe el «100»; es la suma de 35 + 65):
  - Oferta económica: 35 puntos (descuento sobre el PBL sin IVA, `kind: price`).
  - Plazo de resolución de incidencias: 20 puntos (alta 12, media 6, baja 2; `automatic`).
  - Plazo de disponibilidad de ebooks: 15 puntos (`automatic`).
  - Contenidos adicionales: 30 puntos (cuatro de 7,5 cada uno: audiovisual, videoconferencia, programación de salas y foro general; `improvements`).
  - `declared_total` = 100, `verified` con origen `computed`. Cuadra con el XML (35 + 15 + 12 + 2 + 30 + 6).
- **Fórmula:** `Y = M x X/K` (página 41, en imagen; renderizada y transcrita tal cual). Variables del texto de la misma página: Y puntuación, M máxima (35), X descuento sobre el PBL sin IVA, K mayor descuento de las ofertas admitidas. No lleva redondeo.
- **Baja temeraria (`abnormal_low`):** `pliego_text` literal del apartado 15 (p. 44). Umbrales: un licitador, baja total superior a 25 puntos; dos, 20 puntos sobre la otra oferta; tres o más, 10 puntos sobre la media. La baja total suma la baja del precio y las bajas adicionales de la tabla del apartado 15 (p. 43-44). Justificación en 5 días hábiles (p. 44; cláusula 21, p. 13). Referencia legal: artículo 149.2 LCSP (cláusula 17, p. 10).
- **Plazo:**
  - Duración de 24 meses, prorrogable hasta 24 meses más (4 años en total), con prórroga expresa y no tácita (p. 39 y 7). Inicio previsto el 1 de diciembre de 2026, contado desde la notificación de la adjudicación.
  - Presentación: plataforma PLACSP, en un único sobre o archivo electrónico, de una vez o en dos fases (hash y oferta en 24 horas) (p. 11-12, 40).
  - Fecha y hora: **no constan en los documentos leídos** (`not_specified`). El XML indica 2026-12-11 23:59 sin zona horaria; no se ha copiado a `deadline.date`/`time` porque no está en los pliegos.
  - URL de presentación: no consta. El Anexo I, apartado 27 (p. 50) da el perfil de contratante, que no es una URL de presentación.
- **Requisitos excluyentes (`exclusion_risks`):**
  1. Inscripción en el Registro Oficial de Licitadores, salvo que la concurrencia esté limitada (cláusula 14, p. 9).
  2. Declaración de no estar incurso en prohibición de contratar y de tener representación (Anexo II, p. 53).
  3. Modelo del Anexo II sin omisiones, errores ni tachaduras (cláusula 20, p. 12).
  4. Certificaciones positivas de AEAT y Tesorería de la Seguridad Social, y sin deudas tributarias en período ejecutivo con el Ayuntamiento (cláusula 23, p. 18-19; penalidad del 3 % si no se presentan).
  5. Declaración del 2 % de trabajadores con discapacidad (empresas de 50 o más) o medidas alternativas (Anexo II, p. 53).
  6. ENS categoría MEDIA (PPT, apartado 10, p. 12): obligación de ejecución, no de admisión; se incluye como riesgo de capacidad con esa salvedad.
  - Solvencia económica, técnica, experiencia, certificaciones y garantías: `not_specified` (no hay requisitos en los documentos leídos). Personal: «equipo suficiente y debidamente cualificado», sin número mínimo; la formación de grado universitario o FP «se considerará adecuada» (no es un requisito cerrado) (PPT, apartado 4, p. 4).
- **Dificultad (`ai_generated`, las etiquetas globales las calcula el pipeline):**
  - Complejidad técnica 7: multi-club, DRM y streaming, ENS categoría MEDIA, CCN-STIC 803 y accesibilidad.
  - Solvencia y admin 4: pocos requisitos admisibles; certificaciones de adjudicación y declaraciones del Anexo II.
  - Integraciones 5: ebooks con el club, FACe, identidad corporativa o Cl@ve y tenant Microsoft (condicionales).
  - Carga 6: 24/7, incidencias en 3, 24 y 72 horas, licencias en 24 horas, copias diarias.
  - Plazo 4: inicio previsto antes de la fecha de presentación del XML (ver duda 1).
  - Preparación de oferta 5: Anexo II con porcentajes y Sí/No, baja total y envío en dos fases.
  - Estado: `undetermined` en la plantilla; lo recalcula el pipeline.
- **Bloques de contenido:** `what` con 11 bloques rellenados con citas (`verified` salvo `maintenance`, que es `contradictory`, y `summary`, que es `ai_generated` con `pending_review`).
- **No está en los documentos:** fecha y hora de presentación; zona horaria; URL de presentación; garantías provisional y definitiva; solvencia económica y técnica; certificaciones; experiencia previa; número mínimo de personal; hitos de facturación; rectificaciones; plazo de garantía (no se determina, Anexo I, apartado 24).
- **Dudas para el supervisor:**
  1. **Inicio previsto y plazo de presentación.** El Anexo I, apartado 8 (PCAP, p. 39) dice «estando previsto su inicio el 1 de diciembre de 2026». El XML da la presentación el 11/12/2026 23:59. El inicio cae antes del plazo de presentación: error del pliego o incoherencia del XML. Revisar el anuncio.
  2. **Mantenimiento.** El PPT (apartados 1 y 3, p. 1 y 3) lo incluye. El Anexo I, apartado 5 (PCAP, p. 38) dice «Incluye mantenimiento: NO». Marcado `contradictory`.
  3. **Encaje.** El PPT (apartado 2.1, p. 1) incluye «software, hardware y comunicaciones» para el alojamiento, y las licencias de ebooks no son software por sí mismas. Lo he dejado en `yes` porque el objeto es una plataforma con mantenimiento y soporte. Confirmar.
  4. **Autenticación.** El PPT (apartado 2.1, p. 2) pide autenticación «independiente del sistema de gestión bibliotecario». El PPT (apartado 10, p. 12) delega en la identidad corporativa si la información no es pública. No está claro cuál aplica.
  5. **Fórmula en imagen.** La página 41 es una imagen («Y = M x X/K»), leída en el PNG renderizado. Confirmar la lectura. La cita de la fórmula va sin `quote`, como indica la guía.
  6. **Total del baremo.** El pliego no escribe «100». Lo he marcado `computed` (35 + 65).
  7. **Baja total.** La baja total suma las bajas adicionales de criterios técnicos (apartado 15, p. 43-44). Confirmar que la tabla se aplica tal cual en la justificación de anormalidad.
  8. **ENS como riesgo de exclusión.** No consta certificado en la oferta; lo he incluido solo como riesgo de capacidad. El supervisor decide si se mantiene en `exclusion_risks`.
  9. **Declaración de discapacidad y plan de igualdad (Anexo II, p. 53).** Es una declaración sin acreditación documental. Decidir si cuenta como requisito excluyente.
  10. **Documentos no descargados.** `general-1163e1db40` (estudio económico) podría traer costes o solvencia. Reintentar la descarga antes de dar el expediente por cerrado.
  11. **Fecha, hora y URL de presentación.** No constan en los pliegos. Confirmar con el anuncio de PLACSP, que no está entre los documentos.

---

## Comprobación

Salida literal del último comando (tras corregir tres citas que no coincidían con el texto y ampliar dos citas de tres y cuatro palabras):

```
> npm run analyze -- --date=2026-11-24 --accept-drafts --keys=placsp-643-21009879
analyze 2026-11-24 (solo placsp-643-21009879)
  texto: 5 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:39:51 INFO  [analyze] Fin de analyze  run_id=65 exit_code=0
```

Comprobación adicional: ninguna cita de la plantilla tiene menos de 5 palabras.
