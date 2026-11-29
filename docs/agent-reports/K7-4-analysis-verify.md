# K7-4 · Verificación de borradores de análisis · 2026-11-24

Agente: K7-4 (supervisor, Sonnet 5.5). Modelo registrado: `claude-sonnet-5-5`. Revisor: `verified`. `reviewed_at` sacado de `date -Iseconds` en cada ejecución.

Archivos escritos (solo los míos):
- `data/processed/2026-11-24/ai/analysis/placsp-1044-20997673.json`
- `data/processed/2026-11-24/ai/analysis/placsp-643-20787996.json`
- `data/processed/2026-11-24/render/placsp-1044-20997673-legal-e4117e30d9-p4.png` (fórmula de precio en imagen)
- `data/processed/2026-11-24/render/placsp-643-20787996-technical-8ba2668df5-p6.png` y `-p7.png` (PPT con texto extraído desordenado)
- este informe

Los borradores no se tocaron. Se contrastó cada dato con el texto de los pliegos y con el XML de la cola. Los scripts auxiliares (partían del borrador) están en el scratchpad, fuera del proyecto.

---

## 1. placsp-1044-20997673 · Anonimización documental (Departament de la Presidència, Generalitat de Catalunya)

### Decisión de encaje: `no`, motivo `no_tic`
- Objeto real (PCAP A1, p. 1; PPT p. 2): «servei de prestació de treballs tècnics de gestió documental especialitzat per anonimitzar dades personals» de resoluciones y comunicaciones substitutivas de SAIP, con entrega en PDF accesible (PPT p. 3, 3.4), unos 6.715 documentos estimados para 2027 (PPT p. 2, 3.1) y precio unitario máximo de 2,12 € sin IVA (PPT p. 5).
- El PPT dice que el anonimizador corporativo no basta y que hace falta «una tasca manual de supervisió o revisió» (p. 1). No hay desarrollo, implantación ni mantenimiento de software.
- Confirmo la decisión de K6-D, con una frontera discutible: el CPV es 72512000-7 (servicios de gestión de documentos, PCAP A3, p. 1) y el cuadro J (p. 6) pide eficiencia energética en «recursos informàtics per a l’anonimització de documents». Son herramientas de oficina para tratar documentos, no trabajo de software. Si se prefiriera `servicio_tic_fuera_de_objeto`, el expediente seguiría sin encajar.
- K5 esperaba `no`: confirmado.

### Cambios respecto al borrador
El borrador solo tenía `what.summary` y notas. Se rellenaron los datos comprobados, porque estaban a la vista y estaban en los pliegos.

| Campo | Antes → después | Documento y página |
|---|---|---|
| `what.summary` | Afirmaba «realizada por personas» sin cita que lo sostuviera → resumen reescrito con 6 citas (objeto, CPV, tarea manual p. 1, volumen 6.715, PDF, precio unitario) | PCAP p. 1; PPT pp. 1, 2, 3, 5 |
| `money.budget_without_tax` | not_available → 14.235,80 | PPT p. 4 (5.- Pressupost) |
| `money.vat_amount` / `vat_rate` | not_available → 2.989,52 / 21 | PPT p. 4 |
| `money.budget_with_tax` | not_available → 17.225,32 | PPT p. 4 |
| `money.estimated_value` | not_available → 51.248,88 (incluye dos prórrogas y modificación del 20 % por año; no es adjudicación) | PPT p. 5; PCAP p. 1 (B1) |
| `money.duration`, `execution_period`, `extensions` | not_available → 12 meses (1-ene-2027 a 31-dic-2027, o desde la aceptación si es posterior); prórrogas anuales hasta el 31-dic-2029 (24 meses, preaviso 2 meses) | PCAP p. 2 (D, D1); PPT p. 3 |
| `money.payment_method`, `partial_payments` | not_available → tras conformidad, factura mensual | PPT p. 5 |
| `money.guarantees` | not_available → garantía definitiva exenta por el procedimiento abreviado | PCAP p. 3 (E) |
| `criteria.items` | vacío → 2 criterios: oferta económica 50 (price) y otros criterios automáticos 50 (subcriterios: plazo de entrega 30 con escala 5/6/7/8/9/10 días = 30/20/15/10/5/0; respuesta ante incidencias 20 con escala 24/48/72/96 h = 20/15/10/5/0) | PCAP pp. 4-5 (H1) |
| `criteria.declared_total` | not_available → not_specified (el pliego no declara total; la suma 100 es cálculo) | PCAP pp. 4-5 |
| `criteria.price_formula` | not_available → `Pv = [1 − ((Ov − Om) / IL) * (1 / VP)] * Pc`, variables y VP = 1. La fórmula se leyó en la imagen renderizada de la p. 4 (la capa de texto la desordena), por eso va sin `quote` | PCAP p. 4 (H1) |
| `criteria.abnormal_low` | not_available → texto literal completo de H2 (tres o más empresas, dos empresas, único licitador: 35 % bajo el precio unitario máximo), con referencia art. 149 LCSP y art. 85 RGLCAP, las que cita el pliego | PCAP p. 5 (H2) |
| `deadline.submission_platform`, `submission_url`, `submission_procedure`, `required_documentation` | not_available → PSCP de la Generalitat (Sobre digital), https://contractaciopublica.gencat.cat/perfil/presidencia, sobre único con declaración responsable (Anexo 1) y oferta económica (Anexo 2) | PCAP pp. 14, 4 |
| `solvency.economic`, `technical`, `min_staff` | not_available → umbrales de F1 (25.624,44 € de volumen de negocios; 14.235,80 € en el año de mayor ejecución) y exención de acreditación del cuadro E. No hay adscripción de medios (F2) | PCAP pp. 3-4 |
| `solvency.exclusion_risks` | vacío → vacío (el procedimiento exime de acreditar la solvencia; no se inventa ningún requisito excluyente) | PCAP p. 3 (E) |
| `notes` | reescritas: duda del `no_tic` resuelta, importes contrastados y plazo de presentación sin dato en los documentos. Las páginas que citaba el borrador en las notas (PPT pp. 1, 3, 4 y PCAP p. 1) eran correctas | — |

Dificultad: no puntuada (no encaja), igual que el borrador.

### Dudas de K6-D
- `no_tic` frente a `servicio_tic_fuera_de_objeto`: resuelta a favor de `no_tic` (ver arriba), con la frontera anotada.
- Plazo de presentación: sigue abierta. No consta en los documentos; se queda el dato oficial del XML (2026-12-09 14:00, sin zona horaria).

### Salida literal de la validación
```
> npm run analyze -- --date=2026-11-24 --keys=placsp-1044-20997673
19:37:37 INFO  [analyze] analyze: fin  run_id=56 counts={"valid":1,"invalid":0,"pending":0} text={"documents_with_text":2,"needs_ocr":0,"without_extraction":0}
analyze 2026-11-24 (solo placsp-1044-20997673)
  texto: 2 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:37:37 INFO  [analyze] Fin de analyze  run_id=56 exit_code=0
```

---

## 2. placsp-643-20787996 · Portal de empleo de ASEPEYO (CP00155/2026)

### Decisión de encaje: `no`, motivo `licencias_sin_servicios` (borrador: `uncertain`)
Los pliegos sí resuelven la duda de K5 y K6-D:
- El precio es un «precio por pack de publicación anual que incluirá 50 ofertas activas simultáneas, 50 ofertas archivadas, 30 perfiles ocultos, 600 relanzamientos One-Shot y Plan Total Search 300» (PCAP p. 5, C.2): es una suscripción a un producto comercial con cuotas.
- El PPT pide «una empresa proveedora, especializada y con gran repercusion a nivel nacional» (p. 3) y mínimos de audiencia de 2025 (14 millones de visitas mensuales en la app de candidatos, 5 millones en el portal, 2 millones de usuarios activos, 500.000 ofertas, 1,2 millones de contratos, 30.000 ofertas de sanidad; p. 7). Solo un portal consolidado los cumple.
- La memoria de necesidad dice que ASEPEYO «no cuenta internamente con una herramienta o plataforma tecnológica propia» y que «la dependencia del portal de empleo externo es total» (p. 1). El informe de insuficiencia de medios añade que tampoco tiene medios para desarrollar una plataforma.
- No hay desarrollo, implantación ni integración obligatoria. La API con Arca24 es un criterio puntuable de 2 puntos, no un requisito. Las «actualizaciones del software de reclutamiento» a cargo del adjudicatario (PPT p. 5) son mantenimiento de su propio producto.
- Alternativa discutible: `no_tic` (el objeto real es reclutamiento y publicación de ofertas). Se elige `licencias_sin_servicios` porque es una suscripción a una plataforma de terceros sin trabajos de software.
- K5 esperaba `no`: confirmado.

### Cambios respecto al borrador

| Campo | Antes → después | Documento y página |
|---|---|---|
| `fits_confirmed`, `exclusion_reason` | uncertain, null → no, licencias_sin_servicios | ver arriba |
| `categories` | `saas_integraciones` → vacío | — |
| `what.summary` | «clasificación pendiente de decisión» → resumen con la razón del encaje y 4 citas (objeto, pack anual, ausencia de plataforma propia, API Arca24 opcional) | PPT p. 3; PCAP p. 5; memoria de necesidad p. 1; Anexo XI e) |
| `what.mandatory_technologies` | incluía la API Arca24 como si fuera obligatoria → solo el portal con app móvil (la API queda como opcional en nota) | PPT p. 7 |
| `what.functionalities` | citaba solo la p. 7 y la p. 5 para cosas de la p. 4 → 4 funcionalidades con su cita de la página correcta | PPT pp. 4, 5 |
| `money.vat_amount` | origin `official` → `computed` (el pliego no da el importe del IVA; 64.335,70 − 53.170,00) | PCAP p. 5 |
| `money.payment_method` | pending_review («contradicción» con C.4) → verified: «Pago único» (H.2) + tanto alzado (H.1). No es una contradicción de datos: las anualidades de C.4 son distribución presupuestaria. Se anota que no dice si el pago único es por pack anual | PCAP pp. 8, 6 |
| `money.execution_period` | sin la referencia del certificado de crédito → añade 01/01/2027 a 31/12/2027 del certificado | PCAP p. 8; certificado de crédito p. 1 |
| `criteria.declared_total` | not_specified con nota → igual, con nota ampliada (suma 100 = cálculo; el XML da un criterio objetivo de peso 100) | Anexo XI |
| `criteria.price_formula` | `Puntuación = 60 x (Oferta más ventajosa / Oferta a valorar)` → `Puntuación = 60 x Oferta más ventajosa / Oferta a valorar` (literal; el pliego la pone como fracción apilada) y la normalizada aparte. Segunda fuente en la memoria justificativa | Anexo XI a); memoria justificativa p. 4 |
| `criteria.abnormal_low.legal_reference` | «art. 201 LCSP» → el apartado C.5 no cita artículo para el umbral; la cláusula 14 remite al art. 149.4 LCSP. El art. 201 de C.5 es de obligaciones medioambientales, sociales y laborales | PCAP pp. 6, 28 |
| `deadline.required_documentation` | faltaba la documentación de capacitación mínima de la web y el plan de igualdad → añadidos | PPT p. 7 (apartado 4, leído en imagen); PCAP p. 9 |
| `solvency.exclusion_risks` | 4 entradas, con las cifras «a verificar» → 5 entradas: mínimos de la plataforma con las 7 cifras ya verificadas en imagen; Key Account Manager; volumen de negocios; experiencia 70 %; plan de igualdad (>50 trabajadores), nueva | PPT p. 7; Anexo IV.1; PCAP p. 9; memoria justificativa p. 1 |
| `solvency.certifications` | sin cita de verificación → not_specified con sección del Anexo IV.1 (ISO sin marcar) | Anexo IV.1, 4.2.4 |
| `difficulty` | 6 factores puntuados (global 4,2) → sin puntuar (no encaja) | — |
| `documents_read` | 4 documentos → 8 (se añaden memoria de necesidad, memoria justificativa, informe de insuficiencia de medios y certificado de crédito, leídos). El DEUC es un formulario en blanco y solo se revisó su estructura | — |
| `notes` | reescritas con las dudas resueltas y las incoherencias del pliego | — |

Sin cambios, comprobados: presupuesto base 53.170,00 € sin IVA, 21 %, 64.335,70 € con IVA, valor estimado 223.314,00 € (coinciden con el XML y con el certificado de crédito), límite máximo 270.209,94 € con IVA, duración 1 año + 3 prórrogas de 12 meses, sin garantías, los 5 criterios (60 + 15 + 15 + 8 + 2 = 100) y su cálculo, la baja anormal (20 puntos porcentuales bajo el presupuesto base, literal), plazo 2026-12-03 14:00 (nota de ampliación y XML), plataforma https://contratacion.asepeyo.es, dos sobres.

### Dudas de K6-D
1. Clasificación: resuelta (`no`, ver arriba).
2. Pago único frente a anualidades: resuelta como no contradictoria; sigue abierto solo si el pago único es por año o uno total (el pliego no lo dice; anotado).
3. Base del volumen de negocios (1,5 veces el valor estimado o el valor anual medio): sigue abierta. El pliego no dice cuál aplica con 1 año más 3 prórrogas y no se ha calculado.
4. Cifras superpuestas del PPT p. 7: resuelta renderizando las pp. 6 y 7. Las siete cifras coinciden con las del Anexo XI para las tres que puntúan.

### Hallazgos adicionales
- Incoherencia del pliego: el Anexo XI c) (sanidad, 15 puntos) cita como mínimo del PPT «5 millones de visitas mensuales», que es otro mínimo; el de sanidad es de 30.000 ofertas. Transcrito sin corregir y anotado.
- La licitación anterior, CP00193/2025, quedó desierta porque la única empresa licitadora no aportó el plan de igualdad vigente (memoria justificativa p. 1). No estaba en el borrador.

### Salida literal de la validación
```
> npm run analyze -- --date=2026-11-24 --keys=placsp-643-20787996
19:38:35 INFO  [analyze] analyze: fin  run_id=60 counts={"valid":1,"invalid":0,"pending":0} text={"documents_with_text":9,"needs_ocr":0,"without_extraction":0}
analyze 2026-11-24 (solo placsp-643-20787996)
  texto: 9 documentos con texto · 0 sin capa de texto (OCR pendiente) · 0 sin extracción
  análisis: válidos 1 · no válidos 0 · pendientes 0
19:38:35 INFO  [analyze] Fin de analyze  run_id=60 exit_code=0
```

---

## 3. Tabla resumen

| key | fits | Motivo | Importe sin IVA | Total de puntos del baremo | Cambios frente al borrador |
|---|---|---|---|---|---|
| placsp-1044-20997673 | no | no_tic | 14.235,80 € (valor estimado 51.248,88 €) | 100 por suma (50 + 50; el pliego no declara total) | 24 campos (el borrador casi no tenía datos) |
| placsp-643-20787996 | no | licencias_sin_servicios | 53.170,00 € anuales (valor estimado 223.314,00 €) | 100 por suma (60 + 15 + 15 + 8 + 2; el pliego no declara total) | 17 campos |

## 4. Observaciones
- Los PPT y anexos de 643 tienen capa de texto parcialmente desordenada (pp. 6 y 7 del PPT). Lo que se leyó solo en imagen va sin `quote`.
- No se ejecutó `analyze` sin `--keys`, ni classify, export, pipeline o build. No se tocó ningún borrador, otra versión verificada, PROGRESS.md ni código.
