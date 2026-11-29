# K7-2 · Verificación del análisis de pliegos · 2026-11-24

Agente: K7-2 (supervisor, Sonnet 5.5). Modelo registrado: `claude-sonnet-5-5`. Revisor: `verified`.
Fecha de revisión (`date -Iseconds`): 2026-11-29T19:45:29+01:00 para `placsp-643-20867653` y 2026-11-29T19:48:56+01:00 para `placsp-643-21009612`.

Archivos escritos (solo los míos):
- `data/processed/2026-11-24/ai/analysis/placsp-643-20867653.json`
- `data/processed/2026-11-24/ai/analysis/placsp-643-21009612.json`
- `docs/agent-reports/K7-2-analysis-verify.md` (este informe)

No he creado PNG nuevos: la fórmula del lote E se leyó en el PNG de K6-A (`render/placsp-643-21009612-legal-834899d593-p123.png`). Los borradores, PROGRESS.md y el código no se han tocado. `analyze --keys=...` regenera `analysis/templates/<key>.json` de cada clave (mismo contenido).

Método: leí enteros el PCAP, el PPT, el CCC y los documentos generales de 20867653, y el PCAP (cuadro y Anexo I general, anexo del lote E, anexos del lote C en lo necesario, Anexo II del lote E), el PPT (cláusulas 1 a 7 y 5.3, 5.5, 5.7), la aprobación y la memoria (página 9) de 21009612. Cada dato se contrastó con el texto de los pliegos, no con el borrador.

## Resumen

| key | fits | Importe sin IVA | Total de puntos | Cambios |
|---|---|---|---|---|
| placsp-643-20867653 | yes | 39.669,42 € | 100 (60 + 40, deducido: `pending_review`) | 34 campos (ver §1.2) |
| placsp-643-21009612 | no (hardware) | 675.000,00 € (lote E: 96.038,57 €; lote C: 68.471,13 €) | 100 en el lote E (20 + 45 + 23 + 12, deducido: `pending_review`) | 44 campos (ver §2.2) |

«Cambios» cuenta los campos del JSON que difieren del borrador (incluidas las notas). Muchos son procedencias afinadas (secciones, citas que no sostenían el valor, fuentes añadidas); los de contenido (valor, estado o decisión) se detallan debajo.

---

## 1. placsp-643-20867653 (mantenimiento de EUROCOP, Policía Local de Eivissa)

### 1.1 Encaje: `yes`

Es mantenimiento correctivo, preventivo, adaptativo y evolutivo, actualización y soporte de software de gestión policial (CPV 72267000, 72261000), con desarrollo e integración mediante servicios web a cargo del adjudicatario (PPT 4.6, p. 7) y una bolsa de horas de evolutivo valorable (CCC B.2.4, p. 23). La configuración de boletines para impresoras portátiles (PPT 2.11) es solo configuración. 39.669,42 € sin IVA (< 70.000 €). Categorías: `software`, `mantenimiento`, `saas_integraciones` (el PPT 4.7 pide el software como servicio y entorno web). Subcategorías: `mantenimiento_evolutivo`, `aplicaciones_moviles` (APP policial, PPT 1 y 2.10) y `api` (integraciones con DGT, 112, AS400, GESTIONA).

Importes contrastados con el XML de la cola: 39.669,42 € sin IVA, 8.330,58 € de IVA (21 %), 48.000,00 € con IVA, valor estimado 39.669,42 € (CCC A.1, p. 4; A.4 y A.5, p. 6; PPT 3.2, p. 5). Coinciden. No se confunden con adjudicación (no hay).

### 1.2 Cambios respecto del borrador

Cambios de contenido (campo: antes → después; documento y página):

| Campo | Antes | Después | Fuente |
|---|---|---|---|
| `categories` / `subcategories` | `software`, `mantenimiento` / ninguna | + `saas_integraciones` / `mantenimiento_evolutivo`, `aplicaciones_moviles`, `api` | PPT p. 1, 4, 7 |
| `what.deliverables` | Incluía «cumplimiento del calendario y trabajos del plan de implantación» | Se quita: el CCC M.7 (p. 11) dice «en su caso» y ningún pliego define ese plan. Se añade la migración de plantillas del programa anterior | PPT p. 1; CCC p. 11 |
| `what.mandatory_technologies` | Contradictorio, 4 ítems | Sigue `contradictory` (4.3 vs 4.7), con 6 ítems y nota: el CCC R (p. 14) y S 1.1.2 (p. 15) apuntan al modelo externo del 4.7 | PPT p. 4, 6, 7, 8; CCC p. 14, 15 |
| `money.extensions` | `verified`, cita solo del encabezado «D. ADMISIÓN DE PRÓRROGA» | `verified` con fuentes que sí sostienen el «NO»: CCC D (p. 6), PCAP cláusula 8 (p. 7) y XML; nota sobre la frase genérica del PPT 9 | CCC p. 6; PCAP p. 7 |
| `money.execution_period` | `contradictory`, 2 fuentes | Sigue `contradictory`, con la prelación del PCAP (cláusulas 3 y 19: no hay formalización aparte; el PCAP prevalece sobre el PPT) que apunta al CCC | PCAP p. 4, 20 |
| `money.payment_method` | Cita solo del plazo del art. 198 | Añade periodicidad semestral y la regla «una vez ejecutada y recibida de conformidad» | CCC p. 13; PCAP p. 23 |
| `money.partial_payments` | `allowed: true`, `pending_review` | Se quita `allowed` (el pliego no habla de pagos parciales); sigue `pending_review` | CCC p. 13 |
| `criteria.declared_total` | `origin: official`, `pending_review` | `origin: computed`, `pending_review`: el pliego da 60 y 40 puntos y ponderaciones 60 % y 40 %, pero no un total | CCC p. 22 |
| `criteria.abnormal_low` | `pliego_text` con una sola frase | `pliego_text` literal con los parámetros de 1, 2 y 3 o más licitadores y el rechazo del art. 149.4; `legal_reference` exacta; audiencia de 5 días (CCC K contra PCAP 15) | CCC p. 9, 10; PCAP p. 15 |
| `deadline.required_documentation` / `submission_procedure` | Sin demostración remota; la ficha de croquización no aparecía | Añade la DEMO remota previa a la valoración (PPT 12, p. 13), la ficha técnica de croquización (CCC p. 24), la memoria de costes de mejoras a coste 0 y los documentos que se piden a la mejor oferta | PPT p. 13; CCC p. 23, 24; PCAP p. 16 |
| `solvency.economic` / `technical` | Cita de un encabezado sin el «NO»; técnica en `pending_review` | `verified`: el PCAP cláusula 5 (p. 5) dice que con F.0 = NO no se exige solvencia económica ni técnica; F.5 solo exige comprometer medios (art. 76.2 LCSP) | PCAP p. 5, 6; CCC p. 7, 8 |
| `solvency.certifications` | `verified` | `pending_review`: el CCC F.5 y el PPT 4.8 y 6 dicen «deberá acreditar» el ENS, pero F.0 = NO y la cláusula 16 del PCAP no lo incluye entre lo que se pide a la mejor oferta | CCC p. 7; PPT p. 8, 10 |
| `solvency.exclusion_risks` | 3 | 5: ENS (con el matiz anterior), habilitación F.6 (fabricante de EuroCop o partner, con la cláusula 16 del PCAP p. 16), responsable con experiencia, póliza de RC de 800.000 € (CCC M.1, p. 11; PCAP anexo IV) y plan de igualdad si > 50 personas (PCAP p. 13) | ver `exclusion_risks` |
| `difficulty.solvency_admin` | 7 | 8: la habilitación F.6 es una barrera de acceso total para quien no sea fabricante o partner | CCC p. 8 |
| `difficulty.technical_complexity` / `bid_preparation` | 7 / 5 | 7 / 5 sin cambio de puntuación; justificaciones corregidas (entorno sin aclarar; DEMO remota) | PPT p. 13 |

Cambios de procedencia sin cambio de valor: `what.summary` (`pending_review` → `verified`, siendo `ai_generated`), `main_tasks`, `integrations`, `maintenance`, `accessibility` (sigue `not_specified`; se añade el PCAP a los documentos revisados), `security`, `money.budget_without_tax` (nota del redondeo), `money.vat_amount`, `money.guarantees`, `deadline.date` (nota) y `solvency.security_ens`.

### 1.3 Dudas de K6-A (§2)

1. Inicio de la ejecución (PPT formalización contra CCC decreto de adjudicación): **abierta**, sigue `contradictory`. El PCAP (cláusula 19, p. 20) dice que no hace falta formalizar en documento aparte y la cláusula 3 (p. 4) da prevalencia al PCAP, con su cuadro, sobre el PPT; apunta al CCC, pero ningún pliego lo declara. Además, el plazo de ejecución total del CCC (C) está en blanco.
2. Entorno tecnológico (4.3 contra 4.7): **abierta**, sigue `contradictory`. El CCC R y S 1.1.2 favorecen el servicio externo del 4.7, pero el 4.3 no se deroga.
3. Prórroga: **resuelta**. CCC D = NO, PCAP cláusula 8 remite a la letra D y el XML dice «No se permite». La frase del PPT 9 sobre «preaviso para prórrogas o no renovación» es genérica (art. 29 LCSP).
4. Solvencia F.0 = NO contra F.5 y F.6: **resuelta en parte**. La cláusula 5 del PCAP aclara que F.0 = NO exime de acreditar solvencia y que F.5 sirve para la adscripción de medios. F.6 (fabricante o partner) sí se acredita ante la mejor oferta (PCAP cláusula 16, p. 16). **Abierta** solo la certificación ENS: los pliegos no dicen cuándo ni con qué efecto se exige (`pending_review`).
5. Desglose de costes (0,01 €): **resuelta**. El CCC A.4 suma 39.669,43 € por redondeo (beneficio industrial «3.966,943 €» en CCC y PPT); el importe oficial es 39.669,42 € y 39.669,42 + 8.330,58 = 48.000,00.
6. Pagos parciales: **abierta** (semántica). El CCC fija facturación semestral; ningún pliego habla de «pagos parciales». Se deja `pending_review` sin `allowed`.

Otras correcciones al borrador: la fecha del XML (26/11/2026 23:59) coincide con dos días hábiles desde el decreto del 24/11, pero no se puede confirmar con los documentos (fecha de publicación del decreto en la PLACE desconocida); se mantiene `not_specified` en `date` con nota.

### 1.4 Salida literal de la validación

`npm run analyze -- --date=2026-11-24 --keys=placsp-643-20867653` (sin `--accept-drafts`), código de salida 0:

```
analyze 2026-11-24 (solo placsp-643-20867653)
  texto: 7 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:45:29 INFO  [analyze] analyze: fin  run_id=84 counts={"valid":1,"invalid":0,"pending":0} text={"documents_with_text":7,"needs_ocr":0,"without_extraction":0}
19:45:29 INFO  [analyze] Fin de analyze  run_id=84 exit_code=0 log_file=c:\Users\lPent\Desktop\Impulsax\logs\analyze-20261129-194528-6904.jsonl
```

(Un intento anterior falló por una sola cita, «F.0 … LCSP). NO», que no casa con el texto extraído; se sustituyó por el encabezado y la casilla se indica en `section`.)

---

## 2. placsp-643-21009612 (suministro TIPS de Coria del Río, cinco lotes)

### 2.1 Encaje: `no`, motivo `hardware`

Qué lote es software, cuál queda bajo el límite y qué implica:

- **Lote de software: el E**, «Plataforma Municipal de Gestión Urbana» (CPV 48000000-8 y 72263000-6, sistema S11): **96.038,57 €** sin IVA (116.206,67 € con IVA). Es desarrollo e implantación de software de plataforma (gestor de contexto NGSI, ETL, cuadros de mando, app móvil ciudadana), con licencia de uso indefinido (PPT 5.5.4, p. 38: no se admite suscripción) y migración de la plataforma actual (PPT 5.5.6, p. 39). Se licita y se recibe por separado y no hay límite de lotes por licitador (PCAP Anexo I 1.4, p. 50-51; PPT 5.5, p. 36).
- **Lote bajo el límite: solo el C**, «Redes, comunicaciones e información ciudadana»: **68.471,13 €** sin IVA (82.850,07 € con IVA; < 70.000 € sin IVA). Es hardware y telecomunicaciones: 4 tótems interactivos con pantalla, 12 puntos de acceso inalámbrico y 9 altavoces IP, con cableado y obra civil (PPT 5.3, p. 27-29); habilita el apartado 13 del lote C: instalador de baja tensión y, en su caso, registro de operadores de la CNMC (PCAP, Anexo I lote C).
- **Implicación:** ningún lote es a la vez de software y menor de 70.000 €. El E (96.038,57 €) supera el límite en 26.038,57 € y el expediente completo (675.000 €) lo supera con creces; el C está bajo el límite pero es hardware y telecomunicaciones. Además, el contrato es de suministro (art. 16 LCSP; la instalación y la obra civil son accesorias, PPT 1.1, p. 3) y los lotes A a D suman 578.961,43 €, el 85,8 % del importe. Por eso `fits_confirmed = no`, `exclusion_reason = hardware`, sin categorías (como en K5 para los `no`). Si el supervisor general prefiere `uncertain` para conservar el lote E en revisión, el análisis detallado del lote E queda completo y verificado en el archivo y en las notas.

Importes del expediente contrastados con el XML: 675.000,00 € sin IVA, 141.750,00 € de IVA (21 %), 816.750,00 € con IVA, valor estimado 675.000,00 € (PCAP Anexo I 4 y 5, p. 52; PPT 6.1 y 6.3, p. 43). Los cinco importes de lote del XML coinciden con la tabla del PCAP (p. 50) y suman 675.000,00 €.

**Discrepancia del lote E (96.068,57 € contra 96.038,57 €): resuelta, el importe correcto es 96.038,57 €.** El anexo del lote E (PCAP p. 117) escribe «Valor estimado: 96.068,57€» y «Presupuesto (IVA excluido): 96.068,57 €», pero su IVA (20.168,10 €) y su total (116.206,67 €) corresponden a 96.038,57 € (96.068,57 + 20.168,10 = 116.236,67). Dan 96.038,57 €: la tabla de lotes del PCAP (p. 50), el Anexo II del lote E (p. 140: se elimina automáticamente la oferta con precio superior a 96.038,57 €), el PPT (p. 4, 36 y 43), la memoria justificativa (p. 9) y el XML. Los umbrales de solvencia del lote E (144.057,86 € y 67.226,99 €) son 1,5 y 0,7 veces 96.038,57 €. Es un error material del PCAP; el resto de anexos de lote coincide con la tabla.

### 2.2 Cambios respecto del borrador

Cambios de contenido (campo: antes → después; documento y página):

| Campo | Antes | Después | Fuente |
|---|---|---|---|
| `fits_confirmed` / `exclusion_reason` / `categories` | `uncertain` / null / `software` | `no` / `hardware` / vacío | ver §2.1 |
| `what.accessibility` | `not_specified` (**error**) | `verified`: accesibilidad como requisito mínimo, WCAG 2.2 AA y RD 1112/2018 en aplicaciones web y móviles, castellano e inglés (los tótems del lote C, con Ley 11/2023 y EN 301 549, no afectan al E) | PPT 4.5, p. 14 |
| `what.maintenance` | `contradictory` | `verified`: no hay contradicción. El cuadro y el PPT 4.9 (p. 16) excluyen el mantenimiento y los servicios recurrentes y ese apartado fija las obligaciones de la garantía de 3 años (actualizaciones, tiempos de atención, 97 %, informes semestrales, formación) | PCAP p. 1; PPT p. 15, 16 |
| `what.mandatory_technologies` | 3 ítems; ENS citado en la página 26 (lote B) | 6 ítems: añade la ontología SEGITTUR (obligatoria y acumulativa), licenciamiento indefinido sin suscripción, alojamiento en el EEE y acceso web; el ENS pasa a la página 12-13 (4.3) | PPT p. 12, 13, 37, 38 |
| `what.security` / `staffing` | Secciones mal rotuladas (p. ej. «Requisitos de instalación»); cita de 12.b que no mostraba el «NO» | Citas y secciones corregidas; cita del 12.b con «contrato: NO.» | PPT p. 12, 13, 38; PCAP p. 121 |
| `money.duration` | Tres meses | Igual, más reducción posible hasta 2,5 meses (B.3) y la cláusula 7.ª del PPT | PPT p. 45 |
| `money.execution_period` | `verified` | `contradictory`: PCAP lote E, apartado 8 (p. 118): desde el día siguiente a la formalización; PPT 7.ª (p. 45): fecha cierta fijada por el PCAP, nunca anterior al 1 de enero de 2027 y con independencia de la formalización. En la práctica convergen (adjudicación condicionada a crédito 2027) pero los textos no coinciden | PCAP p. 118; PPT p. 45 |
| `money.payment_method` | Una sola cita | Añade el pago a 30 días desde la conformidad | PCAP p. 118, 34 |
| `criteria.price_formula` | `formula_original` con paréntesis «corregidos» | `formula_original` literal linealizada desde la imagen («Puntuación = 45 x ( 1- Pof −Pb) / Pb )», con el paréntesis de cierre sin apertura que tiene el pliego) y `formula_normalized` equilibrada; variables y nota. Sin mínimo de 0 ni redondeo declarados | PCAP p. 123 (imagen) |
| `criteria.abnormal_low` | Solo la frase de la media | `pliego_text` literal con el único licitador (< 75 %), 7 días hábiles y la regla de grupo (art. 149.3); `legal_reference`: art. 149 LCSP (cláusula 20: 149.2; cláusula 26) | PCAP p. 12, 24, 125, 126 |
| `criteria.items` (B.4, B.5, C) | B.4 «1 % adicional = 1 punto»; C como `other` sin subcriterios | B.4 aclarado: son **medios puntos porcentuales** (máximo 3 = 98,5 %); C pasa a `automatic` (el pliego dice que no es mejora del art. 145.7 y que la asignación es automática) con subcriterios C.1, C.2 y C.3 (4 + 4 + 4) | PCAP p. 124, 125, 140 |
| `criteria.declared_total` | `origin: official` | `origin: computed`, `pending_review`: el pliego da «hasta 20» y «hasta 80» pero no un total | PCAP p. 122, 123 |
| `deadline.submission_url` | `verified`, perfil del contratante | `not_specified`: la URL de la p. 55 es el perfil de contratante, no una URL de presentación | PCAP p. 55 |
| `deadline.required_documentation` | El sobre 1 incluía «solvencia y póliza» | Corregido: el sobre 1 lleva DEUC, compromiso de adscripción, Anexo V y correo; la solvencia, la garantía y la póliza se piden a la mejor oferta en 10 días hábiles (cláusula 28), con penalidad del 3 % si no se presentan. Añade el precio máximo del lote E, las declaraciones de licenciamiento y ENS, y los documentos de B.3 y C.1 | PCAP p. 18, 25, 31, 122, 140; PPT p. 12, 38, 42, 45 |
| `solvency.guarantees` | `verified`, póliza de 150.000 € | `contradictory`: PCAP (apartado 17) 150.000 €; PPT 4.7 (p. 15): 300.000 € por siniestro para los lotes distintos de A, B, C y D, es decir, el E. **Hallazgo nuevo** que el borrador no vio | PCAP p. 122; PPT p. 15 |
| `solvency.exclusion_risks` | 5 | 5 reformulados: ENS (admite compromiso de adecuación, no exige la certificación al ofertar), póliza con la discrepancia, volumen de negocios (sin exención), experiencia (ISO solo si no hay referencias) y técnico ENS | PCAP p. 119-122; PPT p. 15 |
| `solvency.certifications` / `registries` | ISO y ENS; ROLECE `pending_review` | Precisado que ISO 9001 es alternativo; ROLECE sigue `pending_review` con nota (la cláusula 17 habla de «procedimiento simplificado», la 28 lo trata como medio que exime de documentos) | PCAP p. 11, 25, 120 |
| `difficulty.solvency_admin` | 7 | 6: importes moderados, el ENS admite compromiso y no hay certificación obligatoria al ofertar | PCAP p. 119-121 |
| `difficulty.technical_complexity` / `integrations` / `workload` / `timeline` | 8 / 8 / 7 / 8 | Sin cambio de puntuación; justificaciones precisadas (SEGITTUR, equivalencia funcional, funcionamiento en paralelo, coordinación con otros adjudicatarios) | PPT p. 37, 39, 45 |

Cambios de procedencia sin cambio de valor: `what.summary` (reescrito para que refleje que el objeto es mayoritariamente hardware; `verified`, `ai_generated`), `main_tasks`, `functionalities`, `deliverables`, `integrations`, `training`, `money.budget_without_tax` (nota), `extensions`, `partial_payments`, `billing_milestones`, `money.guarantees`, `solvency.economic`, `qualifications`, `security_ens`.

### 2.3 Dudas de K6-A (§3)

1. Valor del lote E (96.068,57 € contra 96.038,57 €): **resuelta**, 96.038,57 € (ver §2.1).
2. Mantenimiento (cuadro contra PPT): **resuelta**, no hay contradicción (PPT 4.9, p. 16).
3. Cláusula 17 del PCAP (Registro Oficial de Licitadores): **abierta**, `pending_review`. Por su literalidad se refiere al procedimiento simplificado y este es abierto sujeto a regulación armonizada; los apartados 11 a 13 del lote E no mencionan la inscripción, pero el pliego no lo aclara.
4. Encaje: **decidido**, `no` por `hardware` (ver §2.1).

### 2.4 Salida literal de la validación

`npm run analyze -- --date=2026-11-24 --keys=placsp-643-21009612` (sin `--accept-drafts`), código de salida 0:

```
analyze 2026-11-24 (solo placsp-643-21009612)
  texto: 4 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:48:59 INFO  [analyze] analyze: fin  run_id=93 counts={"valid":1,"invalid":0,"pending":0} text={"documents_with_text":4,"needs_ocr":0,"without_extraction":0}
19:48:59 INFO  [analyze] Fin de analyze  run_id=93 exit_code=0 log_file=c:\Users\lPent\Desktop\Impulsax\logs\analyze-20261129-194857-33552.jsonl
```

(Intentos anteriores: la cita «E (5) S11 96.038,57 €» no aparecía en el texto extraído de la tabla de lotes; se sustituyó por «Plataforma Municipal de Gestión Urbana S11 96.038,57 €».)

---

## 3. Notas para el supervisor general

- Ningún dato de este informe afirma si Impulsax cumple requisitos. Los `exclusion_risks` solo describen lo que exigen los pliegos.
- Lo que queda abierto para decisión humana: `placsp-643-20867653`: inicio de la ejecución, entorno tecnológico (servidores municipales o servicio externo), exigencia real de la certificación ENS y semántica de los pagos parciales; `placsp-643-21009612`: aplicabilidad de la cláusula 17 (ROLECE), póliza de 150.000 € o 300.000 € y el encaje `no` (alternativa `uncertain`).
- Plazo de presentación: en ambos expedientes la fecha oficial es la del XML (26/11/2026 23:59 y 28/12/2026 23:59, hora de España sin zona); los documentos no la fijan en términos absolutos. En 21009612 el anuncio de licitación y el DOUE no están en el expediente (`not_available`).
- El borrador de 21009612 reflejaba bien las cifras de los lotes pero tenía tres errores de fondo: accesibilidad `not_specified`, contradicción de mantenimiento inexistente y composición del sobre 1. Conviene aplicar el mismo contraste a los demás borradores de K6-A.
