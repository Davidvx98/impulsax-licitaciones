# K6-C · Borrador de análisis de pliegos (ejecutor)

Fecha de análisis: 2026-11-29 · Lote: `data/processed/2026-11-24` · Modelo: claude-haiku-5-5 · reviewer: `draft`

Archivos escritos (solo estos):

- `data/processed/2026-11-24/ai/analysis-draft/placsp-1044-20997668.json`
- `data/processed/2026-11-24/ai/analysis-draft/placsp-1044-20891246.json`
- `data/processed/2026-11-24/ai/analysis-draft/placsp-1044-20997736.json`
- Este informe. No se han renderizado PNG (no hizo falta: los textos de tablas y fórmulas se leen en el `.txt`).

No se ha tocado `PROGRESS.md` ni ningún otro archivo. La actualización de `PROGRESS.md` queda para el coordinador.

## Resumen

| Expediente | fits_confirmed | Motivo | Validación |
|---|---|---|---|
| placsp-1044-20997668 (Reus, RRHH: digitalización + chatbot) | yes | Desarrollo de software con IA | `válidos 1` |
| placsp-1044-20891246 (AMVISA, soporte FortiCare) | no | `servicio_tic_fuera_de_objeto` | `válidos 1` |
| placsp-1044-20997736 (ICUB, oficina técnica web) | no | `servicio_tic_fuera_de_objeto` | `válidos 1` |

## 1. placsp-1044-20997668 · Ajuntament de Reus (CONMIX-0310/2026)

- **fits_confirmed:** `yes`. Categorías `inteligencia_artificial`, `software`, `datos`; subcategorías `chatbots`, `llm`, `digitalizacion`. Sistema de digitalización y clasificación con IA y asistente RAG (PPT p. 4-5, 11).
- **Importes (PCAP p. 5, datos verificados):** base sin IVA 28.181,76 €; IVA incluido 34.099,93 €; valor estimado 33.818,11 € (con 20 % de modificaciones: 5.636,35 €).
  - IVA: el tipo del 21 % y su importe **no aparecen en el texto**. Se dedujeron de 34.099,93 / 28.181,76 y quedan como `pending_review` con `origin: computed` (5.918,17 €).
- **Duración:** 1 año y 6 meses (6 meses de suministro + 1 año de soporte). PCAP p. 9.
- **Criterios:** 3 subcriterios de precio, 67 + 13 + 20 = **100 puntos** (`declared_total` 100, `points_check` cuadra). PCAP p. 13.
- **Fórmula de precio:** `Pi = Pmax * (IMax – Ov ) / (IMax – Om)`, aplicada a cada subcriterio, con redondeo a dos decimales. Sin baja, no hay puntuación (PCAP p. 13).
- **Baja temeraria:** umbrales en el apartado I (PCAP p. 15): sol licitador 25 unidades porcentuales; dos licitadores, 20; cuatro o más, 10 respecto a la media. Justificación en 5 días hábiles (PCAP p. 31). No aparece "art. 149 LCSP" en el pliego, así que no se pone referencia legal.
- **Plazo:** 10 días hábiles desde la publicación del anuncio (PCAP p. 18). El PCAP no da fecha concreta: `deadline.date`/`time` quedan `not_specified`. El XML da 2026-12-09 23:59 y marca rectificación en esa fecha; no se ha localizado ninguna rectificación en los documentos.
- **Requisitos excluyentes (`exclusion_risks`):**
  - certificado ENS categoría media en vigor para la plataforma en la nube (PCAP p. 10 y 14);
  - equipo mínimo con jefe de proyecto con formación universitaria y 3 años de experiencia, equipo de al menos 2 personas, perfiles no subcontratables (PCAP p. 11-12);
  - documentación técnica según el guion de 16 apartados; si no, exclusión (PCAP p. 14);
  - solvencia técnica de tres suministros del mismo objeto por al menos la mitad del presupuesto (PCAP p. 10).
  - Sin clasificación empresarial (G2) ni garantías provisional/definitiva (K y L).
- **Dificultad (ai_generated):** técnica 7, administrativa/solvencia 6, integraciones 6, carga de trabajo 6, plazos 5, preparación de oferta 6. Global calculado por el pipeline: **6,2 · Dificultad media** (cálculo aritmético; lo recalcula `normalizeDerived`).
- **No está en los documentos:** fecha y hora de cierre (solo la regla de días hábiles), URL de presentación (solo el perfil del contratante), tipo de IVA explícito, desglose exacto de rectificaciones.

Dudas para el supervisor:

1. Confirmar el IVA del 21 % como `pending_review` (no está escrito).
2. El PPT menciona un servidor dedicado con Linux para proyectos de IA que pueda ejecutar LLM pequeños y medianos (PPT p. 12): ¿obligatorio o recomendado?
3. Sellos de firma solapan el texto en varias páginas (p. 10, 12, 15 y 31 aprox.). Se han citado solo frases legibles. La frase de volumen de negocio (p. 10) y la de dos licitadores (p. 15) conviene verificarlas en el PDF.

## 2. placsp-1044-20891246 · AMVISA (expediente 33/2026)

- **fits_confirmed:** `no`, `exclusion_reason: servicio_tic_fuera_de_objeto`. Categorías `["mantenimiento"]`, sin subcategorías. El objeto es el soporte del fabricante FortiCare Premium, la sustitución de hardware (RMA) y suscripciones de equipos de red y seguridad (PPT p. 1-3). No hay desarrollo, implantación ni mantenimiento de software propio.
  - Alternativas: `hardware` o `telecom`. Decisión del supervisor.
- **Importes:** no están en los documentos descargados. El PCAP remite al cuadro de características (apartados C.1, C.2, D.1, J…), que no está entre los archivos. Quedan `not_available`.
  - Dato verificado: el IVA del 21 % aparece en el Anexo I (PCAP p. 38).
  - El XML da 35.050 € sin IVA, valor estimado 77.110 € y duración 2 años; no se han contrastado.
- **Criterios, fórmula, baja temeraria, plazo, solvencia:** no están en los documentos (dependen del cuadro). `not_available`.
- **Dificultad:** no puntuada (no encaja).
- **Dudas para el supervisor:** elegir entre `servicio_tic_fuera_de_objeto`, `hardware` y `telecom`; si el cuadro de características se consigue, reanalizar.

## 3. placsp-1044-20997736 · ICUB (006_26001719)

- **fits_confirmed:** `no`, `exclusion_reason: servicio_tic_fuera_de_objeto`. Categorías `[]`. El PPT dice expresamente que el servicio "no inclou la realització directa de desenvolupaments" (PPT p. 5). El objeto es una oficina técnica de planificación, coordinación y seguimiento de proyectos web, con soporte de análisis (PPT p. 1-5).
  - Alternativa: `no_tic`. Decisión del supervisor.
- **Importes (PCAP, verificados):** base sin IVA 57.953,80 €; IVA 21 % 12.170,30 €; IVA incluido 70.124,10 € (PCAP p. 4); valor estimado 278.178,24 € sin IVA, incluidas prórrogas (PCAP p. 6). Coinciden con el XML.
- **Duración:** 1 año desde el 1 de enero de 2027 (PCAP p. 7); prórroga de hasta 3 años adicionales (PCAP p. 7) y hasta 9 meses por incidencias (PCAP 3.3).
- **Resto de bloques:** no revisados en detalle, porque el objeto no encaja. Quedan `not_available` (criterios, plazo, solvencia, forma de pago, garantías).
- **Dificultad:** no puntuada.
- **Dudas para el supervisor:** `servicio_tic_fuera_de_objeto` o `no_tic`; el plazo del XML (2026-12-28 12:00) no se ha contrastado.

## Salida de la comprobación

Comando por expediente: `npm run analyze -- --date=2026-11-24 --accept-drafts --keys=<key>`.

Corregido antes de la validación final: una cita de la sección de resumen del Reus apuntaba al PCAP cuando era del PPT. Se corrigió el `doc_id`.

```
placsp-1044-20997668 (run_id=23):
  análisis: válidos 1 · no válidos 0 · pendientes 0
  18:17:10 INFO  [analyze] Fin de analyze  run_id=23 exit_code=0

placsp-1044-20891246 (run_id=26):
  análisis: válidos 1 · no válidos 0 · pendientes 0
  18:17:45 INFO  [analyze] Fin de analyze  run_id=26 exit_code=0

placsp-1044-20997736 (run_id=28):
  análisis: válidos 1 · no válidos 0 · pendientes 0
  18:18:52 INFO  [analyze] Fin de analyze  run_id=28 exit_code=0
```

Nota: el validador comprueba las citas con `quote` contra el texto de la página indicada; las citas sin `quote` (p. ej. `section` solo) no se pueden contrastar.
