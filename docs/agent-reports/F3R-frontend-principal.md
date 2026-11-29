# F3-R · Revisión del frontend con datos reales (agente principal, Opus)

Fecha: 2026-11-29, de 22:35 a 23:05. Sustituye a la F3-R delegada, que se cortó sin informe y sin tocar `src/`.

## Método

- La web se compila con `npm run build` y se sirve con `astro preview` en `127.0.0.1:4329`.
- Se controla Chrome headless por el protocolo DevTools con `scratchpad/cdp.mjs`, un script temporal fuera del repositorio. Con él se hacen capturas, se lee la consola y se ejecutan scripts de interacción en la página real.
- Las comprobaciones son contra SPEC §11 (web) y §12 (metodología), con los datos reales del 24/11/2026.

## Resultados de las comprobaciones (SPEC §17)

| Comprobación | Resultado |
|---|---|
| Consola del navegador | 0 mensajes en todas las cargas: escritorio y móvil, fichas plegadas y desplegadas, y después de todos los filtros. La única excepción es un aviso de Chrome al meter «28181,76» en un `input type=number`, que se provocó a propósito. |
| Las 8 ordenaciones | Correctas con los datos reales: la de menor dificultad pone 5,1 antes que 6,2; mayor presupuesto, 28.820,96 antes que 28.181,76; cierre más próximo, 09/12 antes que 11/12; el orden alfabético y la duración (18 meses antes que 24) también. Las dos inversas dan el orden contrario. |
| Los 13 filtros y la búsqueda | Se probaron todas las opciones de los 11 desplegables. Las opciones con 0 resultados muestran el aviso «Ninguna licitación coincide». En presupuesto mínimo y máximo: 28.500 o más deja solo clubs, 28.500 o menos solo Reus y 30.000 o más ninguna. En fechas de cierre, desde el 10/12 deja solo clubs, hasta el 10/12 solo Reus y el 09/12 exacto solo Reus. Búsquedas: «reus», «CONMIX», «300/2026», «cultura turismo», «xatbot», «AJUNTAMENT» y una cadena inexistente. El ámbito de búsqueda funciona: «Reus» solo en órgano lo encuentra y solo en título no. «Limpiar filtros» lo restablece todo. |
| Responsive | Sin desplazamiento horizontal a 320, 360, 390, 600, 820, 1024 y 1440 px con **todas** las fichas y la metodología desplegadas (se mide `scrollWidth`). En móvil, los filtros se pliegan y los datos clave van en dos columnas. |
| Ficha resumida (14 elementos) | Están los 14: título, expediente, órgano, categorías, presupuesto sin IVA y con IVA, duración, fecha y hora de cierre, tiempo restante (calculado en el navegador), dificultad global de 1 a 10 con su indicador, resumen, enlace oficial y botón para desplegar. |
| Ficha desplegada (9 secciones) | Están las 9, en el orden de SPEC §11, en las 5 fichas. El baremo muestra las barras precio / técnica / mejoras / otros con puntos y porcentajes, la tabla de criterios y la suma frente al total. La fórmula se muestra literal (`Y = M x X/K`, `P = Pmax × Omin/Of`…) con sus variables. |
| Enlaces `#page=N` | Cada fuente es una etiqueta «PCAP p. 37» que enlaza al PDF oficial en su página. Las citas literales están en «Ver citas». |
| Metodología y cobertura (14 indicadores) | Están todos, con el aviso «Cobertura incompleta» (no se declara cobertura total). |
| Dato oficial y valoración de IA | Marcas «Generado por IA» y «Calculado» en resúmenes, clasificación y dificultad, más la leyenda. |

## Correcciones aplicadas

1. **Solo tema claro (D-012).** Con el sistema en modo oscuro, la web salía oscura, en contra de SPEC §11 (fondo gris claro y fichas blancas). Se quitó el tema oscuro automático de `tokens.css` y `BaseLayout.astro`.
2. **Etiquetas de fuente.** Decían «PCAPp. 35» porque Astro comprimía el espacio. Ahora dicen «PCAP p. 35».
3. **Densidad.** Las citas literales van plegadas en «Ver las N citas literales y su ubicación» (`SourceList.astro`), junto a las etiquetas, que siguen a la vista y enlazan a la página. La ficha desplegada de clubs pasa de 16.354 a unos 12.500 px.
4. **Hora sin segundos.** «23:59:00 h» pasa a «23:59 h» con `formatClockTime` en `time-core.ts`.
5. **Título.** Si el título oficial tiene 220 caracteres o menos, se usa como encabezado y no se repite debajo truncado.
6. **Posibles requisitos excluyentes.** En la ficha resumida se pliegan (recuento y «ver lista»), con un enlace a la sección 7 que despliega la ficha. Van en ámbar en vez de rojo, porque son posibles y no un veredicto.
7. **Baremo.** Ya no se repite la numeración cuando el pliego numera sus criterios («2.1 2.1.1» pasa a «2.1.1»).
8. **Baja temeraria.** No se muestra el panel «Explicación normativa (IA)» cuando está vacío.
9. Se quitó **`content-visibility: auto`**: dejaba en blanco las fichas fuera de pantalla al capturar o imprimir.
10. **Desbordamientos en móvil.** Las rejillas pasan a `minmax(0, 1fr)` (`.docs`, `.dsec__body`, `.fields` y las tablas en bloque) y se permite partir los nombres de PDF, las notas con URL y el detalle de los checks. La tabla de lotes solo tiene ancho mínimo en pantallas anchas.
11. **Cabecera.** Fecha corta (24/11/2026) con el día de la semana debajo. La leyenda del filtro de dificultad cabe en una línea.
12. **Baremo con total no verificado.** Si el total de puntos está pendiente de revisión, el pie ya no dice «Coincide con el total del pliego», sino que coincide con el total indicado, que no está verificado.

## Correcciones de datos derivadas (pipeline)

- **`documents_analyzed`** usaba otro ámbito que `documents_downloaded` (11 frente a 61). Ahora `countAnalyzedDocuments` cuenta los documentos leídos por análisis válidos de todos los expedientes descargados: 55 de 61. Tiene test.
- Hallazgos de la auditoría F10, corregidos en `scraper/export.ts` con tests:
  - el check de encaje refleja el veredicto confirmado al leer los pliegos;
  - el check de hash solo aparece si hay hashes que comparar, y los documentos sin hash lo indican en una nota;
  - un PPT idéntico al PCAP no cuenta como PPT;
  - un cierre anterior a la publicación pasa a `pending_review` con una nota;
  - el nuevo check «datos clave sin pendientes ni contradictorios» impide `fully_verified`;
  - el contrato mixto se indica en la etiqueta («Suministros (contrato mixto)»), leyendo `MixContractIndicator`.
- **P-004.** Un expediente con un solo lote sin importe toma el importe del expediente. Los dos de Galicia pasan a `presupuesto_superior`. Se aplicó con el nuevo `scrape --offline`, que repite la extracción desde la caché sin ninguna petición: los mismos 23.225 registros y solo 2 expedientes cambian de apartado.

## Estado final

- `npm run build`: 1 página.
- `astro check`: 0 errores, 0 avisos y 0 sugerencias.
- `tsc --noEmit`: limpio.
- `npm test`: 243 de 243.
- `audit` (run 132): 13 de 13 en OK, con 16 de 16 enlaces. Export: run 131.
- Datos: 2 seleccionadas (Reus `fully_verified`; clubs `partially_verified` porque el total de 100 puntos se deduce de 35 + 65 y no está escrito en el pliego), 3 en revisión, 36 excluidas y 790 descartes del filtro.
