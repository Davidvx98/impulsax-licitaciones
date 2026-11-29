# K7-6 · Aplicación de D-011 y comprobación de los 4 bloques

Supervisor: Sonnet 5.5. Fecha: 2026-11-29. Archivos escritos: `placsp-1044-20997641.json` y `placsp-643-20867653.json` (en `data/processed/2026-11-24/ai/analysis/`) y este informe. No se tocó nada más.

## Tarea 1 · D-011

La regla se aplica a los dos expedientes. En ambos he comprobado el requisito en el texto extraído del pliego.

### GLPI SaaS (`placsp-1044-20997641`)

- Requisito: PCAP `legal-8f0dda37ec`, Anexo XIII «Condicions especials d'execució del contracte», **p. 46**: «És requisit imprescindible que l'adjudicatari sigui com a mínim Silver Partner de GLPI. Haurà d'aportar la certificació acreditativa corresponent.»
- Matiz: es condición especial de ejecución (art. 202 LCSP), con incumplimiento = causa de resolución. No es un requisito de solvencia. Lo he dejado escrito así en la nota. D-011 habla de «el pliego exige ser fabricante o partner autorizado» sin distinguir en qué cláusula, y además el objeto principal es el suministro de la plataforma GLPI SaaS (licencia GLPI Network Standard 3.600 € al año). La regla se aplica.
- Refuerzo: PPT `technical-04f7559ed1`, p. 5, habla de contratar la plataforma a «distribuïdors homologats de GLPI».
- Cambios: `fits_confirmed` yes → no; `exclusion_reason` null → `licencias_sin_servicios`; `categories` y `subcategories` → `[]` (el esquema no exige nada para `no`; es lo que hacen DocuWare 21009809 y Fortinet 20891246). `reviewer: verified`, `model: claude-sonnet-5-5`, `reviewed_at: 2026-11-29T20:15:01+01:00` (salida de `date -Iseconds`).
- Nota nueva en primer lugar de `notes` (D-011 + requisito + cita + página). La nota anterior «Encaje: yes, acotado» pasa a decir «Valoración funcional previa de K7 (anterior a D-011)…» para que no se contradigan. Se amplía `changes` con una línea K7-6. El resto del análisis (importes, baremo, plazo, solvencia, dificultad) no se ha tocado.

### EUROCOP (`placsp-643-20867653`)

- Requisito: Cuadro de características (ANEXO) `additional-33a1ce4596`, apartado F.6, **p. 8**: «F.6: Habilitación empresarial o profesional exigida: - empresa fabricante de EUROCOP o partner autorizado.»
- Refuerzo: PCAP `legal-e6986ba1bc`, cláusula 16.1, p. 16, manda acreditar la habilitación profesional a la empresa con la mejor puntuación (ya estaba como fuente en `exclusion_risks`).
- Cambios: iguales que en GLPI (fits no, `licencias_sin_servicios`, categorías y subcategorías `[]`, `reviewer`/`model`, `reviewed_at: 2026-11-29T20:15:01+01:00`). Nota D-011 al principio de `notes`; la nota «Encaje: yes» pasa a «Valoración funcional previa de K7 (anterior a D-011)…». El campo `changes` no existe en este archivo y no se ha añadido.

## Tarea 2 · Los 4 bloques de las dos licitaciones seleccionadas

He contrastado cada campo con el texto de los pliegos (páginas citadas) y con las imágenes renderizadas donde el texto estaba solapado o era imagen (Reus p. 15, clubs p. 41). **No he encontrado errores ni omisiones claras, así que no he modificado ninguno de los dos archivos** (siguen con el `reviewed_at` de K7-1R y K7-5). Los dos siguen siendo `fits_confirmed: yes`, de acuerdo con D-011.

### Reus · `placsp-1044-20997668`

Datos básicos (XML): expediente CONMIX-0310/2026 · Ajuntament de Reus · «subministrament d'un sistema de digitalització i classificació automàtica de documents de l'arxiu en paper de RRHH i d'un xatbot per l'espai laboral» · https://contractaciopublica.cat/ca/detall-publicacio/d1a0b606-81fb-462d-b1c7-4766eb3b33f6/300948441

| Bloque | Dato | Valor | Fuente |
|---|---|---|---|
| Qué piden | Objeto | Digitalización y clasificación automática con IA del archivo de papel de RRHH (3.500 expedientes, 120.000 folios), con 1 año de soporte en la nube, y asistente virtual (chatbot RAG, IA generativa) en la intranet. En catalán, código abierto, ENS media | PPT p. 4-5, p. 14 («s'haurà d'usar tecnologies exclusivament de codi obert»); PCAP p. 4 |
| Cuánto pagan | Sin IVA | 28.181,76 € | PCAP p. 5 (B2) y Anexo 2 p. 58 |
| | Con IVA | 34.099,93 € (valor estimado 33.818,11 €) | PCAP p. 5 (B3, B2) |
| | IVA | 5.918,17 € / 21 %: calculados, `pending_review`, el pliego no escribe el tipo | deducido |
| | Duración | 1 año y 6 meses (6 meses de suministro + 1 año de soporte) | PCAP p. 9 (D) |
| | Prórroga | `not_specified`: la cláusula 4 dice «es podrà prorrogar» según el apartado D, y el apartado D no prevé ninguna | PCAP p. 9 y cláusula 4 |
| | Forma de pago | Contra factura electrónica, 30 días desde la aprobación (máximo 60 en total). Implantación de cada sistema tras el acta de recepción; soporte en la nube trimestral | PCAP p. 40-41; PPT p. 35 (18) |
| Baremo | Criterios (100 pt, automáticos) | Precio implantación digitalización 67 pt (máx. 18.798,50 €), precio chatbot 13 pt (máx. 3.759,70 €), precio soporte y nube 20 pt (máx. 5.623,56 €) | PCAP p. 13 (H) |
| | Fórmula del precio | `Pi = Pmax * (IMax – Ov ) / (IMax – Om)`; redondeo a 2 decimales; sin baja no hay puntos | PCAP p. 13 |
| | Baja anormal | Literal en `abnormal_low`: 1 licitador > 25 puntos bajo el presupuesto base; 2 licitadores > 20 puntos bajo la otra; 3 licitadores > 10 puntos bajo la media (con exclusión de la más alta); 4 o más: > 10 puntos bajo la media, con nueva media si hay ofertas > 10 puntos por encima. 5 días hábiles de justificación. No cita el art. 149 LCSP | PCAP p. 15 (I, leído también en imagen), p. 31-32 (14.5) |
| Cierre | Fecha y hora | 2026-12-09 23:59 (XML, la pone el pipeline). El PCAP dice «10 dies hàbils des de l'endemà de la publicació»; con publicación el 2026-11-24 y el 8/12 festivo, cuadra | PCAP p. 18 (U) |
| | Dónde | Herramienta de presentación telemática del Perfil del Contratante de Reus (Plataforma de Servicios de Contratación Pública de la Generalitat), URL en el PCAP | PCAP p. 9 (F), p. 26-27 (11.2) |
| | Procedimiento | Abierto simplificado sumario, sobre único electrónico (declaración responsable + guion técnico de 16 apartados + oferta); PDF firmado; fuera de plazo no se admite | PCAP p. 14, 18, 27-28 |

Correcciones: ninguna.

### Clubs de lectura · `placsp-643-21009879`

Datos básicos (XML): expediente 300/2026/00590 · Área de Gobierno de Cultura, Turismo y Deporte (Ayuntamiento de Madrid) · «Contrato de suministro de una plataforma para la gestión de clubs de lectura virtuales y las licencias de ebooks necesarias para su desarrollo» · https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=8B%2BBQLiuBxw3vLk2DU2Ddg%3D%3D

| Bloque | Dato | Valor | Fuente |
|---|---|---|---|
| Qué piden | Objeto | Arrendamiento de una plataforma de clubes de lectura virtuales con salas, licencias de ebooks (3 títulos al mes, octubre a junio) y mantenimiento. 24x7, 3 clubes simultáneos de 500 usuarios, chat y foro, DRM o streaming, RD 1112/2018, ENS media | PPT p. 1-3 |
| Cuánto pagan | Sin IVA | 28.820,96 € | PCAP Anexo I ap. 5, p. 37 |
| | Con IVA | 34.873,36 € (IVA 6.052,40 €, 21 %); valor estimado 57.641,92 € (incluye la prórroga) | PCAP p. 37 |
| | Duración | 24 meses desde la notificación de la adjudicación (inicio «previsto» el 1/12/2026, anterior al cierre, no puede cumplirse) | PCAP p. 39 (ap. 8) |
| | Prórroga | Hasta 24 meses (máximo 4 años), sin consentimiento tácito | PCAP p. 39 y cláusula 10 |
| | Forma de pago | Factura trimestral (adjudicado / 8); pago en 30 días | PCAP p. 38 (ap. 7), cláusula 25 |
| Baremo | Criterios (100 pt deducidos) | Oferta económica 35; plazo de incidencias 20 (12 + 6 + 2); disponibilidad de ebooks 15; contenidos adicionales 30 (4 x 7,5) | PCAP p. 40-43 |
| | Fórmula del precio | `Y = M x X/K` (imagen p. 41; M = 35; X = descuento sobre PBL sin IVA; K = mayor descuento). Sin descuento, 0 puntos | PCAP p. 40-41 (comprobada en el PNG) |
| | Baja anormal | Literal: 1 licitador, baja total > 25 puntos; 2, la que supere en 20 puntos a la otra; 3 o más, 10 puntos sobre la media de bajas. La baja total suma bajas adicionales por cada mejora (máx. 1,43 puntos). Justificación en 5 días hábiles. Art. 149.2 LCSP | PCAP p. 43-44 (ap. 15), cláusulas 17 y 21 |
| Cierre | Fecha y hora | 2026-12-11 23:59 (XML). El PCAP remite al anuncio y no la fija | PCAP p. 11 (cl. 18) |
| | Dónde | PLACSP; URL de presentación `not_specified` (el PCAP da solo la del perfil de contratante) | PCAP p. 11, Anexo I ap. 27 |
| | Procedimiento | Abierto simplificado sumario, sobre único; envío en una o dos fases (hash y oferta en 24 h); si falla, dispositivo en sobre cerrado al Registro del Área de Gobierno | PCAP p. 11, 40 |

Correcciones: ninguna.

### Puntos a decidir (no son errores del análisis)

- Clubs de lectura: la memoria (`general-a827774b21`, p. 2) dice que «el proveedor del suministro de la plataforma es único, y realiza el mantenimiento y explotación de la misma, al ser el propietario el software». Es la justificación para no dividir en lotes, no un requisito de fabricante o partner en el PCAP ni en el PPT (Anexo I: «Habilitación empresarial: Procede: NO»). Por eso D-011 no la excluye. Lo señalo por si el usuario quiere tenerlo presente.
- Reus: el tipo de IVA (21 %) no está escrito en el pliego y queda `pending_review` (es el único dato calculado del bloque «Cuánto pagan»).

## Validaciones (salida literal, sin `--accept-drafts`)

```
analyze 2026-11-24 (solo placsp-1044-20997641)
  texto: 2 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0 · sin documentos 0

analyze 2026-11-24 (solo placsp-643-20867653)
  texto: 7 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0 · sin documentos 0

analyze 2026-11-24 (solo placsp-1044-20997668)
  texto: 2 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0 · sin documentos 0

analyze 2026-11-24 (solo placsp-643-21009879)
  texto: 5 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0 · sin documentos 0
```

Las dos últimas son validaciones de archivos sin modificar.
