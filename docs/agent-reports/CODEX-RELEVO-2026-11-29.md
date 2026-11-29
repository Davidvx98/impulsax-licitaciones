# Relevo de supervisión para Impulsax

## Estado vigente · 20:44 (Madrid)

El pipeline real del 24/11 terminó con código 0. La base SQLite registra el proceso completo como ejecución 119, la exportación como 124 y la auditoría como 125. Los datos publicados contienen dos seleccionadas y cinco en revisión. La auditoría guardada tiene 13 comprobaciones correctas, incluidos 18 de 18 enlaces. En ambas seleccionadas el JSON exportado identifica el resumen, el presupuesto sin IVA, la fórmula y el cierre como verificados. La suma de puntos coincide con el total declarado de 100 en ambas. La validación documental independiente de la fase 10 sigue a cargo de Claude/Sonnet.

Los tres hallazgos de la primera supervisión están corregidos en la versión de la tarde. También hay tratamiento del día de cierre sin hora en la web, con pruebas para antes, durante y después de ese día. Los resultados y líneas de las 13:55 que se conservan más abajo son históricos.

**Cambio de auditoría.** El cruce usa la referencia Atom de cada expediente. Si una línea base antigua solo tiene feed, expediente y órgano, exige que esa combinación sea inequívoca. Requiere un destino para todos los expedientes, comprueba los descartes por falta de señal TIC y compara los descartes por importe cuando coinciden los límites de las dos fuentes. Los casos incompatibles se señalan para revisión. Las 52 entradas del control del día pasan la comprobación. La pertinencia de los motivos semánticos requiere contrastar el objeto del contrato.

**Build independiente.** La compilación estática en un directorio temporal produjo una página. El HTML contiene dos fichas principales, cinco en revisión y 96 destinos distintos de enlaces con fragmento `#page=`. Se verificaron en la salida ambos números de expediente, el apartado de metodología y los bloques de objeto e importe. El recuento de fragmentos comprueba que se generan los enlaces. El control de página del analizador se refiere a los textos extraídos de los documentos.

**Efecto observado al probar.** La primera ejecución de la suite activó el pipeline real desde un test heredado del scaffold. Se regeneraron los archivos de datos y se comprobaron los enlaces. El resultado publicado conserva las dos seleccionadas y las cinco en revisión. El test corregido consulta la ayuda del pipeline y verifica el orden anunciado. Tras la corrección pasaron 236/236 tests en 1,6 s. El chequeo de TypeScript y Astro dio cero errores y cero avisos en 83 archivos.

### Registro incremental de revisión

**Citas de pliegos, 20:46.** La comprobación admitía indicar una página vecina aunque toda la cita estuviera en una sola página. Ahora solo se aceptan ambas páginas cuando el texto realmente atraviesa el salto. Se probaron una cita íntegra en la segunda página, una repartida entre dos páginas y una vacía. Con la regla corregida, la lectura de los textos locales y la revalidación de los 16 análisis definitivos dio 16 válidos. La suite completa pasó sus 236 pruebas y TypeScript/Astro terminó sin diagnósticos.

| Archivo | SHA-256 de la versión revisada | Alcance |
|---|---|---|
| `scraper/audit.ts` | `45df11940f9467c980e7965c89cec6fbad8598ec8b36ca6b866b565906c492ce` | Lectura del módulo y revisión detallada del cruce con el control independiente. Ejecución 125 sobre los datos reales. |
| `tests/scraper/audit-baseline.test.ts` | `5b7c0ec189a67c596fdeda92036b6135c955ce5fc7db846bde64bd2199714fc8` | Identidades que colisionan, motivos de descarte incompatibles, límites distintos, expedientes sin destino y base antigua. |
| `tests/lib/main.test.ts` | `1a08f16d093918c952774a202f189cf296eee20fae6b82af18e3369ccb488b43` | Lectura de todos los tests de CLI y eliminación de la ejecución involuntaria del pipeline. |
| `analyzer/analysis/analyze.ts` | `586c02cacba8f8d45a16ed81eaf55535f875639babaa4f4a8ebdea8039e908f7` | `findQuote` y validación de la página citada en `validateAnalysis`. |
| `tests/scraper/pipeline.test.ts` | `6b952b542d99d2936c2fa1121e4163a41740e45c12b39ac47bd9288cdf9e9939` | Casos de regresión de búsqueda de citas y saltos de página. |

En la siguiente pasada se puede comparar cada huella con `Get-FileHash -Algorithm SHA256 -LiteralPath <archivo>`. Si coincide y las dependencias o los requisitos relevantes siguen iguales, reutilizar la revisión en el alcance indicado. Para el frontend, recoger primero el informe de F3-R. Para la fase 10, queda contrastar las fuentes documentales y cerrar el informe de calidad.

Desde la raíz del proyecto, este comando de PowerShell muestra únicamente archivos nuevos para este registro o cuyo contenido cambió. La columna «Alcance» de la tabla sigue indicando qué parte de cada archivo se revisó.

```powershell
$vistos = @{}
Get-Content docs/agent-reports/CODEX-RELEVO-2026-11-29.md | ForEach-Object {
  if ($_ -match '^\| `([^`]+)` \| `([0-9a-f]{64})` \|') { $vistos[$Matches[1]] = $Matches[2] }
}
Get-ChildItem scraper,analyzer,src,tests -Recurse -File -Include *.ts,*.py,*.astro,*.css | ForEach-Object {
  $ruta = (Resolve-Path -Relative -LiteralPath $_.FullName).Substring(2).Replace('\','/')
  if (!$vistos.ContainsKey($ruta)) { "Sin registrar  $ruta" }
  elseif ((Get-FileHash -LiteralPath $_.FullName).Hash -ne $vistos[$ruta]) { "Modificado     $ruta" }
}
```

## Historial de la primera revisión

Esta entrada complementa `PROGRESS.md`. Claude mantiene la checklist general y recoge estos resultados en su siguiente sincronización. El reparto acordado y su acuse de recibo están en [CLAUDE-COORDINACION.md](CLAUDE-COORDINACION.md).

## Supervisión de la web

Comprobación local de las 13:55 (Madrid) con el código en desarrollo de C3 y K2.

| Comprobación | Resultado |
|---|---|
| TypeScript, `node node_modules/typescript/bin/tsc --noEmit` | TS1161 en `src/lib/records.ts:53` y en la siguiente línea de diagnóstico. Los separadores Unicode literales seguían impidiendo compilar. Propietario C3. |
| Contrato de selección, con `DatasetSchema.safeParse(makeDataset())` y cambio aislado del presupuesto de prueba | El validador aún admitía tanto un presupuesto contradictorio como uno pendiente en la lista principal. Con presupuesto oficial verificado admitía `sources: [{}]`. Claude ha aceptado los hallazgos y ha asignado la corrección a K2. |
| Motor de filtros, `applyFilters` de `src/scripts/filter-core.ts` | Con tres registros sintéticos en memoria, las ocho ordenaciones, los trece criterios de búsqueda y filtrado de SPEC §11 y la combinación de categoría y estado devolvieron las claves esperadas. Se incluyeron búsqueda sin tildes, empate de dificultad con desempate por cierre, importes desconocidos y límites inclusivos. La prueba cubre la lógica pura. La interacción en navegador queda para V2. |

**Hallazgo para C3/V2.** Una ficha con fecha límite conocida y sin hora se clasifica como «Sin fecha de cierre». Para reproducirlo, partir de `makeDataset()` en `tests/lib/helpers.ts`, fijar `deadline.date` a un valor verificado con fuente y dejar `deadline_iso.value` en `null`. El dataset valida y `deadlineState` devuelve `sin_fecha`. La ficha ya muestra correctamente el día y «hora no disponible» en su cabecera, pero el contador y el detalle vuelven a afirmar que falta la fecha (`TenderCard.astro:66,163,293,308`, `filter-core.ts:84,236`). Para la prueba de aceptación, conservar el día en el filtro de fechas y distinguir el caso «hora de cierre desconocida» del caso «sin fecha de cierre». El contador debe evitar calcular una hora supuesta.

En la revisión previa pasaron los 119 tests entonces existentes. Ese resultado corresponde a C1. El cierre de C3 y K2 requiere repetir las pruebas con sus cambios, incluido el fixture que tiene un presupuesto pendiente.

## Contraste con los ficheros de S1

Codex recontó los tres intermedios `e643.jsonl`, `e1044.jsonl` y `e1143.jsonl` de S1. Para reproducir el recuento, agrupar filas con `id` por ese identificador, conservar la de mayor `updated` y filtrar los elementos de `vni` a `DOC_CN` con fecha. Tomar como fecha inicial la mínima de los medios cuyo nombre contiene «perfil» y, si faltan, la mínima de cualquier medio. Contar como rectificación una fecha 24/11 posterior a esa inicial. El resultado contrasta los intermedios de S1 con su documentación. Luna hace la lectura independiente de los XML originales.

| Recuento del 24/11/2026 | PLACSP 643 | Agregadas 1044 | Menores 1143 |
|---|---:|---:|---:|
| Publicación inicial en perfil | 414 | 161 | 14 |
| Algún anuncio de licitación con esa fecha | 476 | 339 | 18 |
| Rectificaciones de una publicación anterior | 62 | 176 | 4 |

Dos expedientes de 1044 explican la diferencia entre 339 anuncios y la suma de 161 iniciales y 176 rectificaciones. En `A/SUM-034878/2026` y `A/SUM-022251/2026`, el DOUE publicó el día 24 y el perfil el 25. Bajo la regla de SOURCES §12.2, ambos pertenecen al día 25. El filtro de importe o temática todavía no interviene en estos recuentos.
