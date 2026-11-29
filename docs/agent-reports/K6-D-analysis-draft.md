# K6-D · Borrador de análisis de pliegos (ejecutor)

Fecha: 2026-11-29. Fecha de análisis: 2026-11-24. Modelo: claude-haiku-5-5, reviewer `draft`.

Expedientes: `placsp-1044-20997641`, `placsp-1044-20997673`, `placsp-643-20787996`.

Archivos escritos (solo los míos):
- `data/processed/2026-11-24/ai/analysis-draft/placsp-1044-20997641.json`
- `data/processed/2026-11-24/ai/analysis-draft/placsp-1044-20997673.json`
- `data/processed/2026-11-24/ai/analysis-draft/placsp-643-20787996.json`
- `data/processed/2026-11-24/render/placsp-1044-20997641-legal-8f0dda37ec-p41.png` (fórmula de precio en imagen, p. 41)
- este informe

Los borradores de los tres expedientes se generaron desde la plantilla de la cola. Los dos primeros se rellenaron a mano; el tercero y el segundo se generaron con un script auxiliar en el scratchpad (fuera del proyecto). Ningún otro archivo del proyecto se modificó a mano.

---

## 1. placsp-1044-20997641 · GLPI SaaS (Diputació de Tarragona)

- **fits_confirmed:** `yes`. Categorías `saas_integraciones`, `software`, `mantenimiento`; subcategorías `api`, `mantenimiento_evolutivo`. Motivo: es suministro de software en la nube con hosting, mantenimiento y soporte de 4 años, más plugins e integraciones. Duda menor (ver §6).
- **Importes (PCAP p. 3):** presupuesto base sin IVA 57.600,00 €; IVA 21 % = 12.096,00 €; con IVA 69.696,00 €. Valor estimado 59.904,00 € (incluye 2.304 € de modificaciones del 4 %). Coinciden con el XML (57600 / 59904).
- **Plazo de ejecución:** 4 años desde el 1 de enero de 2027 o desde la formalización si es posterior (PCAP p. 4, apartados K y L; PPT p. 8). Sin prórroga (apartado L: NO).
- **Criterios:** 2 criterios de primer nivel: oferta económica (20 puntos) y mejoras (80 puntos, con subcriterios 2.1 a 2.5: 10 + 15 + 30 + 15 + 10). Suma 100. El pliego no declara total explícito (declared_total queda `not_specified`). Anexo XII, pp. 41-43.
- **Fórmula de precio:** sí, en imagen (p. 41): Pv = [1 − ((Ov − Om) / IL) × (1 / VP)] × P, con IL = 57.600,00 € y VP = 1. Los símbolos Ov, Om y P no están definidos en el texto. Se guardan sin interpretar.
- **Baja temeraria / anormal:** sí. Con un solo licitador, anormal si la oferta es un 25 % más baja que el presupuesto Y la puntuación de los demás criterios supera el 80 % del total (p. 43 y 44). Con dos o más licitadores hay otros criterios (p. 44), no transcritos.
- **Plazo de presentación:** no consta en los documentos. El PCAP (p. 13) remite a la fecha del anuncio, que no está entre los descargados. El XML indica 2026-12-02 14:00; queda `not_available` con esa nota.
- **Requisitos excluyentes:**
  - Silver Partner de GLPI, «requisit imprescindible» (Anexo XIII, p. 46; causa de resolución).
  - ENS: el quadro resumen dice nivel MIG (p. 2), y el Anexo XIII exige certificación de conformidad de nivel ALTO (p. 46). Contradicción, estado `contradictory`.
  - Volumen anual de negocios ≥ 21.600,00 € (Anexo VI, p. 39).
  - Suministros similares ≥ 10.080,00 € en el año de mayor ejecución (p. 39).
  - No se exigen ISO 9001 ni 14001 (p. 39, apartado 1: NO). Acreditación documental de solvencia no exigible en este procedimiento (art. 159.6 LCSP, p. 39).
- **Dificultad (factores):** técnica 5, solvencia/admin 6, integraciones 6, carga 4, plazos 3, preparación de la oferta 5. Global calculada por el pipeline: 5,0 (dificultad media).
- **Qué no está en los documentos:**
  - fecha y hora de presentación (remite al anuncio);
  - significado de Ov, Om y P en la fórmula;
  - cuál de las dos versiones del ENS es la correcta;
  - rectificaciones (ninguna).
- **Dudas para el supervisor:**
  1. Clasificación: `yes` frente a `uncertain`. El objeto es SaaS con servicios; si se considera solo suscripción, sería `licencias_sin_servicios`. Lo he dejado en `yes` porque hay hosting, mantenimiento y desarrollos.
  2. ENS MIG frente a ALTO (contradictory).
  3. Silver Partner: ¿es requisito de solvencia o condición de ejecución? Lo he tratado como riesgo de exclusión.
  4. Fórmula de precio: confirmar el significado de Ov, Om y P contra la imagen.

**Comprobación:**
```
npm run analyze -- --date=2026-11-24 --accept-drafts --keys=placsp-1044-20997641
→ análisis: válidos 1 · no válidos 0 · pendientes 0
```
(Primera pasada: 4 citas fallaron por el separador «|» de las tablas. Corregidas con las cifras tal como salen en el texto.)

---

## 2. placsp-1044-20997673 · Anonimización documental (Generalitat de Catalunya)

- **fits_confirmed:** `no`, `exclusion_reason`: `no_tic`. Categorías y subcategorías vacías.
- **Motivo:** el servicio es de revisión y anonimización de documentos realizada por personas (unos 10 minutos por documento, PPT p. 1), con entrega en PDF accesible. No hay desarrollo, mantenimiento ni implantación de software. El anonimizador corporativo (GD. Anonimitzador) es una herramienta de la Generalitat que no forma parte del contrato.
- **Importes (no rellenados por no encajar; cifras de contraste):** presupuesto base sin IVA 14.235,80 € (PPT p. 4), IVA 2.989,52 €, con IVA 17.225,32 €; valor estimado 51.248,88 € (PCAP p. 1, B1). Coinciden con el XML. Precio unitario 2,12 € sin IVA por documento (PPT p. 5).
- **Plazo:** ejecución desde el 1 de enero de 2027 hasta el 31 de diciembre de 2027, con prórrogas anuales hasta 2029 (PPT p. 3). El XML indica 1 año.
- **Plazo de presentación:** no consta en los documentos. El XML indica 2026-12-09 14:00, sin contrastar.
- **Dificultad:** no puntuada (el objeto no encaja).
- **Dudas para el supervisor:** el PCAP (A1, p. 1) menciona «conversió de formats» y «accessibilitat digital». Si se considera que requieren herramientas informáticas, la exclusión podría ser `servicio_tic_fuera_de_objeto` en lugar de `no_tic`. Lo he dejado en `no_tic` porque el PPT describe trabajo manual.

**Comprobación:**
```
npm run analyze -- --date=2026-11-24 --accept-drafts --keys=placsp-1044-20997673
→ análisis: válidos 1 · no válidos 0 · pendientes 0
```

---

## 3. placsp-643-20787996 · Portal de empleo ASEPEYO (rectificación del 24/11)

- **Rectificación:** los documentos solo registran la ampliación del plazo de presentación. La nota informativa firmada el 23.11.2026 (`general-53a3c6be31`) prorroga el plazo hasta el 3 de diciembre de 2026 a las 14:00 horas, porque no se había recibido ninguna oferta. La fecha anterior no aparece en los documentos. Los documentos no dicen que sea una rectificación de un expediente anterior. El XML registra la rectificación el 24/11/2026. Coincide con el XML (2026-12-03 14:00).
- **fits_confirmed:** `uncertain`. Categoría `saas_integraciones`.
  - A favor de software/SaaS: la web y las apps para empresa y candidatos son del adjudicatario; hay gestión de procesos de selección y actualizaciones del software de reclutamiento a su cargo (PPT pp. 4-5).
  - En contra: lo que se contrata es, sobre todo, la publicación de ofertas y el acceso a una base de datos de candidatos (PPT p. 3). CPV 72400000-4 (Servicios de Internet).
  - Decisión para el supervisor.
- **Importes:** presupuesto base sin IVA 53.170,00 € anuales (PCAP p. 5); IVA 21 % (importe calculado 11.165,70 €); con IVA 64.335,70 €. Valor estimado 223.314,00 € (PCAP p. 5), incluye prórrogas y 10.634,00 € de modificaciones. Máximo con IVA 270.209,94 €. Coinciden con el XML.
- **Duración:** 1 año desde la entrada en vigor, con 3 prórrogas de 12 meses (PCAP p. 8, G.1 y G.3). Máximo 4 años. Anualidades 2027 a 2030 (PCAP p. 6, C.4).
- **Forma de pago:** contradicción. H.2 marca «Pago único» (PCAP p. 8); C.4 prevé anualidades. Estado `pending_review`.
- **Criterios:** 60 (oferta económica) + 15 (visitas de la app en 2025) + 15 (ofertas de sanidad en 2025) + 8 (ofertas totales en 2025) + 2 (integración API con Arca24) = 100. No hay total declarado. Anexo XI del documento de anexos (página 1, sin paginación).
- **Fórmula de precio:** Puntuación = 60 × (oferta más ventajosa / oferta a valorar). Las demás puntuaciones son proporcionales a la media de cada métrica frente a la mejor propuesta.
- **Baja anormal:** más de 20 unidades porcentuales por debajo del presupuesto base (PCAP p. 6, C.5). Audiencia al licitador y justificación documental.
- **Plazo:** 2026-12-03 14:00 (nota de ampliación, estado `verified`). Zona horaria: hora oficial peninsular (PCAP p. 14, Q).
- **Presentación:** portal https://contratacion.asepeyo.es. Dos sobres electrónicos: Sobre 1 (DEUC y Anexo II) y Sobre 2 (Anexo V, oferta económica y criterios automáticos).
- **Requisitos excluyentes:**
  - Mínimos de la web del PPT (p. 7): la capacitación mínima se acredita con declaración responsable u otra documentación; si no se aporta, es motivo de exclusión. Algunas cifras del PPT p. 7 están superpuestas en el PDF y no son legibles con fiabilidad. Citados: 14 millones de visitas mensuales de media en 2025 (app de candidatos), 500.000 ofertas publicadas en 2025 (Anexo XI, d). Las demás cifras (5 millones de visitas, 2 millones de usuarios activos, 1,2 millones de contratos, 30.000 ofertas de sanidad) figuran en el PPT y en el Anexo XI, y deben verificarse en el PDF.
  - Responsable de cuentas estratégicas con 5 años en portales de empleo y 3 en grandes cuentas (Anexo IV.1, 4.2.2).
  - Volumen anual de negocios de 1,5 veces el valor estimado o el valor anual medio. Con 1 año más prórrogas el pliego no dice cuál aplica; no se ha calculado el importe.
  - 70 % de la anualidad media en el año de mayor ejecución de los últimos 3 años (Anexo IV.1, 4.2.1).
  - Sin requisitos de ISO (casillas sin marcar), ENS ni accesibilidad en los textos revisados.
- **Dificultad (factores):** técnica 4, solvencia/admin 6, integraciones 3, carga 3, plazos 4, preparación de la oferta 5. Global calculada por el pipeline: 4,2 (fácil).
- **Documentos no leídos en detalle:** DEUC, memoria justificativa, informe de insuficiencia de medios, memoria de necesidad y certificado de crédito.
- **Dudas para el supervisor:**
  1. Clasificación: `uncertain` frente a `yes` o `no` (ver arriba).
  2. Pago: pago único frente a anualidades.
  3. Umbral de volumen de negocios (1,5 veces, con qué base).
  4. Las cifras mínimas del PPT p. 7 están superpuestas; verificar en el PDF original.

**Comprobación:**
```
npm run analyze -- --date=2026-11-24 --accept-drafts --keys=placsp-643-20787996
→ análisis: válidos 1 · no válidos 0 · pendientes 0
```
(Primera pasada: 2 citas fallaron por diferencias de acentos del OCR del PPT. Corregidas.)

---

## 4. Salida final de los comandos de comprobación

Cada expediente se validó con su propio comando (`--keys`). Salida final de cada uno:

```
placsp-1044-20997641:  análisis: válidos 1 · no válidos 0 · pendientes 0   (exit_code=0)
placsp-1044-20997673:  análisis: válidos 1 · no válidos 0 · pendientes 0   (exit_code=0)
placsp-643-20787996:   análisis: válidos 1 · no válidos 0 · pendientes 0   (exit_code=0)
```

## 5. Observaciones sobre el pipeline

- Al ejecutar `npm run analyze`, el aviso de la herramienta indicó que se modificaron archivos de texto que yo había leído (`text/placsp-1044-20997673/technical-86692063d8.txt` y `text/placsp-643-20787996/technical-8ba2668df5.txt`). No los edité a mano; el cambio viene del propio comando de análisis. Conviene revisar que sea esperado.
- El borrador del expediente 643 se regeneró varias veces. La versión final es la que validó.

## 6. Resumen

- Los tres borradores validan (`válidos 1` cada uno).
- `placsp-1044-20997641`: encaja (GLPI SaaS). Tiene un ENS contradictorio y el Silver Partner como requisito excluyente. Plazo no contrastable.
- `placsp-1044-20997673`: no encaja (`no_tic`). Trabajo manual de anonimización, sin software.
- `placsp-643-20787996`: dudoso (`uncertain`). Ampliación de plazo al 3 de diciembre de 2026 a las 14:00. Pago y umbral de solvencia por aclarar; cifras mínimas de la web como riesgo de exclusión.
