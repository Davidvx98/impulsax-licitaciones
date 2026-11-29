# K5 · Verificación de la revisión semántica · 2026-11-24

Agente: K5 (supervisor, Sonnet 5.5). Modelo registrado en los juicios: `claude-sonnet-5-5`. Revisor: `verified`.
Trabajo sin conexión. Cada uno de los 43 borradores se contrastó con el registro oficial completo (`scrape-candidates.json` y `scrape-review.json`: título, lotes, CPV, criterios, nombres de documentos). `data/documents` está vacío, así que no se leyó ningún pliego.

Archivos escritos: `data/processed/2026-11-24/ai/classification/<key>.json` (43) y este informe. Los borradores no se tocaron.

## 1. Recuento final frente al borrador

| fits | Borrador | Verificado |
|---|---|---|
| yes | 6 | 4 |
| uncertain | 13 | 15 |
| no | 24 | 24 |
| **Total** | 43 | 43 |

Motivo de exclusión (`no`): sin cambios respecto al borrador: hardware 7, licencias_sin_servicios 9, no_tic 6, telecom 1, servicio_tic_fuera_de_objeto 1.

Los 24 `no` se revisaron uno a uno buscando falsos negativos y se mantienen todos. Los contraejemplos buscados (licencias con implantación o desarrollo, «mantenimiento de equipos y aplicaciones» con software) no aparecen en los datos oficiales de ninguno. Los cuatro casos más fronterizos siguen en `no`:
- Autodesk AEC (placsp-643-21009461): tres licencias con soporte para su instalación. Es soporte del producto, no implantación.
- Equipos con AutoCAD LT (placsp-643-21009380): el lote 4 de licencia es de 1.500 € sobre 15.185,56 €.
- Contadores de agua (placsp-643-20934686): los lotes oficiales son contadores, módulos NB-IoT, pilas y conectividad. No hay plataforma de software.
- CA-PLEX (placsp-1044-20997613): solo renovación de soporte y mantenimiento de 10 licencias perpetuas.

## 2. Cambios respecto al borrador

| key | Borrador | Verificado | Motivo y dato oficial |
|---|---|---|---|
| placsp-1044-20997799 | yes (software, mantenimiento) | uncertain | Título: «soporte de segundo nivel de las aplicaciones informáticas». CPV 72416000 (proveedores de servicio de aplicaciones). No distingue mantenimiento correctivo o evolutivo de software de soporte operativo a usuarios, y `documents` está vacío. El borrador afirmaba «soporte correctivo» sin respaldo oficial. |
| placsp-643-21009401 | yes (software, saas_integraciones; erp) | uncertain (software, saas_integraciones; sin subcategorías) | Título: «suministro en modalidad SAAS … y servicio de mantenimiento». Es suscripción más mantenimiento sin implantación ni integración explícitas, igual que GLPI SaaS (placsp-1044-20997641), que el borrador dejó en `uncertain`. Los criterios del XML hablan de resolución de incidencias y organización del soporte. Se quita `erp`: es una aplicación de RRHH y nóminas y ningún dato oficial la presenta como ERP. |
| placsp-643-21008927 | uncertain (rationale con «mezcla de software y hardware») | uncertain (rationale corregido, más evidencia del lote 1) | Los dos lotes oficiales son mantenimiento de software: lote 1 «Mantenimiento del sistema de firma electrónica biométrica VIDsigner» y lote 2 «Mantenimiento de la aplicación de control de presencia Evalos 8» (CPV 72267000). Solo el título menciona las tabletas. Sigue en `uncertain` porque no consta si es mantenimiento correctivo o evolutivo o soporte del fabricante. |

Los otros 40 expedientes quedan con `changes: "Sin cambios"`. Se comprobó que sus categorías y subcategorías están respaldadas por el objeto. Los 4 `yes` restantes:
- placsp-1044-20825532: Dynamics 365 Business Central, con «desarrollos evolutivos» en el título.
- placsp-1044-20997668: digitalización con IA y chatbot con «IA Generativa».
- placsp-1044-20997798: evolución, mantenimiento y soporte del sistema de gestión de toponimia.
- placsp-643-20867653: mantenimiento y soporte de EUROCOP, con CPV 72267000, 72230000 y 72261000 (mantenimiento y desarrollo de software).

## 3. Expedientes que más conviene confirmar al leer el pliego

Los de mayor probabilidad de acabar en `yes`:
1. placsp-1143-21021735 (canal de denuncias): el CPV 72263000 es implantación de software, pero el presupuesto de 225 € es anómalo y el objeto puede ser asesoramiento jurídico.
2. placsp-643-21009612 (territorio inteligente TIPS): el lote 5 «Plataforma Municipal de Gestión Urbana» (CPV 72263000, 96.038,57 €) es software. Los lotes 1 a 4 son hardware. Conviene ver si el lote 5 se adjudica por separado.
3. placsp-643-21008927 (control de presencia Evalos 8 y VIDsigner): mantenimiento de software. Comprobar si es correctivo o evolutivo.
4. placsp-1044-20997799 (soporte de segundo nivel sanitario) y placsp-643-21009401 (A3NNUVA SaaS): ver arriba.
5. placsp-1044-20997641 (GLPI SaaS) y placsp-643-21009809 (DocuWare más bolsa de horas): ver el alcance de la parte de servicios.
6. placsp-1044-20997736 (oficina técnica de proyectos web del ICUB): consultoría sobre webs, con CPV 72220000. Comprobar si incluye desarrollo o mantenimiento.
7. placsp-643-21009879 (plataforma de clubs de lectura): ver si es SaaS con implantación o solo suministro.

Los de mayor probabilidad de acabar en `no`:
- placsp-1143-21000568 (comunicación corporativa web y X; CPV 79340000, publicidad).
- placsp-643-20787996 (portal de empleo de Asepeyo).
- placsp-1044-20997673 (anonimización documental).
- placsp-1044-20891246 (soporte Forticare de Fortinet).
- placsp-1044-20997611 (los lotes oficiales son Huawei, Mitel, librerías de cintas y HPE Simplivity: infraestructura).
- placsp-1044-20972005 (asistencia técnica genérica al departamento de informática).

Se mantienen en `uncertain` porque un `no` erróneo perdería un expediente y el pliego lo resuelve.

## 4. Salida real del comando de comprobación

`npm run classify -- --date=2026-11-24` (sin `--accept-drafts`), código de salida 0:

```
classify 2026-11-24 → data/processed/2026-11-24/classification.json
  cola: 43 expedientes (0 duplicados eliminados) → data/processed/2026-11-24/classify/queue.json
  seleccionados 4 · excluidos 24 · dudosos 15 · pendientes 0 · no válidos 0
18:04:13 INFO  [classify] Fin de classify  run_id=5 exit_code=0 log_file=C:\Users\lPent\Desktop\Impulsax\logs\classify-20261129-180413-12712.jsonl
```
