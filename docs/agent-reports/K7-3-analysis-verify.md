# K7-3 · Verificación de borradores de análisis (supervisor)

Fecha: 2026-11-29 · Lote: `data/processed/2026-11-24` · Modelo: claude-sonnet-5-5 · reviewer: `verified`

Archivos escritos: `data/processed/2026-11-24/ai/analysis/{placsp-1044-20891246,placsp-1044-20997736,placsp-1044-20997641}.json`, tres PNG de render (`data/processed/2026-11-24/render/placsp-1044-20997641-legal-8f0dda37ec-p4.png`, `-p5.png`, `-p39.png`) y este informe. No se tocaron borradores, PROGRESS.md ni código. Los scripts de generación quedaron en el scratchpad, fuera del proyecto.

Método: leí PCAP y PPT completos de GLPI y del ICUB, el PPT completo y las partes relevantes del PCAP de Forticare (40 páginas, plantilla general). Todo se contrastó con el texto original y, donde el texto extraído estaba solapado por el sello o eran casillas y fórmulas, con la imagen de la página. `reviewed_at` sale de `date -Iseconds` (19:42, 19:43 y 19:45).

## 1. placsp-1044-20891246 · AMVISA, soporte Forticare

**Encaje: `no`, `servicio_tic_fuera_de_objeto`** (confirmado, como esperaba K5). El objeto es la renovación del soporte FortiCare Premium que debe dar directamente el fabricante Fortinet, más suscripciones (UTP y otros) y sustitución avanzada de hardware (RMA) de equipos de red y seguridad (PPT p. 1-3). No hay desarrollo, implantación ni mantenimiento de software propio. Se descartan `hardware` y `telecom` porque no se suministra equipamiento. `licencias_sin_servicios` también sería defendible, pero el contrato incluye asistencia técnica 24x7 del fabricante.

Documentos: el PCAP es la plantilla de AMVISA y remite a los apartados A a L del Cuadro de Características (presupuesto C.1, valor estimado C.2, duración D.1, abono C.7, solvencia F, criterios J, dirección H.3). El Cuadro no está entre los documentos. Importes, duración, criterios, plazo y solvencia siguen `not_available`.

Cambios respecto al borrador:

| Campo | Antes → después | Documento y página |
|---|---|---|
| `categories` | `["mantenimiento"]` → `[]` | Criterio de los demás `no` verificados |
| `what.summary` | Más preciso: soporte prestado directamente por Fortinet, equipos, RMA; 5 citas en vez de 4 | PPT p. 1-3, PCAP p. 1 |
| `what.main_tasks` | `not_available` → 3 tareas (asistencia 24x7x365 con respuesta de 1 h / siguiente día laborable, actualizaciones, RMA) | PPT p. 3 |
| `what.mandatory_technologies` | `not_available` → FortiCare Premium proporcionado por el fabricante y suscripciones UTP | PPT p. 1 y 3 |
| `what.maintenance` | `not_available` → cobertura ininterrumpida durante toda la vigencia, incluidas prórrogas | PPT p. 3 |
| `money.vat_rate` | Se añade nota: el 21 % es del modelo de proposición, no del Cuadro | PCAP p. 38 |
| `money.payment_method` | `not_available` → pago a 30 días desde la aprobación de la factura | PCAP p. 30 (13.1) |
| `money.billing_milestones` | `not_available` → facturación anual al inicio de cada año | PPT p. 4 |
| `money.guarantees` | `not_available` → `pending_review`: el PCAP 9.4 fija 5 % de definitiva, pero 9.3 la condiciona al apartado E del Cuadro (ausente) | PCAP p. 16-17 |
| `deadline.required_documentation` | `not_available` → memoria técnica sin precio, DEUC, Anexo II, proposición Anexo I | PPT p. 4, PCAP p. 9-10 |
| `deadline.submission_platform` | Nota: el PCAP remite a H.3 del Cuadro; solo consta el perfil en la plataforma de Euskadi | PCAP p. 6 y 13 |
| `notes` | Reescritas (equipos del alcance, EOS fuera del contrato, XML sin contrastar, Cuadro ausente) | PPT p. 2 |

Dudas del ejecutor: la de `servicio_tic_fuera_de_objeto` frente a `hardware` o `telecom` queda resuelta (arriba). La de reanalizar si se consigue el Cuadro sigue abierta: el Cuadro no está disponible y por eso no se rellenan importes, criterios ni solvencia. Referencia del XML, no contrastada: 35.050 € sin IVA, valor estimado 77.110 €, 2 años, plazo 2026-11-26 14:00.

Validación literal:

```
$ npm run analyze -- --date=2026-11-24 --keys=placsp-1044-20891246
19:42:42 INFO  [analyze] analyze: fin  run_id=76 counts={"valid":1,"invalid":0,"pending":0} text={"documents_with_text":2,"needs_ocr":0,"without_extraction":0}
analyze 2026-11-24 (solo placsp-1044-20891246)
  texto: 2 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:42:42 INFO  [analyze] Fin de analyze  run_id=76 exit_code=0
```

## 2. placsp-1044-20997736 · ICUB, oficina técnica de proyectos web

**Encaje: `no`, `servicio_tic_fuera_de_objeto`** (confirmado). Respuesta a la duda de K5: no incluye desarrollo (PPT p. 5: «no inclou la realització directa de desenvolupaments»; PCAP p. 3: «sense incloure en cap cas la realització directa de desenvolupaments tecnològics») ni mantenimiento de webs: el mantenimiento web es un contrato distinto al que esta oficina da apoyo de seguimiento (PPT p. 1). Es coordinación, planificación y consultoría sobre proyectos web (CPV 72220000-3). `no_tic` descartado porque sí es un servicio informático.

Importes contrastados con PCAP y XML, sin cambios: 57.953,80 € sin IVA, IVA 21 % = 12.170,30 €, 70.124,10 € con IVA (p. 4); valor estimado 278.178,24 € = 57.953,80 + 3 prórrogas de 57.953,80 + 20 % de modificaciones (46.363,04) (p. 6). Duración 1 año desde el 1/1/2027 y hasta 3 años de prórroga (p. 7). Son precios unitarios (545 h sénior y 800 h júnior estimadas, p. 5).

Cambios respecto al borrador:

| Campo | Antes → después | Documento y página |
|---|---|---|
| `what.summary` | Añade el apoyo al contrato de mantenimiento web (otro contrato), equipo de dos perfiles y cita del PCAP | PPT p. 1 y 5, PCAP p. 3 |
| `what.main_tasks`, `mandatory_technologies`, `deliverables`, `security`, `staffing` | `not_available` → rellenados (coordinación, reporting mensual, Microsoft 365 y Drupal, ENS nivel bajo, equipo sénior y júnior con titulación y experiencia) | PPT p. 1, 4, 5, 8, 9, 11, 14, 15 |
| `money.execution_period` | `not_available` → 1 año (acta de inicio) | PCAP p. 28 |
| `money.payment_method`, `billing_milestones` | `not_available` → factura mensual, conformada en 10 días naturales; precios máximos por hora | PCAP p. 4 y 28 |
| `money.guarantees` | `not_available` → `contradictory`: 5 % del presupuesto neto, que el PCAP cifra en 2.899,20 €; el 5 % de 57.953,80 € es 2.897,69 € (cálculo propio) | PCAP p. 27 y 4 |
| `deadline.time` | `not_available` → 12:00 (la fecha no consta, remite al anuncio) | PCAP p. 14 (9.7) |
| `deadline.submission_platform`, `submission_url`, `submission_procedure` | `not_available` → Portal de contratación electrónica del Ayuntamiento de Barcelona, tres sobres A/B/C, lenguas cooficiales | PCAP p. 10 y 14 |
| `deadline.required_documentation` | `not_available` → sobre A (DEUC y anexos), B (plan de trabajo de 15 páginas), C (oferta económica y criterios automáticos) | PCAP p. 11, 13 y 18 |
| `solvency.economic`, `technical`, `qualifications` | `not_available` → 417.267,36 € de volumen de negocios; 333.813,89 € en servicios similares; titulaciones y formación Drupal 10 de 40 h | PCAP p. 9-10 |
| `solvency.exclusion_risks` | `[]` → 3 requisitos excluyentes | PCAP p. 9-10 |
| `notes` | Reescritas, con el baremo (45 de juicio de valor + 55 automáticos = 100 declarado en la 10.5) y la baja anormal | PCAP p. 17-23 |

El baremo queda en notas y no en `criteria`, porque el expediente no encaja (la fórmula de precio, p. 21, es una imagen que no se revisó). La dificultad no se puntúa.

Dudas del ejecutor: `servicio_tic_fuera_de_objeto` frente a `no_tic`, resuelta. El plazo del XML (2026-12-28 12:00) queda parcialmente contrastado: el PCAP confirma el límite de las 12:00 (p. 14) pero no la fecha. Abierta: la discrepancia de 1,51 € de la garantía, que los documentos no resuelven.

Validación literal:

```
$ npm run analyze -- --date=2026-11-24 --keys=placsp-1044-20997736
19:43:28 INFO  [analyze] analyze: fin  run_id=79 counts={"valid":1,"invalid":0,"pending":0} text={"documents_with_text":2,"needs_ocr":0,"without_extraction":0}
analyze 2026-11-24 (solo placsp-1044-20997736)
  texto: 2 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:43:28 INFO  [analyze] Fin de analyze  run_id=79 exit_code=0
```

## 3. placsp-1044-20997641 · Diputació de Tarragona, GLPI SaaS

**Encaje: `yes`, acotado** (`saas_integraciones`, `software`, `mantenimiento`; subcategoría `api`). Respuesta a la duda de K5: no es solo suscripción. Incluye hosting en un cloud privado del adjudicatario, entrega de la plataforma configurada y mantenimiento avanzado de GLPI y sus plugins (PPT p. 5-7). El presupuesto se desglosa en licencia 3.600 €, hosting 4.800 € y mantenimiento 6.000 € al año (PCAP Anexo II, p. 32). Lo obligatorio no incluye desarrollo: el desarrollo y la IA (plugins con IA, chatbot de IA generativa, API para SITMUN, notificaciones push, módulos móviles) solo cuentan en las mejoras puntuables, hasta 55 de los 100 puntos (criterios 2.3, 2.4 y 2.5). Por eso no es `licencias_sin_servicios`, pero el perfil de proveedor es el de un distribuidor GLPI (Silver Partner como mínimo). Es el caso más fronterizo de los tres: si se quisiera ser más estricto con el encaje, `uncertain` sería la alternativa, no `no`.

Importes contrastados con el PCAP (p. 3) y el XML, sin cambios: 57.600 € sin IVA, IVA 21 % = 12.096 €, 69.696 € con IVA, valor estimado 59.904 € (57.600 + 2.304 de modificaciones del 4 %). Duración 4 años desde el 1/1/2027 o la formalización.

Cambios respecto al borrador:

| Campo | Antes → después | Documento y página |
|---|---|---|
| `subcategories` | `["api","mantenimiento_evolutivo"]` → `["api"]`: no hay mantenimiento evolutivo, solo soporte | PPT p. 6-7 |
| `what.summary` | Añade el desglose del presupuesto y que el desarrollo solo está en las mejoras | PCAP p. 1, 32, 43; PPT p. 3 |
| `what.main_tasks` | Reformulado: licencia Standard, hosting con supervisión y copias, plataforma configurada, mantenimiento avanzado | PPT p. 3, 6, 7 |
| `what.training` | Quita la cláusula genérica de cursos del PCAP (4.4), que el PPT no activa; queda solo las sesiones informativas | PPT p. 7 |
| `what.accessibility` | Nota: la única mención es el título del criterio 2.5 (móviles) | PCAP p. 43 |
| `money.extensions` | Duda resuelta: prórroga NO (comprobada en la imagen de la p. 4) y valor estimado sin prórrogas. Modificaciones: Anexo XVI, 4 %, solo por más licencias o nuevos plugins. Quitada la nota «a revisar» | PCAP p. 3, 4, 12, 48 |
| `money.guarantees` | Definitiva y complementaria NO (imagen p. 5); garantía de 6 meses desde el fin del contrato | PCAP p. 4, 5, 28 |
| `criteria.declared_total` | Sigue `not_specified`; nota: 100 es deducido (el pliego dice «fins a 20» y «fins a 80») | PCAP p. 41 |
| `criteria.price_formula` | Fórmula literal confirmada en la imagen; variables: solo IL = 57.600 € y VP = 1 están definidas; Ov, Om y P no | PCAP p. 41 |
| `criteria.abnormal_low` | Solo estaba el supuesto de un licitador; ahora literal con los tres (uno, dos, tres o más). Con 2 o más licitadores se mide sobre la puntuación total, no sobre el precio. El pliego no cita ningún artículo de la LCSP: sin `legal_reference`; explicación del art. 149 LCSP marcada `ai_generated` | PCAP p. 17, 43, 44 |
| `deadline.submission_procedure` | Corregido: sobre único con declaración responsable, proposición económica y referencias técnicas; la documentación previa se pide al mejor licitador en 7 días hábiles | PCAP p. 15 y 18 |
| `deadline.required_documentation` | Quita Silver Partner y ENS (el pliego no dice cuándo se aportan) | PCAP p. 15, 43, 46 |
| `solvency.economic`, `technical`, `prior_experience` | Nota: la acreditación documental no es exigible en este procedimiento (art. 159.6 LCSP) | PCAP p. 39 |
| `solvency.certifications` | Sin ISO (imagen p. 39) y condiciones especiales del Anexo XIII | PCAP p. 39, 46 |
| `solvency.registries` | Corregido: certificado ROLECSP/RELI y declaración de vigencia del mejor licitador, 7 días hábiles | PCAP p. 18-19 |
| `solvency.security_ens` | Sigue `contradictory` (MIG p. 2 frente a ALTO p. 46), nota ampliada | PCAP p. 2 y 46 |
| `solvency.exclusion_risks` | Mismos 4; `why` reescritos (Silver Partner y ENS como condiciones de ejecución del Anexo XIII, sin momento de acreditación; los umbrales sin acreditación documental) | PCAP p. 39 y 46 |
| `difficulty.factors` | `solvency_admin` 6 → 7 (ENS con certificación más Silver Partner); `integrations` 6 → 5 (lo obligatorio es un solo mecanismo de acceso a datos); `timeline` 3 → 6 (el XML da 2026-12-02, 8 días tras la publicación); `bid_preparation` 5 → 4 (sobre único sin memoria técnica); `technical_complexity` y `workload` mantienen 5 y 4 con justificación reescrita | PCAP p. 13, 15, 39, 43, 46; PPT p. 5 |
| `notes` | Reescritas | — |

Dudas del ejecutor:

1. `yes` frente a `uncertain`: resuelta, `yes` acotado (arriba).
2. ENS MIG frente a ALTO: sigue abierta (`contradictory`). Ningún documento lo aclara.
3. Silver Partner, ¿solvencia o condición de ejecución?: resuelta. Es una condición especial de ejecución del Anexo XIII («requisit imprescindible», causa de resolución), no un requisito del Anexo VI. Se mantiene como riesgo de exclusión por prudencia.
4. Significado de Ov, Om y P: sigue abierta. La imagen confirma la fórmula pero no los define. Lectura no confirmada, anotada en `notes`: Ov = oferta valorada, Om = la más baja, P = 20 puntos.
5. Plazo de presentación: sigue sin constar en los documentos; XML 2026-12-02 14:00.

Validación literal:

```
$ npm run analyze -- --date=2026-11-24 --keys=placsp-1044-20997641
19:45:05 INFO  [analyze] analyze: fin  run_id=83 counts={"valid":1,"invalid":0,"pending":0} text={"documents_with_text":2,"needs_ocr":0,"without_extraction":0}
analyze 2026-11-24 (solo placsp-1044-20997641)
  texto: 2 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:45:05 INFO  [analyze] Fin de analyze  run_id=83 exit_code=0
```

## 4. Tabla resumen

| key | fits | Importe sin IVA | Total de puntos | Nº de cambios |
|---|---|---|---|---|
| placsp-1044-20891246 | no (`servicio_tic_fuera_de_objeto`) | no consta en los documentos (XML: 35.050 €) | no consta (Cuadro ausente) | 12 |
| placsp-1044-20997736 | no (`servicio_tic_fuera_de_objeto`) | 57.953,80 € | 100 declarado (PCAP 10.5), solo en notas | 20 |
| placsp-1044-20997641 | yes (acotado) | 57.600,00 € | 100 deducido (20 + 80; el pliego no lo declara) | 28 |

Nº de cambios: campos o bloques modificados respecto al borrador, contando cada factor de dificultad por separado.

El comando `analyze` se lanzó siempre con `--keys` y sin `--accept-drafts`. Una primera ejecución en segundo plano se colgó por un error mío en un heredoc (no por `analyze`) y la detuve; no escribió nada.
