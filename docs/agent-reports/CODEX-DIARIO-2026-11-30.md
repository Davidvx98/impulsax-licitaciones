# Relevo del scraping diario · 30 de noviembre de 2026

## Extracción y publicación local

Se ejecutó el proceso diario con presupuesto sin IVA inferior a 70.000 €. Las fuentes de PLACSP 643, 1044 y 1143 terminaron con estado `ok` para cada día. Los recuentos proceden de `data/processed/<fecha>/scrape-audit.json` y de las colas de clasificación correspondientes.

| Fecha de publicación | Candidatas del filtro amplio | Para revisión del filtro | Descartes del filtro | Resultado |
|---|---:|---:|---:|---|
| 25/11 | 35 | 13 | 731 | 48 pendientes de juicio semántico |
| 26/11 | 33 | 13 | 781 | 46 pendientes de juicio semántico |
| 27/11 | 32 | 21 | 790 | 53 pendientes de juicio semántico |
| 28/11 | 0 | 0 | 33 | Auditado. 12 comprobaciones superadas y un aviso por falta de línea base independiente |

El acumulado local conserva el 24/11 y el 29/11 e incorpora el 28/11. Contiene dos expedientes seleccionados y cuatro en revisión. El reintento de las tres colas pendientes acabó con código 1. El CLI de Claude indicó que la cuota de cinco horas se restablecería a las 03:30, hora de Madrid. La consulta de solo lectura a GitHub a las 02:07 devolvió cero ejecuciones del workflow diario.

## Trabajo listo para la siguiente pasada

- Se adelantó la descarga de originales de cuatro expedientes en estado pendiente. El día 25 corresponden a los portales de turismo (`placsp-643-21008711`) y la aplicación cultural Val Miñor (`placsp-643-21009095`). El 26 corresponde al CRM de San Sebastián Turismo (`placsp-1044-20840777`) y el 27 al mantenimiento de aplicaciones de la AVPD (`placsp-1044-20849698`).
- Se verificaron los SHA-256 de los 18 archivos locales. Los siete con `DocumentHash` también coincidieron con el XML. El extractor dejó texto de 15 documentos y tres sin extracción. Hay pliego técnico y administrativo descargados para los cuatro expedientes.
- Con la cuota disponible, ejecutar `pnpm run daily --max-budget=70000 --max-dates=3` desde la raíz. En este equipo se usó el ejecutable de la extensión de Claude Code mediante `CLAUDE_BIN`. El flujo valida los juicios y analiza los pliegos antes de exportar y auditar cada fecha. Verificar después `daily-status.json` y las fechas efectivamente incorporadas al acumulado.
- La decisión D-022 mantiene una ventana automática de diez días. Una fecha más antigua se puede recuperar por `--date=AAAA-MM-DD`. La consulta local y la ejecución de GitHub son independientes.

## Criterios de revisión

Terra 6.1 revisó la aceptación por auditoría y la fusión diaria. Una reexportación incompleta de un día publicado conserva el último acumulado válido y el proceso informa de qué fecha impide actualizarlo. Se probó la recuperación cuando la auditoría vuelve a ser válida. En el acumulado real, los hashes del 24, 28 y 29/11 coinciden con sus respectivas auditorías y repetir la fusión dejó el archivo idéntico.

Codex revisó la planificación y el estado de la cabecera. Un día aplazado por tiempo queda registrado. Se rechaza procesar hoy o una fecha futura mediante el comando diario. Recuperar días antiguos respeta la fecha y los recuentos de la última novedad visible. Cada resultado de GitHub distingue las fechas que realmente se intentaron de las que solo constan en el diagnóstico.

Luna 6 revisó la compatibilidad de los diagnósticos de documentos. En la revisión de los enlaces del pliego se comprobó que un PDF y un archivo de otro formato con el mismo nombre base son documentos distintos, que dos archivos homónimos no permiten elegir un enlace y que examinar solo parte de los enlaces de una ficha no basta para afirmar que un documento está ausente.

Si se fuerza el reprocesamiento de un día antes aceptado y este falla **antes** de exportar, su auditoría anterior puede seguir siendo válida. Para repetir específicamente ese intento se debe indicar la fecha. D-022 mantiene la regla de mostrar en el acumulado la versión más reciente de un expediente que aparece en varios días, incluidas las rectificaciones.

## Verificación y archivos revisados

Se regeneraron las fichas del 24 y el 29. Cinco incidencias de documentos con metadatos históricos incompletos indican ahora que la ficha no permite identificar el archivo por su nombre. La auditoría del 24 pasó 13/13 y las del 28 y el 29 pasaron 12/13 con el aviso de línea base. Las tres tuvieron cero errores. Pasaron las 289 pruebas, la comprobación de tipos y la compilación de Astro. Los cambios de esta pasada están en el directorio local.

Huellas SHA-256 del contenido UTF-8 con saltos de línea LF. En la próxima pasada se puede comparar la huella antes de repetir la revisión del mismo archivo.

| Archivo | SHA-256 |
|---|---|
| `scraper/daily/core.ts` | `d9227efc0d7658619ef425fafe7e321edee10765403c08939ea4da31352c201d` |
| `scraper/daily/datasets.ts` | `1b1ef0634447911c6b33eef72a4cb086f5b44f8d3a25d93a6de465cc2fde010a` |
| `scraper/daily/run.ts` | `a4d2cc22382aebb46f0a05ec759cfea5111ce76cef255ffd8d70e3d88c453c1e` |
| `scraper/documents.ts` | `d8bf4cf367889ec08273af1207d302f72ac392428bd6fa2ca5ff56178ad50c50` |
| `scraper/export.ts` | `1eb9ab2a65514e2f6a511a2170b335fb2fa0e94b64be541737888b46ac6f8c9a` |
| `tests/scraper/daily.test.ts` | `edc17f84f3e01f39852ca15a50c61c7f6e2172913b610b32b1f32382d0ffd76d` |
| `tests/scraper/daily-history.test.ts` | `0c551c0db4833f6bfccbcd8b145d2762d5523b135c99ad82b35de4e97575c3e0` |
| `tests/scraper/pipeline.test.ts` | `bc921727d862ffea38e93bfde98256a2be55f1888c5c59be0215cc29fddf1cfb` |
