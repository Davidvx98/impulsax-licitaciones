# K4 · Borrador de revisión semántica · 2026-11-24

Agente: K4 (ejecutor, Haiku 5.5). Modelo registrado en los juicios: `claude-haiku-5-5`. Revisor: `draft`.
Trabajo sin conexión: no se hizo ninguna petición de red. Solo se leyeron `classify/queue.json`, `scrape-candidates.json` y `scrape-review.json` (registro completo para comprobar las citas).

Archivos escritos:
- `data/processed/2026-11-24/ai/classification-draft/<key>.json` (43 archivos).
- `docs/agent-reports/K4-classification-draft.md` (este informe).
- Efecto colateral esperado del comando de comprobación: `classify/queue.json`, `classification.json` y un log en `logs/`.

## 1. Recuento

| fits | Nº |
|---|---|
| yes | 6 |
| uncertain | 13 |
| no | 24 |
| **Total** | **43** |

Motivo de exclusión (solo `fits = no`):

| exclusion_reason | Nº |
|---|---|
| hardware | 7 |
| licencias_sin_servicios | 9 |
| no_tic | 6 |
| telecom | 1 |
| servicio_tic_fuera_de_objeto | 1 |
| **Total** | **24** |

## 2. Tabla de los 43 expedientes

| key | fits | categories | motivo breve |
|---|---|---|---|
| placsp-1044-20635740 | no | - | no_tic: diseño y maquetación de revista municipal |
| placsp-1044-20820026 | no | - | hardware: alquiler de equipos de iluminación, sonido y pantallas |
| placsp-1044-20825462 | no | - | licencias: suscripción anual de productos Autodesk |
| placsp-1044-20825532 | yes | software, mantenimiento | mantenimiento y desarrollos evolutivos de Dynamics 365 Business Central (ERP) |
| placsp-1044-20881484 | no | - | licencias: licencia de software de copias de seguridad |
| placsp-1044-20891246 | uncertain | mantenimiento | Forticare/Fortinet: soporte de equipos de red mezclado con software |
| placsp-1044-20972005 | uncertain | - | asistencia técnica genérica al departamento de informática |
| placsp-1044-20997611 | uncertain | mantenimiento | mantenimiento de equipos y aplicaciones; los lotes nombrados son sobre todo infraestructura |
| placsp-1044-20997613 | no | - | licencias: soporte de 10 licencias perpetuas CA-PLEX |
| placsp-1044-20997632 | no | - | licencias: suscripciones de software de dictado Invox |
| placsp-1044-20997641 | uncertain | saas_integraciones, software | GLPI en SaaS: suscripción y soporte, sin implantación explícita |
| placsp-1044-20997661 | no | - | licencias: suscripción BIMcollab |
| placsp-1044-20997668 | yes | inteligencia_artificial, software, datos | digitalización de documentos con IA y chatbot de IA generativa para la intranet |
| placsp-1044-20997673 | uncertain | - | anonimización documental: no consta si hay herramienta informática |
| placsp-1044-20997733 | no | - | licencias: renovación de suscripciones Red Hat |
| placsp-1044-20997736 | uncertain | desarrollo_web | oficina técnica para planificar y seguir proyectos web: consultoría |
| placsp-1044-20997798 | yes | software, mantenimiento | evolución, mantenimiento y soporte de un sistema de gestión de toponimia |
| placsp-1044-20997799 | yes | software, mantenimiento | soporte de segundo nivel de aplicaciones informáticas sanitarias |
| placsp-1143-21000568 | uncertain | - | comunicación corporativa vía web y red social X: no consta trabajo técnico sobre la web |
| placsp-1143-21021735 | uncertain | software | implantación del canal de denuncias: plataforma o solo asesoramiento |
| placsp-1143-21022257 | no | - | hardware: equipo informático para un grupo de investigación |
| placsp-643-20787996 | uncertain | - | publicación de ofertas en portal de empleo y acceso a base de candidatos |
| placsp-643-20867653 | yes | software, mantenimiento | mantenimiento, actualización y soporte de los sistemas EUROCOP de la policía local |
| placsp-643-20906179 | no | - | licencias: renovación de 15 licencias Toad for Oracle |
| placsp-643-20906315 | no | - | no_tic: plataforma de escenario desmontable |
| placsp-643-20934686 | no | - | hardware: contadores de agua con telelectura (lote de conectividad secundario) |
| placsp-643-21008927 | uncertain | mantenimiento, software | control de presencia (Evalos 8) junto con tabletas de firma biométrica |
| placsp-643-21009380 | no | - | hardware: portátiles y sobremesa (un lote de licencia AutoCAD LT) |
| placsp-643-21009401 | yes | software, saas_integraciones | SaaS de gestión de RRHH y nóminas A3NNUVA con mantenimiento |
| placsp-643-21009444 | no | - | hardware: material informático y electrodomésticos |
| placsp-643-21009461 | no | - | licencias: tres licencias Autodesk AEC con soporte de instalación |
| placsp-643-21009516 | no | - | no_tic: estudio de fauna invertebrada |
| placsp-643-21009612 | uncertain | software | territorio inteligente: lote 5 software, lotes 1 a 4 hardware o infraestructura |
| placsp-643-21009630 | no | - | telecom: línea de Internet por fibra y firewall de red |
| placsp-643-21009677 | no | - | no_tic: consultoría de sostenibilidad urbana |
| placsp-643-21009748 | no | - | no_tic: alquiler de plataformas elevadoras |
| placsp-643-21009758 | no | - | no_tic: promoción y dinamización comercial de Cieza |
| placsp-643-21009773 | no | - | hardware: sistema de megafonía |
| placsp-643-21009788 | no | - | licencias: ChemDraw University Edition con mantenimiento |
| placsp-643-21009809 | uncertain | software | licencias DocuWare más bolsa de horas técnicas |
| placsp-643-21009820 | no | - | servicio_tic_fuera_de_objeto: logística y distribución de material informático |
| placsp-643-21009829 | no | - | hardware: equipos informáticos portátiles (acuerdo marco Navantia) |
| placsp-643-21009879 | uncertain | software, saas_integraciones | plataforma de clubs de lectura virtuales junto con licencias de ebooks |

## 3. Casos dudosos y por qué

Uncertain (13), con lo que habría que comprobar en el pliego:
- **placsp-1044-20891246** (Forticare/Fortinet): soporte de fabricante de equipos de comunicaciones y seguridad. Puede ser telecom o servicio de infraestructura, o mantenimiento de software. Comprobar si hay trabajo sobre software.
- **placsp-1044-20972005** (asistencia técnica al departamento de informática): el título no permite distinguir desarrollo o mantenimiento de software de soporte a usuarios o infraestructura.
- **placsp-1044-20997611** (mantenimiento de equipos y aplicaciones): los lotes son Huawei, Mitel, librerías de cintas y HPE Simplivity. Hay que ver si algún lote es de aplicaciones de software y qué peso tiene.
- **placsp-1044-20997641** (GLPI SaaS): es software en la nube, pero el objeto se centra en la suscripción de licencias y el soporte. Comprobar si hay implantación o integración. Si no la hay, sería `licencias_sin_servicios`.
- **placsp-1044-20997673** (anonimización documental): podría ser trabajo manual o con herramienta informática. Si es manual, sería `no_tic`.
- **placsp-1044-20997736** (oficina técnica para proyectos web del ICUB): es consultoría de planificación y seguimiento. Comprobar si incluye desarrollo, mantenimiento o evolución de webs.
- **placsp-1143-21000568** (comunicación corporativa vía web y X): comunicación, con la web como vehículo. Si no hay trabajo técnico sobre la web, sería `no_tic`.
- **placsp-1143-21021735** (canal de denuncias): puede ser plataforma SaaS con implantación, o asesoramiento jurídico. El presupuesto de 225 € es anómalo.
- **placsp-643-20787996** (portal de empleo): publicación de ofertas y acceso a base de candidatos en plataformas de terceros. Si no hay plataforma propia ni desarrollo, sería `no_tic`.
- **placsp-643-21008927** (control de presencia y tabletas de firma): mezcla de software (Evalos 8, VIDsigner) y hardware de tabletas.
- **placsp-643-21009612** (territorio inteligente TIPS): lote 5 de plataforma municipal de software, lotes 1 a 4 de hardware, dispositivos y alumbrado. El importe total (675.000 €) supera el filtro.
- **placsp-643-21009809** (DocuWare): licencias más bolsa de horas técnicas. Es el caso típico de mezcla del criterio.
- **placsp-643-21009879** (plataforma de clubs de lectura): la plataforma puede ser software o SaaS, pero el título no menciona implantación ni integración.

Casos fronterizos decididos como `no` (para revisión si se quiere endurecer el criterio):
- **placsp-643-20934686** (contadores de agua con NB-IoT): `no` por `hardware`. El objeto principal son contadores. Tiene un lote de telecomunicaciones y no menciona software ni plataforma de datos. Importe de 6,6 M€, fuera del filtro.
- **placsp-1044-20825532** (Dynamics 365 BC) y **placsp-643-21009401** (A3NNUVA): `yes`. Son similares en forma, pero el primero incluye desarrollos evolutivos explícitos y el segundo es un SaaS de gestión con mantenimiento.
- **placsp-643-21009461** (licencias Autodesk con soporte de instalación): `licencias_sin_servicios`. El soporte de instalación no se considera trabajo relevante de implantación.
- **placsp-643-21009380** (equipos informáticos con una licencia AutoCAD LT): `hardware`. La licencia es un lote menor del total.

## 4. Incidencias de datos (no corregidas, para revisión)

- **Presupuesto por encima del máximo de 70.000 € sin IVA** (`max_budget` = 70000 en la cola): placsp-1044-20997798 (319.730,40 €), placsp-1044-20997799 (644.151,11 €), placsp-643-20934686 (6.608.912,10 €) y placsp-643-21009612 (675.000 €). Estos expedientes siguen en la cola y el filtro debería haberlos excluido. Conviene revisar el criterio de importe del scraper antes de publicar la lista.
- **Presupuesto de 225 €**: placsp-1143-21021735 (canal de denuncias). Anómalo, verificar en la fuente.
- **Presupuesto de 0 € sin IVA**: placsp-643-21009829 (acuerdo marco Navantia). Su presupuesto estimado en el registro es 214.300 €. Es hardware, así que no cambia la decisión.
- **Pistas del filtro por reglas no usadas**: varias `hints` no encajan con el objeto real (por ejemplo, placsp-1044-20635740 con `desarrollo_web`, placsp-643-21009516 con `inteligencia_artificial`, placsp-643-21009748 con `software`). Las categorías se asignaron por el objeto, no por las pistas.
- Las citas se comprobaron contra el registro completo (título, nombre de lote y etiqueta CPV). Todas son subcadenas literales. `data/documents` está vacío (0 archivos), así que no se consultó ningún pliego; todas las decisiones salen de la cola y del registro oficial.

## 5. Salida del comando de comprobación

Comando: `npm run classify -- --date=2026-11-24 --accept-drafts` (desde la raíz del proyecto). Código de salida 0.

```
classify 2026-11-24 → data/processed/2026-11-24/classification.json
  cola: 43 expedientes (0 duplicados eliminados) → data/processed/2026-11-24/classify/queue.json
  seleccionados 6 · excluidos 24 · dudosos 13 · pendientes 0 · no válidos 0
```

Resultado: `pendientes 0 · no válidos 0`.
