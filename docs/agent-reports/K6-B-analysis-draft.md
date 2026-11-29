# K6-B · Borradores de análisis de pliegos (fecha 2026-11-24)

Ejecutor: K6-B (Haiku 5.5). Trabajo sin conexión, sobre los `.txt` de `data/processed/2026-11-24/text/`.

## Archivos escritos

- `data/processed/2026-11-24/ai/analysis-draft/placsp-1044-20825532.json`
- `data/processed/2026-11-24/ai/analysis-draft/placsp-1044-20972005.json`
- `data/processed/2026-11-24/ai/analysis-draft/placsp-1044-20997611.json`
- `data/processed/2026-11-24/render/placsp-1044-20825532-legal-5dfd804da3-p1.png` (portada del PCAP de IHOBE, para comprobar que no hay Carátula)
- Este informe.

No he tocado `PROGRESS.md` ni ningún otro archivo, porque no es de mi propiedad. El coordinador debe registrar el avance.

Todos los `reviewed_at` van con offset `+01:00`, `reviewer: "draft"` y `model: "claude-haiku-5-5"`.

## Resultado de la comprobación

| Expediente | Comando | Salida final | Exit |
|---|---|---|---|
| placsp-1044-20825532 | `npm run analyze -- --date=2026-11-24 --accept-drafts --keys=placsp-1044-20825532` | `análisis: válidos 1 · no válidos 0 · pendientes 0` | 0 |
| placsp-1044-20972005 | `npm run analyze -- --date=2026-11-24 --accept-drafts --keys=placsp-1044-20972005` | `análisis: válidos 1 · no válidos 0 · pendientes 0` | 0 |
| placsp-1044-20997611 | `npm run analyze -- --date=2026-11-24 --accept-drafts --keys=placsp-1044-20997611` | `análisis: válidos 1 · no válidos 0 · pendientes 0` | 0 |

En el expediente 20997611 la primera pasada marcó una cita. Estaba partida por una viñeta del PDF (el glifo entre «Denominación documento: oferta técnica» y «Criterio al que se asocia»). La corregí copiando solo la línea literal y la segunda pasada salió `válidos 1`.

---

## 1. placsp-1044-20825532 · IHOBE · Microsoft Dynamics 365 Business Central

**fits_confirmed:** `yes` (categorías `software`, `mantenimiento`; subcategorías `erp`, `mantenimiento_evolutivo`). El PPT describe mantenimiento correctivo, adaptativo y evolutivo, desarrollos sobre personalizaciones, integraciones y cuadros de mando en Power BI.

**Importes:** no verificados. El PCAP remite al APARTADO «C» de la Carátula para el precio máximo y el valor estimado, y esa Carátula no está entre los documentos. Comprobé la portada del PCAP (PNG renderizado): solo tiene el índice. El XML indica 25.200 € sin IVA y 75.600 € de valor estimado. No los he copiado como verificados; quedan en `notes` para el supervisor.

**Criterios:** no disponibles (APARTADO «L» de la Carátula). No hay total de puntos, criterios ni fórmula de precio. Tampoco hay umbral de baja temeraria: el PCAP solo dice que se estará a lo recogido en el APARTADO «L».

**Plazo:** no consta (APARTADO «E»). El XML indica 16/11/2026 a las 12:00, que ya ha pasado a la fecha de hoy (29/11/2026). Presentación electrónica en el Registro Telemático de Contratación de Euskadi, en sobres A (capacidad y solvencia), B (juicios de valor) y C (fórmulas).

**Requisitos excluyentes verificados:**
- certificado digital de los admitidos por la CAE (PCAP, cláusula 8.1.a);
- alta y certificación vigente en el Registro de Licitadores de Euskadi, o alta en el sistema de habilitación temporal (cláusula 8.1.b);
- DEUC completo, cuya omisión provoca la inadmisión (cláusula 9);
- plan de igualdad, exigible antes de formalizar (cláusula 9.e).

La solvencia económica y técnica (APARTADO «K») no está disponible. El ENS no se menciona.

**Dificultad (ai_generated):** técnica 6, integraciones 6, plazos 6 y preparación de oferta 5. Solvencia y administrativa quedan `null` porque la solvencia es crítica y falta, y la carga también queda `null` porque no hay horas ni volumen. La global queda indeterminada (`status: "undetermined"`). El pipeline recalculará técnica y administrativa.

**Qué no está en los documentos:** la Carátula completa (APARTADOS A a P). Eso incluye órgano, objeto, precio, valor estimado, revisión de precios, plazo, prórroga, forma de pago, garantías, penalidades, criterios, solvencia y seguros. Tampoco está el Anexo VI (adscripción de medios).

**Dudas para el supervisor:**
1. Confirmar importes y plazo con la Carátula o el anuncio, y contrastar con el XML (25.200 € y 75.600 €).
2. Revisar si el plan anual de innovación (PPT, página 3) y el plan de trabajo (PCAP, página 13) son criterios puntuables. No consta cómo se puntúan.
3. Penalidades: el PCAP fija el 10 % del precio por incumplimiento (cláusula 15); el PPT fija 1 % por hora de demora en incidencias graves, con topes del 10 % y del 50 %. Hay que decidir cuál aplicar.
4. El PPT no indica el lenguaje de desarrollo ni la versión de Business Central.

---

## 2. placsp-1044-20972005 · Ayuntamiento de Galdakao · Asistencia técnica al Departamento de Informática

**fits_confirmed:** `no`, con `exclusion_reason: "servicio_tic_fuera_de_objeto"`. El objeto es mantenimiento de infraestructura IT: cuatro CPD, servidores físicos y virtuales, virtualización VMware, almacenamiento, copias de seguridad, Active Directory, equipos de puesto y microinformática. No hay desarrollo ni mantenimiento de aplicaciones de software. Solo aparece «despliegue masivo de aplicaciones» (instalación en equipos) y un software de conexión remota. Las categorías y subcategorías quedan vacías.

**Importes (PCAP cláusula 3, verificados):**
- presupuesto máximo con IVA: 80.000,00 €;
- presupuesto sin IVA: 66.115,70 €;
- IVA al 21 %: 13.884,30 €, calculado como 80.000 − 66.115,70 (origen `computed`);
- valor estimado: 132.231,40 €, que incluye 66.115,70 € de prórrogas según el cuadro de la página 3.

**Contradicción:** el XML indica 33.057,85 € sin IVA, la mitad del PCAP. Lo dejo anotado en `money.budget_without_tax.note` y en `notes`. El pipeline lo marcará si corresponde.

**Duración:** la cláusula 6.1 fija «dos años desde la fecha de inicio», y la 6.4 prevé dos prórrogas de 12 meses. Pero la cláusula 3.1 reparte el presupuesto en anualidades 2026, 2027 y 2028 (3.400 €, 40.000 € y 36.600 €, con IVA). Hay que revisarlo.

**Criterios (no volcados en la estructura, por ser fits = no):**
- 25 puntos por juicio de valor, en cinco apartados de hasta 5 puntos cada uno;
- 75 puntos por fórmulas: precio hasta 45 con la fórmula `Pi=Pmax (Bi/Bmax)`, y horas adicionales de asistencia, soporte presencial extraordinario y microinformática, hasta 10 puntos cada una.

El total son 100 puntos, aunque el pliego no lo dice expresamente. Consta en `notes`.

**Baja temeraria:** remite al artículo 149 LCSP (PCAP, página 16), y al artículo 85 RGLCAP en la cláusula 22.3 (página 15).

**Plazo:** no consta en los documentos. El PCAP remite al anuncio. El XML indica 07/12/2026 a las 18:00 y marca una rectificación el 24/11/2026, que no aparece en los documentos.

**Requisitos excluyentes (en `notes`, porque no relleno el bloque de solvencia):**
- certificación ENS de nivel medio, comprobada de oficio (PCAP cláusula 21.2.b y PPT página 12);
- volumen anual de negocios de al menos 198.347,10 € sin IVA;
- servicios similares de al menos 34.710,74 € en el año de mayor ejecución;
- jefe de proyecto con titulación superior, ITIL v4 y más de 10 años de experiencia;
- certificaciones concretas del equipo (VMware VCP, MCSE, Veeam VMTSP, LFCS o LPIC-2, monitorización).

**Dificultad:** no puntuada (fits = no).

**Qué no está en los documentos:** la fecha y hora de presentación, y la solvencia y los criterios en formato estructurado.

**Dudas para el supervisor:**
1. Confirmar la exclusión por servicio TIC fuera de objeto.
2. Presupuesto: PCAP 66.115,70 € frente a XML 33.057,85 €.
3. Duración: dos años frente a tres anualidades.
4. Rectificación del 24/11/2026 que solo aparece en el XML.

---

## 3. placsp-1044-20997611 · Parlamento Vasco · Servicios de mantenimiento de equipos y aplicaciones informáticas

**fits_confirmed:** `no`, con `exclusion_reason: "servicio_tic_fuera_de_objeto"`. Es mi propuesta. Si el supervisor prefiere `hardware` o `telecom` para el lote 3, puede cambiarlo.

**Lotes (PCAP cláusula 1.2.2 y PPT):**
- **Lote 1, HUAWEI:** servidores RH2288H. Hardware.
- **Lote 2, librerías de cintas:** IBM TS3200 y TS4300. Hardware.
- **Lote 3, Mitel/ShoreTel:** centralita de voz. Incluye gestión de incidencias de la infraestructura de voz «con sus aplicaciones», administración gestionada, modificaciones de configuración, actualización del software de los dispositivos y generación de informes. Es infraestructura de voz con componente software. Lo he clasificado como infraestructura, no como software.
- **Lote 4, HPE SimpliVity:** renovación de mantenimiento de un entorno hiperconvergido. Hardware con software de plataforma.

Ningún lote es de software de aplicaciones ni de desarrollo. El CPV 72267100-0 («Mantenimiento de software de tecnología de la información») y la partida 0500/1111/21701 («Mantenimiento aplicaciones informáticas») sí apuntan a software. Es una incoherencia que conviene revisar.

**Importes por lote (PCAP cláusula 3.1, verificados):**

| Lote | Sin IVA | Con IVA |
|---|---|---|
| 1 | 3.700 € | 4.477 € |
| 2 | 12.000 € | 14.520 € |
| 3 | 17.000 € | 20.570 € |
| 4 | 13.000 € | 15.730 € |
| **Total** | **45.700 €** | **55.297 €** |

IVA total: 9.597 €. Valor estimado: 45.700 €. El XML no trae importes por lote.

**Plazo y pagos:** 1 año desde el 1 de enero de 2027, sin prórroga. Pagos parciales semestrales. Garantía definitiva del 5 % del precio final ofertado, IVA excluido. No hay garantía provisional.

**Criterios (verificados, en `criteria`):**
- Juicio de valor («Calidad técnica de la oferta»): 25 puntos, en cinco apartados de 5 puntos cada uno.
- Oferta económica: 75 puntos, con la fórmula `((POE / POV)×75)`.
- Total: 100 puntos. Es el dato del PPT (página 5, «valoración sobre 100 puntos»). `points_check` queda consistente (`matches: true`).
- El anexo I.3 de simulación de fórmulas aparece vacío en el texto extraído. El pliego no dice si la fórmula se aplica por lote.

**Baja temeraria:** no hay umbral numérico. El pliego solo fija como parámetro que la oferta no garantice «las condiciones salariales del personal» (cláusula 22.3.2).

**Plazo de presentación:** el PCAP no lo indica (remite al anuncio). El XML da 10/12/2026 a las 14:00.

**Requisitos excluyentes:**
- inscripción en el Registro Oficial de Licitadores y Empresas Clasificadas en la fecha final de presentación, o clasificación Grupo V, Subgrupo 3, Categoría 1 (RD 773/2015), que puede sustituir la solvencia;
- solvencia económica por lote: volumen anual de negocios en 2023, 2024 y 2025 de al menos 4.255 € (lote 1), 13.800 € (lote 2), 19.550 € (lote 3) y 14.950 € (lote 4);
- solvencia técnica por lote: al menos un servicio similar por importe de 2.500 €, 8.000 €, 11.500 € y 8.500 €, respectivamente.

Adscripción obligatoria de medios: no (cláusula 21.6).

**ENS:** la cláusula 18.2 dice que el contrato no conlleva tratamiento de datos personales. Sin embargo, el Anexo VII (página 87) trae el texto «medidas de seguridad correspondientes a la categoría de seguridad media, según el RD 311/2022 (elegir opción; por defecto, medio)». Lo he dejado como `pending_review`.

**Dificultad:** no puntuada (fits = no).

**Qué no está en los documentos:** fecha y hora de presentación, detalle de los medios personales y certificaciones concretas, y la simulación de fórmulas.

**Dudas para el supervisor:**
1. Clasificación: confirmar que es infraestructura y no software, y decidir la categoría del lote 3.
2. CPV 72267100-0 y partida 21701 frente al objeto real (equipos).
3. El PPT dice que el mantenimiento del lote 1 es «durante el año 2025» (página 2), pero en el apartado 2.1 dice «durante el año 2027» (página 4).
4. ENS: contradicción entre la cláusula 18.2 y el Anexo VII.

---

## Resumen

- Los tres borradores están escritos y validados (`válidos 1` en cada uno).
- **IHOBE (20825532):** encaja (software/ERP), pero importes, plazo, criterios y solvencia dependen de una Carátula que no está en los documentos. Quedan `not_available`. Dificultad indeterminada.
- **Galdakao (20972005):** no encaja (infraestructura, `servicio_tic_fuera_de_objeto`). Importes verificados. Contradicción con el XML en el presupuesto sin IVA (66.115,70 € frente a 33.057,85 €).
- **Parlamento Vasco (20997611):** no encaja (mantenimiento de equipos, `servicio_tic_fuera_de_objeto`). Lotes de hardware y voz, sin lotes de software de aplicaciones. Importes por lote verificados. Criterios verificados (100 puntos). Dudas sobre el CPV y el ENS.
