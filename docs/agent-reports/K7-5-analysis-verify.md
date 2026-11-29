# K7-5 · Verificación de borradores de análisis · 2026-11-24

Agente: K7-5 (supervisor, Sonnet 5.5). Modelo registrado: `claude-sonnet-5-5`. Revisor: `verified`.

Expedientes: `placsp-643-21008927`, `placsp-643-21009401`, `placsp-643-21009809` (los tres encargados al inicio) y `placsp-643-21009879` (asignado después por el agente principal). Los borradores son de K6-E (Haiku) y K6-E2 (Haiku). K6-E se cortó sin informe: las dudas salen de las `notes` de los borradores y de mi lectura. Todo se contrastó con el texto original de los documentos, no con el borrador.

Archivos escritos (solo estos):
- `data/processed/2026-11-24/ai/analysis/placsp-643-21008927.json`, `placsp-643-21009401.json`, `placsp-643-21009809.json`, `placsp-643-21009879.json`
- PNG de render con prefijo de clave en `data/processed/2026-11-24/render/`: `placsp-643-21009401-legal-4ebd375b91-p18.png` (tabla de seguros) y `placsp-643-21009809-additional-e14f76206c-p1.png` a `-p19.png` (todo el cuadro de características, que no tiene texto legible). La página 41 del PCAP de 21009879 la renderizó K6-E2 y la comprobé.
- Este informe.

No he tocado borradores, PROGRESS.md, otras versiones verificadas ni código. `reviewed_at` sale de `date -Iseconds` en cada caso.

## Resumen

| key | fits | exclusion_reason | importe sin IVA | total de puntos | cambios (aprox.) |
|---|---|---|---|---|---|
| placsp-643-21008927 | no | licencias_sin_servicios | 25.200,00 € (lote 1: 11.925; lote 2: 13.275) | 100 (único criterio, precio) | 13 |
| placsp-643-21009401 | no | licencias_sin_servicios | 60.450,00 € | 100 (80 + 20; deducido, `pending_review`) | 22 |
| placsp-643-21009809 | no | licencias_sin_servicios | 23.170,00 € | 100 (75 + 25; deducido, `pending_review`) | 21 |
| placsp-643-21009879 | yes (con dudas) | (ninguna) | 28.820,96 € | 100 (35 + 65; deducido, `pending_review`) | 11 |

Criterio común para el encaje de los tres `no`: el pliego dice o implica que la prestación es el suministro o mantenimiento de un producto de un fabricante concreto, prestado por el propio fabricante o su partner autorizado, sin desarrollo a medida (SPEC §6: «licencias sin trabajos relevantes de software»). Son los tres casos fronterizos que K5 dejó en `uncertain`; los pliegos sí los resuelven. En los tres hay trabajo de servicio accesorio (horas de consultoría, migración, formación) que se deja anotado en `notes` por si el criterio del proyecto cambia.

---

## 1. placsp-643-21008927 · mantenimiento Evalos 8 y VIDsigner (Ayuntamiento de Burgos)

**Encaje: `no`, `licencias_sin_servicios`** (K5 lo tenía `uncertain`, el borrador `yes`).

Respuesta a la duda de K5 (correctivo o evolutivo):
- PPT apartado 2, p. 5: mantenimiento correctivo, preventivo y adaptativo, suministro de nuevas versiones y parches y soporte. No hay desarrollo evolutivo a medida.
- Informe de insuficiencia de medios (`general-db61bc6cdc`, p. 1): son soluciones de software propietario cuyo mantenimiento correctivo, evolutivo y de actualización de versiones solo puede prestarlo el fabricante o un distribuidor autorizado, al requerirse acceso al código fuente.
- PPT apartado 4.2, p. 7: el contratista debe acreditar ser fabricante, distribuidor o partner autorizado de VIDsigner.
- Lo único con carácter de servicio propio es la bolsa de 50 horas anuales del lote 2 (parametrizaciones, informes, migraciones, formación, integraciones), de importe menor y sin peso propio en el precio. Las tabletas son solo soporte (reparación o sustitución).

Cambios respecto al borrador:

| Campo | Antes | Después | Documento y página |
|---|---|---|---|
| fits_confirmed / exclusion_reason / categories | yes / null / [mantenimiento, software] | no / licencias_sin_servicios / [] | informe de insuficiencia de medios p. 1; PPT p. 5 y 7 |
| what.summary | `pending_review`, sin la limitación de fabricante | `verified` (ai_generated), reescrito con 4 citas | informe p. 1; PPT p. 5, 7, 9 |
| what.main_tasks | sin las tabletas | añadida la sustitución o reparación de tabletas | PPT p. 7 |
| what.maintenance | sin adaptativo | añadidas las adaptaciones por cambios normativos, sin coste y sin bolsa | PPT p. 11 (5.4.5) |
| what.security | sin biometría | añadida la plantilla biométrica cifrada | PPT p. 15 |
| money.budget_with_tax | `contradictory` («el supervisor debe confirmarlo») | `verified` 30.492,00 €: el 30.942,00 del texto de la cláusula 3.A es errata (el cuadro, el acuerdo de aprobación, el XML y 25.200 x 1,21 dan 30.492) | PCAP p. 4; aprobación p. 4 |
| money.budget_without_tax | sin lotes | nota y fuente con el desglose por lotes (11.925 y 13.275 €; coincide con el XML) | PCAP p. 4 |
| money.execution_period | solo las fechas del PPT | añadida la fuente del PCAP (inicio «en la fecha que se disponga en la adjudicación») y nota: 1 y 15 de noviembre de 2026 son anteriores a la publicación | PPT p. 6; PCAP p. 5 |
| money.guarantees | nota | nota ampliada (ni provisional ni definitiva; solo plazo de garantía de 3 meses, cláusula 28) | PCAP p. 20 |
| deadline | sin documentación del propuesto | añadida la documentación a 7 días hábiles (ROLECE, DNI, certificados, ENS, encargado de tratamiento) y notas sobre la fecha | PCAP p. 11-12 |
| solvency.certifications | `not_specified` | `verified`: acreditación de fabricante o partner de VIDsigner (lote 1) | PPT p. 7 |
| solvency.exclusion_risks | 3 riesgos, sin el de partner | añadido el de fabricante o partner autorizado; reforzado el ENS (lote 1 ALTA: «pocos operadores acreditan categoría alta») | PPT p. 7 y 40; PCAP p. 12 |
| difficulty.solvency_admin | 6 | 7 | PCAP p. 9, 12; PPT p. 7, 40 |
| notes | 9 | reescritas; añadida la fórmula | |

Comprobado sin cambios: importes, valor estimado (42.000 € con dos prórrogas de 8.400 €), criterio único de precio con «hasta 100 puntos», baja anormal (copiada literal, art. 85 RGLCAP y art. 149.4 LCSP, sin umbral propio), pagos mensuales, solvencia económica y técnica (importes por lote), ROLECE al cierre.

Dudas resueltas: mantenimiento correctivo frente a evolutivo (ver arriba); 30.942 frente a 30.492.
Dudas abiertas:
- La fórmula de precio se copia literal, `Pi = Pmax (Ofx/Ofi)` con Ofx el mayor porcentaje de baja sin temeridad y Ofi el de la oferta. Tal como está escrita da más de Pmax puntos a una oferta con menos baja que Ofx (cociente mayor que 1): parece una errata del pliego y no se corrige.
- La fecha de cierre del XML (2026-12-10) no se puede contrastar con el pliego: dice «décimo día hábil desde el siguiente a la publicación». Un recuento simple desde el 24/11 da el 9/12, pero el día de publicación en PLACSP puede ser otro.
- Tres anexos `.doc` sin texto extraído (Dec Responsable, Anexo II, Mod Proposicion). Una lectura de cadenas de texto, sin ejecutar nada, indica que repiten la declaración responsable, el encargado de tratamiento y el modelo de proposición del PCAP. No se citan.

Validación literal (sin `--accept-drafts`):
```
analyze 2026-11-24 (solo placsp-643-21008927)
  texto: 5 documentos con texto · 0 sin capa de texto (OCR pendiente) · 3 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
```

---

## 2. placsp-643-21009401 · SaaS A3INNUVA (Calvià 2000, S.A.)

**Encaje: `no`, `licencias_sin_servicios`** (K5 `uncertain`, borrador `yes`).

Por qué:
- Memoria justificativa p. 1: «en el que la prestación principal es el suministro (licencias de uso)». Acuerdo de inicio p. 2: «El objeto del contrato es la suscripción a la solución de gestión de nóminas A3INNUVA en modalidad SaaS». CPV principal 48450000 (paquetes de software de RR. HH.).
- Presupuesto (memoria p. 2): suscripción 3 x 16.900 € = 50.700 € (84 %), migración 3.000 €, bolsa de 90 horas x 75 € = 6.750 €. El soporte y las actualizaciones no tienen partida propia: son parte de la suscripción.
- Habilitación exigida: Partner Gold de Wolters Kluwer (PCAP F.5, PPT 3.1).
- Respuesta a la duda de K5: el mantenimiento es soporte y actualizaciones (incluidos cambios legales) de una aplicación de fabricante en SaaS, sin parametrización, integración ni evolución definidas. La implantación (análisis funcional, configuración, migración) y la formación existen, pero pesan el 5 %.

Cambios respecto al borrador:

| Campo | Antes | Después | Documento y página |
|---|---|---|---|
| fits_confirmed / exclusion_reason / categories | yes / null / [software, saas_integraciones] | no / licencias_sin_servicios / [] | memoria p. 1-2; acuerdo p. 2 |
| what.summary | `pending_review` | `verified` (ai_generated), reescrito con citas de la memoria y del acuerdo | memoria p. 1, 2; acuerdo p. 2; PPT p. 1 |
| what.functionalities | «hasta 800 trabajadores» sin más | nota: el acuerdo de inicio dice «de 801 a 900 trabajadores» | acuerdo p. 2 |
| what.integrations | WebServices y bolsa | aclarado que el PPT no detalla ninguna integración y que la bolsa de 90 h solo está en el cuadro de precios de la memoria (el PCAP y el PPT no regulan su alcance) | PPT p. 1; memoria p. 2 |
| money.extensions | fuente `Admisión de prórroga del contrato` (no dice «NO») | fuente de la memoria: «para la que no se contempla la posibilidad de prórroga» | memoria p. 2 |
| money.payment_method / partial_payments | `contradictory`, value null | `contradictory` con value (cuadro O mensual frente a «Forma pago: ANUAL» del acuerdo) y nota | PCAP p. 8; acuerdo p. 1 |
| money.guarantees | texto truncado y fuente que era un encabezado | reescrita: definitiva 5 %, provisional y complementaria no, garantía de 1 mes; con citas que lo sostienen | PCAP p. 6; memoria p. 7 |
| money.execution_period | solo 30 días | nota: el PCAP remite al PPT; el acuerdo trae «Inicio previsto: 2025-01-01» (dato antiguo); anualidades 2027 a 2029 | PCAP p. 4; memoria p. 3 |
| criteria.declared_total | `verified` | `pending_review` (deducido: el pliego escribe 80 %, 20 % y puntos por criterio, no un total) | PCAP p. 12 |
| criteria 2.2 y 2.4 | «niveles de 0 a 100 %» | corregido: el pliego define niveles solo para 2.1, 2.3 y 2.5; en 2.2 y 2.4 no | PCAP p. 12-14 |
| criteria 2.1 | sin la cláusula de IA | anotado que el texto añade «Utilización de herramientas de inteligencia artificial para la gestión de consultas.» sin explicar cómo puntúa | PCAP p. 12 |
| criteria.abnormal_low | «art. 149 LCSP» | añadido que el pliego remite a «los indicados reglamentariamente» sin citar el reglamento | PCAP p. 7 |
| deadline.deadline_iso / date | `pending_review` / `computed` | `not_specified` con nota: 15 días naturales desde la publicación da 09/12/2026, igual que el XML | PCAP p. 6 |
| solvency.economic | `pending_review` | `contradictory`: «una vez y media el valor anual» (30.225 €) frente a la cifra escrita 90.675 € (1,5 x el valor estimado total) | PCAP p. 4; memoria p. 3 |
| solvency.qualifications | sin partner | añadido Partner Gold (PCAP F.5) y personal acreditado por el fabricante | PCAP p. 6; PPT p. 1 |
| solvency.security_ens | `verified` | `contradictory`: el PPT pide ENS medio, el PCAP (F.2) no | PPT p. 1; PCAP p. 5 |
| solvency.guarantees | cita que no sostenía los importes | definitiva 5 % y seguros de RC con la tabla de la p. 18 (imagen renderizada y leída: 600.000 € en RC profesional, explotación y patronal; 150.000 € por víctima y daños a archivos; 6.000 € de defensa) | PCAP p. 6, 17, 18 |
| solvency.exclusion_risks | 4 | 6: añadidas la solvencia técnica del 70 % (14.105 €, cálculo propio) y el especialista de formación con 5 años | PCAP p. 4-5 |
| difficulty | solvency_admin 7, integrations 6 | 8 (Partner Gold, ISO, seguros) y 4 (no hay integración obligatoria definida) | |
| notes | 11 | reescritas | |

Comprobado sin cambios: 60.450 € sin IVA, 12.694,50 € de IVA, 73.144,50 € con IVA, valor estimado 60.450 € (coinciden con el XML), 3 años sin prórroga, precio `(OfM / OfP) x PUN` (sin decir si con o sin IVA), subcriterios 4 + 5 + 3 + 5 + 3 = 20, certificaciones ISO 9001 e ISO 14001 del PCAP y del XML.

Dudas resueltas: forma del importe (precios máximos unitarios); fecha de cierre; tabla de seguros.
Dudas abiertas:
- Trabajadores: 800 (PPT, memoria) frente a 801-900 (acuerdo).
- Forma de pago: anual (acuerdo) frente a factura mensual (PCAP, texto de plantilla que habla de mercancías).
- Certificaciones: PCAP y XML piden ISO 9001 e ISO 14001; el PPT añade ISO 27001 y ENS medio. Sin cláusula de prevalencia disponible.
- Umbral de solvencia económica (30.225 € o 90.675 €).
- No están entre los documentos las cláusulas administrativas generales de Calvià 2000 (aprobadas el 23/11/2023, publicadas en el perfil): pueden contener condiciones que aquí no constan. El modelo de oferta `.xlsx` no tiene texto.

Validación literal:
```
analyze 2026-11-24 (solo placsp-643-21009401)
  texto: 5 documentos con texto · 0 sin capa de texto (OCR pendiente) · 1 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
```

---

## 3. placsp-643-21009809 · licencias DocuWare y bolsa de horas (Ayuntamiento de Santander)

**Encaje: `no`, `licencias_sin_servicios`** (K5 `uncertain`, borrador `uncertain`).

Por qué (PPT):
- Apartado 1, p. 1: «La prestación principal del contrato es el suministro de licencias, suscripciones, actualizaciones y componentes necesarios para mantener operativo el sistema DocuWare existente». La bolsa de 50 horas es accesoria y solo para «actuaciones puntuales de actualización, adaptación o migración técnica».
- Apartado 11, p. 3: el mantenimiento de fabricante y el soporte «no constituyen un servicio independiente». Apartado 16, p. 6: la bolsa «no tendrá por objeto la prestación de un servicio ordinario y continuado de mantenimiento».
- La bolsa son 6.000 € de 23.170 € (26 %), a 120 €/hora de referencia. CPV 48218000-9 (paquetes de software de gestión de licencias). Se exige ser partner oficial de DocuWare (PPT 13.2).
- Respuesta a la duda de K5 sobre el alcance: las horas cubren actualización de versión, adaptaciones, migración puntual, configuración de archivadores y verificaciones posteriores; no hay desarrollo.

Cambios respecto al borrador (el cuadro de características son 19 páginas de imagen; se renderizaron todas y se leyeron):

| Campo | Antes | Después | Documento y página |
|---|---|---|---|
| fits_confirmed / exclusion_reason / categories | uncertain / null / [software] | no / licencias_sin_servicios / [] | PPT p. 1, 3, 5, 6; cuadro p. 2 |
| what.summary | `pending_review`, fuente sin cita en imagen | `verified` (ai_generated), 5 fuentes con citas del PPT | PPT p. 1, 3, 5 |
| what.maintenance | sin el matiz | mantenimiento de fabricante vinculado a licencias, con cita | PPT p. 3 |
| money.execution_period | `pending_review` | `contradictory`: PPT fija 1/1/2027 a 31/12/2029; el cuadro cuenta 36 meses desde la aceptación de la adjudicación | PPT p. 1; cuadro p. 5, 13 |
| money.extensions | fuente en imagen de un solo apartado | añadido el apartado 37 (no se prevén modificaciones) | cuadro p. 5, 16 |
| money.guarantees | sin plazo de garantía | añadido que el plazo de garantía no procede | cuadro p. 8, 12, 16 |
| criteria.declared_total | `pending_review` con origen `official` | `pending_review` con origen `computed` (el cuadro no escribe total) y umbral mínimo «no procede» | cuadro p. 8-10 |
| criteria subcriterios | sin avisos | tramo omitido: 5 entornos on-premise no puntúan; no se dice de qué certificación son los técnicos | cuadro p. 9-10 |
| criteria.abnormal_low | solo la primera frase | literal completo con «Se seguirá el procedimiento establecido en el artículo 149 LCSP» | cuadro p. 11 |
| deadline.submission_url | `not_specified` | `verified` https://www.contrataciondelestado.es (PCAP cláusula 15) | PCAP p. 8 |
| deadline.required_documentation | sin documentación técnica | añadida la documentación del punto 13 del PPT con la oferta | cuadro p. 8 |
| deadline (fecha) | nota de cálculo | nota ampliada: el cómputo de «10 días hábiles» no está definido | cuadro p. 6 |
| solvency.qualifications | `not_specified` | `contradictory`: PPT 13.2 exige partner oficial DocuWare (Gold o equivalente); el cuadro dice «Habilitación empresarial: No se exige» | PPT p. 4; cuadro p. 3 |
| solvency.exclusion_risks | 3 | 4: añadida la prohibición de subcontratar y la exclusión de ofertas que incumplan los criterios técnicos (cuadro p. 12) | cuadro p. 12, 16 |
| difficulty | solvency_admin 5, bid_preparation 3 | 6 y 4 | |
| notes | 10 | reescritas | |

Comprobado sin cambios: 23.170 € sin IVA, 4.865,70 € de IVA, 28.035,70 € con IVA y valor estimado 23.170 € (coinciden con el XML; licencias 5.600 + 5.720 + 5.850 + bolsa 6.000), fórmula `P = 75 * (PL-Pov) / (PL-Pob)`, tramos de experiencia (partner 2/5/8/10, entornos 2/4/8/10, técnicos 1/3/4/5), baja anormal (10 puntos sobre la media), pago anual por licencia, solvencia con «no se exige acreditación (art. 159.6 b LCSP)», sin garantías, subcontratación no permitida.

Dudas resueltas: fórmula y tramos de experiencia (leídos en las imágenes, sin ambigüedad); URL de presentación.
Dudas abiertas:
- Plazo de ejecución (PPT frente a cuadro).
- Habilitación de partner (cuadro frente a PPT); riesgo explícito en `exclusion_risks`.
- Cierre: 10 días hábiles desde la publicación; el XML da 2026-12-10. Un recuento simple daría el 9/12 (8 de diciembre inhábil), el cómputo exacto no está definido.
- Qué precio se compara en la fórmula (total o parte): no se dice.

Validación literal:
```
analyze 2026-11-24 (solo placsp-643-21009809)
  texto: 4 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
```

---

## 4. placsp-643-21009879 · plataforma de clubes de lectura virtuales (Ayuntamiento de Madrid)

**Encaje: `yes` (software, saas_integraciones), con dudas** (K5 `uncertain`, borrador `yes`). Este es el único de los cuatro que no sale como `no`.

A favor:
- El PPT (apartado 1) define el objeto como el arrendamiento de una plataforma con salas de lectura, ebooks y mantenimiento. Pide alojamiento 24/7, al menos 3 clubes con 500 usuarios concurrentes cada uno, chat, mensajes y foro, DRM o streaming, accesibilidad RD 1112/2018, personalización de imagen corporativa, ENS MEDIA y análisis de riesgos CCN-STIC 803.
- De los 100 puntos, 65 valoran plazos de servicio y funcionalidades de la plataforma (20 incidencias, 15 disponibilidad de ebooks, 30 contenidos adicionales de la plataforma); ninguno valora títulos de catálogo.
- A diferencia de los tres `no`, no se exige ser fabricante ni partner, y el contratista presta el servicio de la plataforma, no revende un producto de terceros.

En contra o dudoso (no lo resuelven los pliegos):
- El PPT (2.1) dice que la plataforma incluye «software, hardware y comunicaciones» para el alojamiento.
- Las licencias de ebooks son contenido, no software.
- El CPV del Anexo I es 30211300-4 «Plataformas informáticas» (familia de hardware).
- La memoria (p. 2) dice que el proveedor es único por ser el propietario del software, que lo mantiene y explota; hay un contrato anterior (300/2022/00183).
- El estudio económico (`general-1163e1db40`) y el informe de consultas preliminares (`general-06c03e95f4`) no se pudieron descargar (HTTP 500 del servidor, no el WAF): `not_available`. Podrían decir qué parte del precio es plataforma y cuál contenido. No se ha deducido nada de sus títulos.

Cambios respecto al borrador:

| Campo | Antes | Después | Documento y página |
|---|---|---|---|
| what.summary | `pending_review` | `verified` (ai_generated), con cita del proveedor propietario de la memoria | memoria p. 2; PCAP p. 35, 41; PPT p. 1 |
| what.maintenance | `contradictory`, 2 fuentes | sigue `contradictory`, con 3 fuentes que lo incluyen (PPT, memoria, Anexo I 1.4) frente a una línea de plantilla («Incluye mantenimiento: NO», Anexo I 5, p. 38) | PPT p. 3; PCAP p. 36, 38; memoria p. 2 |
| what.mandatory_technologies | sin CPV | añadido CPV 30211300-4 | PCAP p. 35 |
| money.budget_without_tax | sin desglose | nota: tanto alzado, media de dos precios de mercado, costes directos 25.964,83 € e indirectos 2.856,13 € | PCAP p. 37-38 |
| money.execution_period | sin nota | aclarado que las anualidades (2026: 0 €; 2027 y 2028: 17.436,68 €) cuadran con ocho facturas trimestrales vencidas y que el «1/12/2026» previsto no puede cumplirse con el cierre del XML el 11/12/2026 | PCAP p. 38-39 |
| money.guarantees | sin fuente útil | no se menciona garantía; el plazo de garantía «no se determina» (arrendamiento de plataforma) | PCAP p. 50 |
| criteria.declared_total | `verified` (computed) | `pending_review` (deducido; el pliego escribe 35 y 65, no 100) | PCAP p. 40-41 |
| criteria.abnormal_low.pliego_text | texto que alteraba la tercera regla («cuyas bajas excedan») | copiado literal de la p. 44; añadidas las bajas adicionales (máx. 1,43 puntos porcentuales, cálculo propio) | PCAP p. 43-44 |
| deadline.submission_procedure | sin el sobre al Registro | añadida la entrega del dispositivo al Registro del Área de Cultura si la oferta no se completa | PCAP p. 11, 40 |
| solvency.exclusion_risks | 5 (incluía ENS) | 5: quitado el ENS (es obligación de ejecución y no se pide certificado) y añadida la exclusión de empresas de terceros Estados sin acuerdo internacional (Anexo I 1.8) | PCAP p. 36 |
| difficulty | solvency_admin 4, bid_preparation 5 | 3 y 3 | |
| notes | 12 | reescritas; corregida la causa de los documentos sin descargar (HTTP 500, no WAF) | |

Comprobado sin cambios: 28.820,96 € sin IVA, 6.052,40 € de IVA, 34.873,36 € con IVA, valor estimado 57.641,92 € con la prórroga (coinciden con el XML), 24 meses prorrogables hasta 24, facturación trimestral (importe adjudicado entre 8), criterios 35 + 20 + 15 + 30 con todos sus tramos, fórmula `Y = M x X/K` (leída en el PNG de la p. 41), sin solvencia ni habilitación ni seguros («Procede: NO»), Registro de Licitadores (cláusula 14).

Dudas resueltas: la fórmula en imagen; el cuadro de anualidades; el desglose por criterios.
Dudas abiertas: el encaje (ver arriba); el mantenimiento `contradictory`; autenticación independiente (PPT 2.1) frente a identidad corporativa o Cl@ve (PPT 10); fecha y hora de cierre, que el PCAP remite al anuncio (la oficial es la del XML, 2026-12-11 23:59).

Validación literal:
```
analyze 2026-11-24 (solo placsp-643-21009879)
  texto: 5 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
```

---

## Observaciones transversales

1. Dos pliegos (21009401 y 21009809) discrepan entre el cuadro o PCAP y el PPT en certificaciones o habilitación. Cuando el PPT pide más que el PCAP se ha marcado `contradictory` y el riesgo queda explícito, sin elegir.
2. Los tres `declared_total` de 21009401, 21009809 y 21009879 son deducidos (suma de puntos) y se dejan `pending_review`. Solo el de 21008927 (única valoración, «Hasta 100 puntos») es literal del pliego.
3. En los cuatro, la fecha y hora de cierre salen del XML; los pliegos dan una regla relativa o remiten al anuncio. En 21008927 y 21009809 el recuento simple de «10 días hábiles» desde el 24/11 daría el 9/12 y el XML da el 10/12: no se resuelve.
4. Si el proyecto decide que el mantenimiento o la suscripción de software de terceros prestados por partner sí cuenta (por ejemplo, por las horas de consultoría), los tres `no` habría que reabrirlos: están anotados como casos fronterizos en sus `notes`.
