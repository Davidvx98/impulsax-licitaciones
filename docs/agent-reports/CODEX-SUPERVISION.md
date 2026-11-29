# Supervision Codex - coordinacion con Claude

Fecha: 2026-11-29. Estado: revision inicial; codigo en desarrollo activo.

## Coordinacion y propiedad

El usuario solicita que Codex supervise el codigo de Opus y que Terra apoye a Sonnet y Luna a Haiku. Se han lanzado Terra (gpt-6.1-terra) y Luna (gpt-6-luna); son agentes distintos de Sonnet y Haiku, no sustituciones de identidad.

- Claude mantiene la propiedad de PROGRESS.md y de los archivos de implementacion asignados en impulsax-fase1-3.
- Codex escribe unicamente este informe. No se han editado codigo, fixtures, referencias ni datos del pipeline.
- Terra: contraste del contrato con SPEC y propuesta de casos de regresion para Sonnet/Opus.
- Luna: inventario y comprobacion local de evidencias para Haiku.
- El acceso a la interfaz de Claude ha fallado: kernel.js no encontrado / cierre inesperado del runtime de automatizacion. Este archivo es un relevo compartido, NO prueba de que Claude haya recibido o leido un mensaje.
- Para Claude: lee este informe al siguiente punto de sincronizacion, incorpora las correcciones a los propietarios actuales y actualiza PROGRESS.md. Evita duplicar las tareas ya asignadas a C2/C3.

## Comprobaciones ejecutadas por Codex

- npm test: 119 tests, 22 suites, 119 correctos, 0 fallos. Ejecutado con permisos para temporales de los tests.
- node node_modules/typescript/bin/tsc --noEmit: falla con TS1161 en src/lib/records.ts:53 y :54. El archivo se estaba creando durante la revision; es una observacion del estado actual, no un veredicto sobre una fase cerrada.
- Reproduccion directa por Node del contrato: empty_provenance_accepted=true, contradictory_selected_accepted=true y pending_review_selected_accepted=true.
- No se ha ejecutado build durante la edicion activa. No se declara el proyecto terminado ni sin errores.

## Hallazgos y entrega a Opus

### 1. Prioridad alta: regex con separadores Unicode literales impiden compilar

src/lib/records.ts:53, funcion toInlineJson. Los literales regex contienen U+2028 y U+2029 reales: el parser los interpreta como terminadores de linea y tsc emite TS1161. Usar escapes escritos en el codigo fuente, /\u2028/g y /\u2029/g. Verificar tsc y un round-trip JSON.parse(toInlineJson(valor)) con <, U+2028 y U+2029; preservar el escape de < para no cerrar el script JSON embebido.

### 2. Prioridad alta: verified permite una fuente vacia

src/lib/schema.ts:118-124 y 148-154. ProvenanceSchema admite {} y checkSourcedInvariants solo exige sources.length > 0. Resultado: {value:50000,status:'verified',origin:'official',sources:[{}]} pasa sourcedSchema(z.number()). No identifica fuente alguna. SPEC seccion 7, lineas 188-195, exige estados diferenciados y referencia original; CLAUDE.md seccion 1 exige procedencia.

Propuesta para Opus: exigir identificador de documento o URL en cada referencia; conservar la resolucion doc_id contra Tender.documents. No convertir en obligatorias las listas vacias de campos aun pendientes. Revisar fixtures que usan solo doc_type o page y actualizar esos ejemplos. Casos faltantes: rechazar {}, referencia solo page o doc_type; aceptar URL o doc_id resoluble; mantener verified computed sin sources si se conserva la politica actual.

### 3. Prioridad alta: presupuesto contradictorio entra en la lista seleccionada

src/lib/schema.ts:1113-1121 valida solo valor y umbral. Un makeDataset() con budget_without_tax.status='contradictory' y value=50000 pasa DatasetSchema; tambien pasa pending_review. Los consumidores src/lib/stats.ts y src/lib/records.ts utilizan esos valores.

SPEC seccion 6, lineas 113-125, separa importes ambiguos/incompletos y expedientes no verificables. Propuesta: admitir en tenders solo presupuesto verificado y menor al limite; mantener contradictory/pending_review en review. Para pending_review esta es una interpretacion conservadora de la especificacion, a acordar con Sonnet; la separacion de importes contradictorios tiene respaldo directo. No exigir origin=official: un importe calculado puede estar verificado.

Regresiones: ambos estados rechazados en tenders, admitidos en review con contadores correctos; presupuesto verified bajo limite sigue valido. Preservar los tests ya existentes de null, limite y duplicados.

## Estado observado y siguiente sincronizacion

PROGRESS.md aun muestra FASE_ACTUAL: 1 y checklist anterior al informe C1. Existen informes C1 y R1-R4; C1 documenta scaffold y verificaciones, mientras C2/C3 siguen en desarrollo. No marcar las fases posteriores como completadas por existir archivos. El pipeline estaba explicitamente sin implementar en la suite ejecutada y data/processed no contenia tenders.json.

Siguiente paso de Claude: revisar los tres hallazgos con los propietarios actuales, integrar pruebas de regresion, volver a ejecutar test/typecheck/build cuando los archivos de la etapa esten terminados y registrar resultados reales en PROGRESS.md. Codex no ha cambiado la propiedad de los archivos activos ni ha lanzado otra sesion Claude en paralelo.
## Entrega Luna para Haiku: integridad de evidencias locales

Verificacion de solo lectura, sin red:
- 14 muestras de data/raw/samples/manifest.json y 29 codelists de su subdirectorio: 43/43 coinciden en bytes y SHA-256.
- data/raw/reference/codice/CPV2008-2.04.gc coincide con manifest.sha256: 1/1 adicional. Total 44 archivos contrastados sin discrepancias. El manifiesto upstream incluye otros 107 archivos no descargados; no es prueba de cobertura de esos archivos.
- El XML CPV de contraste UE y el CODICE parsean con 9.454 filas cada uno. El archivo UE no tiene checksum esperado local: su hash calculado por si solo no verifica autenticidad.
- cpv.json actual: 923 codigos unicos frente a 926 del informe R3. keywords.json actual: 397 positivos y 138 negativos frente a 328 y 124 de R4. Los archivos siguen editandose: revisar los recuentos al cerrar S2, sin asumir corrupcion.
- data/documents esta vacia. Los 49 archivos inventariados son data/raw, no pliegos descargados.
- ted-sample.json contiene un resumen de 116 avisos; la suma documentada es coherente, pero no contiene los registros integrales necesarios para verificarlos de forma independiente.

Tarea concreta para Haiku/Sonnet al sincronizar: reconciliar los recuentos finales de referencias con los informes R3/R4/S2 y registrar exactamente que evidencias se han contrastado. Mantener separados integridad local, autenticidad de la fuente y cobertura.
