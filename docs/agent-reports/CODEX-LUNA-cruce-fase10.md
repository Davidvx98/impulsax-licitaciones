# CODEX-LUNA — comprobación del cruce para Fase 10

Fecha: 2026-11-29. Solo lectura; no ejecuté pipeline ni tests, ni cambié datos o código. Contrasté los JSON que ya estaban publicados al iniciar esta revisión. `PROGRESS.md` fue modificado a las 20:45; su nota de estado sigue fechada 20:18 y el siguiente paso ya registra los runs 119/124/125. Uso el estado actual del disco.

## Recuentos publicados

Los cuatro valores consultados se reproducen en estos archivos:

| Cifra | Archivo y campo | Recuento | Qué representa |
|---|---|---:|---|
| 2 | `data/processed/2026-11-24/tenders.json` → `tenders.length` | 2 | Seleccionadas al exportar. |
| 5 | El mismo JSON → `review.length` | 5 | Expedientes en revisión tras exportar. |
| 36 | `data/processed/2026-11-24/discarded.json` → `semantic_exclusions.length` | 36 | Exclusiones semánticas de la etapa classify/analyze. 24 están etiquetadas `revisión semántica (classify)` y 12 `lectura de pliegos (analyze)`. |
| 788 | `data/processed/2026-11-24/discarded.json` → `filter_discards.length`; coincide con `scrape-discarded.json` → `items.length` | 788 | Descartes del filtro amplio, antes de la clasificación semántica. |

No son cuatro categorías del mismo paso: **2 + 5 + 36 = 43** resultados de clasificación/análisis; los otros **788** son una etapa anterior y separada. En la extracción, `scrape-candidates.json` tiene 24, `scrape-review.json` 19 y `scrape-discarded.json` 788 (24 + 19 + 788 = 831). El clasificador recibió 43 expedientes y su salida registra `selected: 4`, `excluded: 24`, `uncertain: 15`; esos 4 `selected` intermedios no equivalen a los 2 publicados por `export`.

El resumen del scrape atribuye los 788 descartes a: 709 `sin_senal_tic`, 40 `presupuesto_superior`, 38 `solo_cpv_exclusion`, 1 `anulada`. Las 36 exclusiones semánticas se reparten por razón en 7 objeto no tecnológico, 8 hardware, 15 licencias/suscripciones, 5 soporte informático fuera del encaje estricto y 1 telecomunicaciones/redes.

`quality-checks.json` es el run **125**, generado 2026-11-29 19:44:12Z (20:44 Madrid): 13/13 comprobaciones pasan; el check de enlaces informa 18/18 GET correctos. El check `falsos_negativos` pasa con `items: []` y declara una línea base de 52, de los cuales 28 quedan bajo el umbral según `bajo_umbral`.

## Cruce de los 52 registros de la línea base

Volví a unir `CODEX-LUNA-baseline-2026-11-24.json` con `scrape-candidates.json`, `scrape-review.json`, `scrape-discarded.json`, `tenders.json` y `discarded.json`. Agrupación de la línea base: 33 feed 643, 17 feed 1044 y 2 feed 1143. La clave primaria que implementa `scraper/audit.ts` es el par **(feed, entry_id)**, donde `entry_id` se contrasta con `referencia` de Luna. Si una fila antigua carece de `referencia`, usa **(feed, ContractFolderID normalizado, órgano normalizado)**. Para el chequeo directo desde los artefactos usé el `referencia` Atom de Luna para encontrar la entrada y comprobé su `key` `placsp-{feed}-{id}` en los JSON de etapa.

| Destino del baseline | Registros | Observación |
|---|---:|---|
| `scrape-candidates` | 24 | Los 24 tienen `bajo_umbral: true`. |
| `scrape-review` | 6 | Cuatro tienen `bajo_umbral: true`; dos son `20997798` y `20997799`, con presupuesto de proyecto superior al límite y el único lote sin importe XML, correctamente conservados con flag `unverifiable`. |
| `scrape-discarded` | 22 | Los 22 están registrados como `presupuesto_superior`; ninguno tiene `bajo_umbral: true`. |
| Sin destino | **0** | 52/52 tienen una ubicación en los JSON de publicación. |

El destino final refina el cruce de 52 así: 2 seleccionados (Reus `placsp-1044-20997668` y clubs de lectura `placsp-643-21009879`); 3 del baseline en `review` (`placsp-1044-20997798`, `placsp-1044-20997799`, `placsp-1143-21000568`); 25 en exclusión semántica; y los mismos 22 descartes de presupuesto. Suma: **2 + 3 + 25 + 22 = 52**. Los otros dos elementos de `review` son IHOBE `placsp-1044-20825532` y canal de denuncias `placsp-1143-21021735`, fuera de la línea base. De las 36 exclusiones semánticas, 11 tampoco pertenecen al baseline.

Reproducción de los recuentos y del join (Node local; no invoca el pipeline ni escribe archivos):

```powershell
node -e "import('node:fs').then(({readFileSync})=>{const r=p=>JSON.parse(readFileSync(p,'utf8'));const d='data/processed/2026-11-24/';const b=r('docs/agent-reports/CODEX-LUNA-baseline-2026-11-24.json').universe;const s=n=>r(d+n);const t=s('tenders.json'),x=s('discarded.json'),c=s('scrape-candidates.json').items,v=s('scrape-review.json').items,z=s('scrape-discarded.json').items;const k=q=>'placsp-'+q.feed+'-'+new URL(q.referencia).pathname.split('/').filter(Boolean).at(-1);const ids=new Set(b.map(k));const count=a=>a.filter(q=>ids.has(q.key??q.basic?.id)).length;console.log({baseline:b.length,under:b.filter(q=>q.bajo_umbral).length,candidates:count(c),scrapeReview:count(v),scrapeDiscarded:count(z),selected:count(t.tenders),finalReview:count(t.review),semantic:count(x.semantic_exclusions),filterDiscards:count(x.filter_discards),unmatched:b.filter(q=>![...c,...v,...z].some(y=>y.key===k(q))).length})})"
```

Código de contraste: `scraper/audit.ts:120-142` define `baselineIssues`; `scraper/audit.ts:286-306` construye destinos e informa el check. Las pruebas unitarias están en `tests/scraper/audit-baseline.test.ts:1-27`: cubren identidad por Atom ID, ausencias, ambigüedad, motivos `sin_senal_tic`/`solo_cpv_exclusion`/presupuesto, límite comparable y fallback antiguo. No las ejecuté.

## Qué significa el “0 falsos negativos” y qué no cubre

El check no afirma que los 52 estén seleccionados. Comprueba que cada fila del baseline tenga exactamente un destino y que ciertos descartes del filtro concuerden con la señal y el presupuesto: rechaza `sin_senal_tic`, `solo_cpv_exclusion`, y `presupuesto_superior` cuando el baseline dice bajo umbral con el mismo límite. En este caso pasan porque 22 están descartados por presupuesto y todos están sobre el límite; los otros 30 tienen destino de candidato o revisión. Una exclusión semántica se acepta como destino trazable, igual que un expediente seleccionado/en revisión. Por eso “0 falsos negativos” significa **cero filas del baseline sin destino o con alguno de los descartes considerados incompatibles**, no “cero expedientes de la línea base excluidos del producto”.

El check automatizado no determina si la línea base de 52 es exhaustiva; no vuelve a buscar anuncios que el baseline no detectó ni verifica semánticamente todos los 788 descartes. Tampoco audita las 36 razones de exclusión contra cada pliego: contar el registro y admitirlo como destino no demuestra que la decisión de encaje sea correcta. El contraste XML campo a campo del audit cubre 7 de 7 expedientes del dataset final (2 seleccionados + 5 en revisión), no los 43 preclasificados, las 36 exclusiones ni los 788 descartes. El chequeo de IDs duplicados del dataset final tampoco es un recuento de duplicados en los 788.

La cobertura del propio baseline hereda su método de señales y sus límites: feeds 643/1044/1143, CPV de referencia o palabras positivas en título/lote; no es una revisión exhaustiva de todos los anuncios ni acredita por sí sola pertinencia legal o comercial. Además, 1044 no aporta presupuesto/CPV por lote en XML. La parte 1044 `unverifiable` queda en revisión, no resuelta por el check de falsos negativos.

## Checklist

Autorizo dar por completada **solo la subcomprobación concreta** “cruce de los 52 expedientes del baseline contra los JSON de salida, con clave trazable y destino único: 0 sin destino y 0 descartes incompatibles”. No autorizo inferir de ella que se revisaron exhaustivamente los 788 descartes ni marcar por este informe T-17.1, T-17.2, T-17.5 o toda la Fase 10. En el `PROGRESS.md` actual T-17.3 ya figura `[x]`; el alcance que pude reproducir respalda el cruce de falsos negativos de la línea base, pero no una lectura manual de los 788 registros.
