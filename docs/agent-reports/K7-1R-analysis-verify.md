# K7-1R · Reauditoría de 5 análisis verificados · 2026-11-24

Supervisor: K7-1R (Sonnet 5.5, `claude-sonnet-5-5`). Cada expediente se contrastó con el texto de los pliegos (no con el borrador). Trabajo sin conexión.

Archivos escritos: los 5 `data/processed/2026-11-24/ai/analysis/<key>.json`, los PNG `render/placsp-1143-21021735-legal-fe81708154-p3.png`, `-p4.png` y `render/placsp-1044-20997668-K7-legal-ef2a5c08e2-p10.png`, `-p15.png`, y este informe. No se han tocado borradores, otras versiones verificadas, PROGRESS.md ni código.

Todos quedan con `reviewer: "verified"`, `model: "claude-sonnet-5-5"` y `reviewed_at` sacado de `date -Iseconds` (19:35 a 19:41, +01:00). El de 21021735 ya no es el 19:00 no fiable.

## Resumen

| key | fits | Importe sin IVA | Total de puntos | Nº de cambios |
|---|---|---|---|---|
| placsp-1044-20825532 | yes | no consta en los documentos (XML 25.200 €) | no consta (Carátula ausente) | 3 grupos (5 elementos) |
| placsp-1044-20972005 | no (servicio_tic_fuera_de_objeto) | 66.115,70 € (2 años; XML 33.057,85 €) | 100 (25 + 75), solo en notas | 1 |
| placsp-1044-20997611 | no (servicio_tic_fuera_de_objeto) | 45.700 € (4 lotes) | 100 (25 + 75) | 3 grupos (+ 3 notas) |
| placsp-1044-20997668 | yes | 28.181,76 € | 100 (67 + 13 + 20) | 12 |
| placsp-1143-21021735 | yes (límite) | 225,00 € | 100 deducido (30 + 70); no declarado | 3 |

Validación final (sin `--accept-drafts`), las cinco con `análisis: válidos 1 · no válidos 0 · pendientes 0` y `exit_code=0`. Salida literal de cada una:

```
analyze 2026-11-24 (solo placsp-1044-20825532)
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:41:42 INFO  [analyze] Fin de analyze  run_id=70 exit_code=0
analyze 2026-11-24 (solo placsp-1044-20972005)
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:41:44 INFO  [analyze] Fin de analyze  run_id=71 exit_code=0
analyze 2026-11-24 (solo placsp-1044-20997611)
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:41:45 INFO  [analyze] Fin de analyze  run_id=72 exit_code=0
analyze 2026-11-24 (solo placsp-1044-20997668)
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:41:47 INFO  [analyze] Fin de analyze  run_id=73 exit_code=0
analyze 2026-11-24 (solo placsp-1143-21021735)
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:41:47 INFO  [analyze] Fin de analyze  run_id=74 exit_code=0
```

Nota sobre el validador: la comprobación de citas es tolerante (compara sin espacios y admite la página anterior). Que pase no prueba que la cita sostenga el valor; esa parte se revisó a mano.

---

## 1. placsp-1044-20825532 · IHOBE · Business Central

**Encaje: yes** (software, mantenimiento; subcategorías erp, api, mantenimiento_evolutivo). El PPT (págs. 1-2 y 5) pide mantenimiento correctivo, adaptativo y evolutivo de desarrollos y personalizaciones, diseño y desarrollo de integraciones, cuadros de mando y APIs en Power BI, e incluye la entrega de código fuente. No es solo soporte funcional.

**Carátula ausente.** El PCAP (19 págs.) remite todo a la Carátula (apartados A a P) y esa Carátula no está en ningún documento (cola: `documents_unavailable` vacío). Por eso importes, plazo, prórroga, pago concreto, garantías, baremo, fórmula, baja anormal y solvencia siguen en `not_available`. Es correcto: no se inventan. El XML da 25.200 € sin IVA y 75.600 € de valor estimado, que el pipeline tomará en la exportación.

Cambios:
1. `subcategories`: `[erp, mantenimiento_evolutivo]` → `[erp, api, mantenimiento_evolutivo]`. Motivo: PPT págs. 1-2 («mantenimiento de las APIs», «integraciones»).
2. `solvency.exclusion_risks`: faltaban tres requisitos reales, ahora añadidos con cita: rechazo automático de ofertas por encima del presupuesto base (PCAP cl. 9, pág. 8), inadmisión por incluir datos de la oferta económica en los sobres A o B (cl. 8, pág. 7) y certificación de seguros del apartado P antes de formalizar (cl. 10, pág. 10).
3. `difficulty.bid_preparation`: la justificación decía «cuatro anexos». El sobre A pide DEUC y tres anexos (IV, V y VI); los I a III son condicionales (PCAP pág. 7). Corregido.

Sin errores en: citas de `what` y `solvency`, estados `not_available`, tiempos de respuesta y penalidades del PPT (pág. 4), plataforma y sobres (págs. 5-7), dificultad con `null` en solvencia y carga.

Dudas del ejecutor:
- Importes y plazo: siguen abiertas; solo las resuelve la Carátula (habría que bajarla del portal de contratación de Euskadi). El XML se anota en `notes`.
- Plan Anual de Innovación y plan de trabajo como criterios: abierta, no consta cómo se puntúan.
- Penalidades PCAP (10 % por demora o defecto, cl. 15) frente a PPT (1 % por hora, topes 10 % y 50 %): sin resolver, el PCAP remite además al apartado M. Se mantiene la nota con ambas.
- Lenguaje y versión de Business Central: el PPT no los dice; correcto en `not_specified`/nota.

## 2. placsp-1044-20972005 · Galdakao · Asistencia técnica al Departamento de Informática

**Encaje: no, `servicio_tic_fuera_de_objeto`** (confirmado, coincide con la expectativa de K5). PPT págs. 2-13: administración y soporte de virtualización VMware, almacenamiento, copias de seguridad, Directorio Activo, servidores Windows y Linux, microinformática y monitorización. CPV 72590000 y 72500000. «Despliegue masivo de aplicaciones» (PPT pág. 10) es instalación en puestos, no desarrollo ni mantenimiento de software.

Cambio:
1. `money.vat_amount`: `origin: computed`, cita de las cláusulas 3.1 → `origin: official` con cita literal del Anexo I.1 (PCAP pág. 68): «IVA (21%) 13.884,30 €». El importe sí está escrito: 53.553,72 + 8.595,04 + 3.966,94 = 66.115,70 sin IVA. La nota decía que era calculado.

Contrastado sin error: 66.115,70 € sin IVA, 80.000 € con IVA, valor estimado 132.231,40 € (66.115,70 de base + 66.115,70 de las dos prórrogas de 12 meses, cl. 4.2), duración de 2 años (cl. 6.1), pago mensual, garantía definitiva del 5 %, y las notas sobre solvencia (ENS medio, 198.347,10 € de negocio, 34.710,74 € de servicios similares, jefe de proyecto con ITIL v4, certificaciones, cl. 21) y baremo (25 + 75 = 100, no declarado).

Dudas del ejecutor resueltas:
- XML 33.057,85 € frente a PCAP 66.115,70 €: el XML coincide con el precio máximo anual del Anexo III.1 (págs. 83: «El precio no podrá superar los 33.057,85 euros (IVA excluido)», «euros/anual»). 66.115,70 € es el presupuesto de los 2 años y es lo que fija la cl. 3.1. El pipeline marcará la diferencia como contradictoria; es correcto que así sea.
- Duración (2 años) frente a anualidades 2026-2028: compatibles (3.400 + 40.000 + 36.600 = 80.000 con IVA, para 24 meses desde finales de 2026).
- Rectificación del 24/11: sigue abierta, solo consta en el XML.
Como `fits = no`, el baremo, la solvencia y la dificultad quedan sin volcar (`not_available`), con la nota que remite a `notes`. Todos esos datos sí están en el PCAP.

## 3. placsp-1044-20997611 · Parlamento Vasco · Mantenimiento de equipos y aplicaciones informáticas

**Encaje: no, `servicio_tic_fuera_de_objeto`** (confirmado, coincide con la expectativa de K5). PPT completo (5 págs.): lote 1 servidores Huawei RH2288H, lote 2 librerías IBM TS3200 y TS4300, lote 3 centralita Shoretel/Mitel, lote 4 nodos HPE SimpliVity 380 Gen10. Alcance de «asistencia completa de hardware» (piezas, ingenieros) y, en el lote 3, gestión de incidencias y administración de la centralita. El título del PPT dice «mantenimiento hardware y servicios software» y la cl. 2.1 «hardware/softwares», pero ningún apartado nombra una aplicación de software. El PCAP cl. 18.3 (pág. 9) lo describe como «mantenimiento y soporte técnico de la infraestructura crítica de red». Los CPV 50323000 y 50324000 y la partida 21700 «Mantenimiento hardware» apuntan a equipos. El CPV 72267100-0 y la partida 21701 no corresponden a ningún lote descrito. Se elige `servicio_tic_fuera_de_objeto` (etiqueta: «soporte de puesto, infraestructura, etc.») y no `hardware` (suministro de equipos) ni `telecom` (conectividad).

Cambios:
1. `criteria.abnormal_low`: no tenía referencia legal. Añadida: art. 149.4 LCSP, remitido por la cl. 18.3 de las condiciones generales (PCAP pág. 27), con procedimiento (audiencia de máximo 5 días hábiles) y dos citas literales de esa página. El pliego_text se mantiene (solo el parámetro de condiciones salariales, cl. 22.3.2; precio: «no procede»).
2. `solvency.exclusion_risks`: añadidos el rechazo de ofertas por encima del presupuesto base por lote (cl. 5.1, pág. 6) y la prohibición de subcontratar (cl. 18.3, pág. 9).
3. `notes`: la nota de clasificación seguía diciendo «propuesta» y dejaba la elección de motivo al supervisor; reescrita como decisión. Nota de ENS matizada: el Anexo VII.2 (pág. 87) es plantilla con «elegir opción; por defecto, medio» y casillas Medio/Alto sin marcar, mientras la cl. 18.2 dice que no hay tratamiento de datos; sigue `pending_review`. Nota del lote 3 aclarada. Añadida una nota de reauditoría.

Contrastado sin error: importes por lote 3.700 + 12.000 + 17.000 + 13.000 = 45.700 sin IVA; IVA 9.597; 55.297 con IVA; valor estimado 45.700; 1 año desde 1/1/2027; sin prórroga; pagos semestrales; garantía definitiva del 5 %; baremo 25 (cinco apartados de 5) + 75; fórmula `((POE / POV)×75)` literal; `declared_total` 100 verificado (PPT pág. 5, y suma de la cl. 22.2); solvencia por lote (negocio 4.255, 13.800, 19.550 y 14.950 €; servicios 2.500, 8.000, 11.500 y 8.500 €); ROLECE o clasificación V-3-1.

Dudas del ejecutor resueltas:
- Lote 3 (voz): infraestructura de voz; «con sus aplicaciones» (PPT pág. 3) son las de la propia centralita. Sin cambio de encaje.
- CPV 72267100-0 y partida 21701: incoherencia del pliego, se deja anotada; no altera la decisión.
- «año 2025» (PPT pág. 2) frente a «año 2027» (pág. 4): error del pliego; el PCAP fija 1/1/2027. Queda en notas.
- ENS: resuelto como plantilla no vinculante (arriba), sin afirmar que sea requisito.
Abierta: fórmula por lote frente a global; el Anexo I.3 viene vacío.

## 4. placsp-1044-20997668 · Reus · Digitalización con IA y chatbot RAG

**Encaje: yes** (inteligencia_artificial, software, datos; chatbots, llm, rag, digitalizacion). PPT págs. 4-12: clasificación y separación de expedientes con OCR y LLM, validación asistida, firma PAdES-LTV, asistente RAG con citación de fuentes, backoffice con system prompt, integraciones con SSO, AD y API de firma. CPV de desarrollo de software e Internet/intranet.

Importes contrastados: 28.181,76 € sin IVA (= 18.798,50 + 3.759,70 + 5.623,56, PCAP págs. 5 y 13; el modelo de oferta pág. 58 dice «preu màxim 28.181,76€»), 34.099,93 € con IVA, valor estimado 33.818,11 € (28.181,76 + 5.636,35 de modificaciones del 20 %). El tipo del 21 % y la cuota 5.918,17 no están escritos: se mantienen `pending_review` / computed. Baremo 67 + 13 + 20 = 100 (todo precio). Relectura de las págs. 10 y 15 en imagen (PNG con prefijo K7): coincide con lo anotado por el supervisor anterior.

Cambios (12):
1. `deadline.submission_url`: `not_specified` → `verified`. La cl. 11.2 (págs. 26-27) da la dirección de la herramienta de presentación: `https://contractaciopublica.gencat.cat/ecofin_pscp/AppJava/cap.pscp?reqCode=viewDetail&keyword=reus&idCap=1502462&ambit=&` (URL partida en dos líneas, reconstruida y anotada). El borrador y la versión previa la daban por inexistente.
2. `deadline.submission_procedure` y `required_documentation`: añadidos PDF firmado electrónicamente (cl. 11.4), rechazo de ofertas fuera de plazo (cl. 11.2) y la declaración responsable del Anexo 1 (cl. 11.9, pág. 28).
3. `solvency.exclusion_risks`: faltaban requisitos reales. Añadidos: seguro de responsabilidad profesional (≥ valor estimado, con compromiso de renovación), volumen de negocio de 1,5 veces el valor anual medio (leído en imagen, cita solo con `section`), oferta por encima del precio base (pág. 8), tecnologías exclusivamente de código abierto (PPT pág. 14), datos y servicios en la UE (PCAP pág. 17, PPT pág. 16) y sistemas en catalán (PPT pág. 29). Corregido «tres suministros» por «al menos 3 entidades» (el pliego dice entidades, no suministros) con la salvedad de que no aclara si el importe es por entidad o total. Reescrito el motivo del ENS: afirmaba «la oferta no puede ser aceptada», consecuencia que el pliego no dice para ese requisito.
4. `criteria.abnormal_low`: añadidas la referencia legal exacta (el PCAP no cita el art. 149 LCSP; la cl. 14.5 cita solo el art. 201 LCSP; el apartado I remite a «el tràmit previst legalment») y la consecuencia de no justificar en 5 días hábiles (exclusión, pág. 32), con citas.
5. `criteria.price_formula`: nota sobre la aplicación por cada criterio de precio y sobre la ambigüedad de Om, Ov e IMax.
6. `what.mandatory_technologies`: añadidos contenedores, CI/CD con el código en el GIT municipal, microservicios y Zabbix (PPT pág. 15). El servidor Linux se reescribe como infraestructura municipal de destino.
7. `what.deliverables`: propiedad intelectual exclusiva municipal y catalán (PPT págs. 28-29).
8. `what.maintenance`: aclarado que «es valorarà millorar l’horari» no es un criterio puntuable.
9. `money.guarantees`: añadido el plazo de garantía de 1 año (apartado R, pág. 18).
10. `subcategories`: añadido `rag` (PPT pág. 11).
11. `difficulty.solvency_admin`: justificación corregida (entidades, seguro y volumen de negocio).
12. `notes`: reescritas la de la fórmula y la del servidor; añadidas la de «es valorarà» frente al criterio único de precio, la de código abierto frente a «LLMs avançats» (PPT pág. 7) y la de reauditoría.

Dudas del ejecutor resueltas:
- IVA: sigue `pending_review`, no escrito en el pliego.
- Servidor Linux (PPT pág. 12): es el entorno de destino ya existente (también PPT pág. 5, instalación «exclusivament» on premise); no es un equipo a aportar. Resuelta.
- Sellos de firma (págs. 10, 12, 15): págs. 10 y 15 leídas en imagen y confirmadas. Pág. 12 (responsable de seguridad ENS) no se cita.
Abierta: prórroga. La cl. 4 (pág. 21) dice «es podrà prorrogar d’acord amb l’apartat D» y el apartado D no la prevé; se mantiene `not_specified` con nota. Abierta también: el encaje de «código abierto exclusivo» con «LLMs avançats».

## 5. placsp-1143-21021735 · FIIBAP · Canal de denuncias (contrato menor CM 100/2026)

**Encaje: yes (caso límite).** La memoria (págs. 1-3) define el objeto como «servicio de implantación del sistema interno de información (canal de denuncias)», incluida «la puesta a disposición de una plataforma tecnológica» accesible desde la web, su mantenimiento, soporte técnico y adaptación normativa, con un servicio anual de asesoramiento jurídico y un RSII externo como prestaciones añadidas. No es solo licencia (hay implantación, soporte y mantenimiento) ni hardware. No se llega a `uncertain` porque los documentos describen el objeto con suficiente detalle; lo dudoso es su relevancia (SaaS con asesoría jurídica y 225 €), que es un juicio y no una laguna del pliego. Se deja constancia del riesgo en `notes`.

Los dos documentos (PCAP y PPT) son la misma memoria de 5 páginas, sin pliego administrativo ni técnico. Renderizadas las págs. 3 y 4 (PNG).

Cambios:
1. `what.main_tasks`: «Poner a disposición una plataforma tecnológica…» no estaba sostenida por ninguna de sus dos citas. Añadida la cita literal «la puesta a disposición de una plataforma tecnológica» (pág. 2).
2. `notes`: la nota de encaje del ejecutor seguía diciendo «se deja fits_confirmed en uncertain» y contradecía a la nota siguiente (yes). Corregida y añadida nota de reauditoría (incluye `status_code` RES del XML, sin contrastar con ningún documento).
3. `money.duration.note`: decía que «implantación» no se podía citar. En la pág. 3 renderizada la celda dice «máximo hasta 3 meses desde fecha de implantación». Nota actualizada. El valor (3 meses) no cambia.

Contrastado sin error: 225,00 € sin IVA, 272,25 € con IVA y 225,00 € de valor estimado (pág. 4; IVA 47,25 € y 21 % deducidos, `pending_review`), baremo 30 (20 experiencia + 10 equipo, `automatic`) + 70 (precio), `declared_total` `not_specified` (la suma 100 no está escrita), fórmula `P = pm * [1 + log (mo / O ) ]` literal con log en base 10, pago a la entrega, sin solvencia ni garantías, sin baja anormal, cierre y documentación remitidos a la invitación (no está en el expediente). Dificultad: 3, 2, 2, 2, 8 y `null`, razonada.

Dudas del ejecutor:
- Encaje: resuelta (yes, límite, ver arriba).
- Importe de 225 €: anómalo pero es el que escribe la memoria y coincide con el XML; no se corrige.
- Ambigüedad de «mo» («mejor descuento (el precio más económico ofertado)»): abierta; se transcribe tal cual y la nota la señala.

---

## Errores relevantes encontrados (resumen)

- 20997668: la URL de presentación sí consta en el PCAP (cl. 11.2) y estaba como `not_specified`; faltaban seis requisitos excluyentes reales (seguro, volumen de negocio, precio base, código abierto, UE, catalán); «tres suministros» era «3 entidades»; la baja anormal no recogía la referencia legal ni la exclusión por no justificar.
- 20972005: el importe del IVA figuraba como calculado cuando el Anexo I.1 lo escribe literalmente.
- 20997611: baja anormal sin referencia legal; faltaban dos requisitos excluyentes (precio por lote, no subcontratar); notas de clasificación sin cerrar.
- 20825532: faltaban tres requisitos excluyentes; error de «cuatro anexos».
- 21021735: una tarea sin cita que la sostuviera y una nota contradictoria sobre el encaje.
