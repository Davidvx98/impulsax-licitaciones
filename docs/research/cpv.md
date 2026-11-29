# Investigación CPV — lista oficial CPV 2008 (ID R3)

Fecha de consulta: 2026-11-29. Ejecutor: R3 (Haiku). Revisión: pendiente de S1 (Sonnet).

## 1. Fuente

- **Fuente primaria usada**: genericode CODICE de PLACSP, lista `CPV2008`, versión 2.04 (`CPV2008-2.04.gc`).
  - URL de descarga: `https://contrataciondelestado.es/codice/cl/latest/CPV2008-2.04.gc` (verificada: HTTP 200, 3.319.147 bytes).
  - Índice de la carpeta: `https://contrataciondelestado.es/codice/cl/latest/` (verificado: HTTP 200, contiene `CPV2008-2.04.gc` y `manifest.sha256`).
  - El propio fichero declara `LocationUri` `http://contrataciondelestado.es/codice/cl/2.04/CPV2008-2.04.gc` y `Version` 2.04.
  - Comprobación de integridad: `manifest.sha256` de la misma carpeta lista `d3ab386cc5dd3eb04c840c8c95d171eb0df9ad273beaa6b62d1aa812fedcf6b4` para `CPV2008-2.04.gc`. El hash SHA-256 de la copia local coincide.
  - Copia original (sin modificar): `data/raw/reference/codice/CPV2008-2.04.gc` y `data/raw/reference/codice/manifest.sha256`.
- **Fuente de contraste**: Oficina de Publicaciones de la UE, lista CPV (`http://publications.europa.eu/resource/expression/cpv`, dataset `cpv/20260520-0`), fichero genericode de 26 MB con etiquetas en 24 idiomas, incluido el español (`es_label`). Copia en `data/raw/reference/eu/cpv-expression-eu-20260520-0.gc.xml` (SHA-256 `aedd06f0ee402c8a49d3d8b9928c10656e4d6a3918d55328b0efae53440b50f1`).
- **Intento no conseguido**: el Reglamento (CE) n.º 213/2008 en EUR-Lex. Las URL `eur-lex.europa.eu/legal-content/ES/TXT/...` devolvieron HTTP 202 con cuerpo vacío (no se obtuvo el texto). Por eso **no se pudo verificar el dígito de control** (ver §4).

## 2. Resultado

Ambas listas contienen los mismos **9.454 códigos** (sin códigos solo en una de ellas). Se comprobó por código.

`data/reference/cpv.json`: **923 códigos** (tras la revisión S2, §8), todos presentes en la lista oficial, sin duplicados, con la etiqueta española de la PLACSP.

| Tier | Nº | Contenido |
|---|---|---|
| core | 148 | Familia 722 (programación, desarrollo a medida, desarrollo web, análisis de datos, desarrollo de software de aplicación) |
| related | 288 | Familia 48 (189), resto de familia 72 (87) y 12 códigos añadidos de otras familias |
| exclude_hint | 487 | Familias 302, 32, 642 y 503 completas, más 9 códigos concretos de 48 y 17 de 72 (hardware, redes o telecomunicaciones) |

Número de códigos oficiales por familia (prefijo de 2 dígitos del código oficial):

| Familia | Códigos oficiales | Incluidos en cpv.json |
|---|---|---|
| 48 (software y sistemas de información) | 198 | 198 (189 related, 9 exclude_hint) |
| 72 (servicios TI) | 252 | 252 (148 core, 87 related, 17 exclude_hint) |
| 302 (equipo informático, hardware) | 134 | 134 (exclude_hint) |
| 32 (radio, TV, telecomunicaciones) | 226 | 226 (exclude_hint) |
| 642 (telecomunicaciones) | 41 | 41 (exclude_hint) |
| 503 (reparación de equipos) | 60 | 60 (exclude_hint) |
| 73 y 79 (añadidos) | — | 12 códigos related (ver §5; los 3 códigos 80533xxx se retiraron en §8) |

Dentro de la familia 72, por subfamilia de 3 dígitos: 722 = 185 códigos (141 core, 43 related, 1 exclude), 723 = 22, 724 = 12, 725 = 14, 726 = 3, 727 = 3, 728 = 3, 729 = 3.

Reglas de tier aplicadas (automáticas, por prefijo y etiqueta; no revisadas código a código):
- **core**: 72200000, 72210000, 72211000, 72230000, 72231000, 72232000, 72240000, 72243000, 72244000, 72245000, 72262000, 72263000, 72316000, 72320000, 72321000, 72413000, 72420000, 72421000, 72422000, y toda la familia 72212 salvo ocio, entretenimiento, diseño de calendarios e imprenta.
- **exclude_hint**: familias 302, 32, 642 y 503; 48820000–48825000 (servidores), 48628000 y 48961000/48962000 (controladores de hardware); 72228000 (integración de equipo informático), 72541000/72541100 (expansión de hardware), 72318000 (transmisión de datos), 72410000 y 72411000 (acceso a Internet como telecomunicación).
- **related**: el resto de 48 y 72, y los añadidos de §5.

Categorías: se asignan con reglas sobre la etiqueta (p. ej. «web», «datos», «mantenimiento», «suministro»). La categoría `automatizacion` no se usa: no hay códigos CPV específicos de RPA.

## 3. Diferencias entre las dos listas oficiales (etiquetas en español)

- La etiqueta de la PLACSP es la que se guarda en `label_es`, decodificada de entidades HTML (`&#237;` → `í`), sin cambiar nada más (incluye «» y el punto final).
- La UE usa el mismo texto sin el punto final en casi todos los códigos. Entre los 926 códigos seleccionados: 1 coincide exactamente, 891 solo difieren en el punto final y **34 difieren en la redacción**. De estos, 25 están en las familias 48 y 72. Ejemplos: `72200000` PLACSP «Servicios de programación de «software» y de consultoría.» / UE «Servicios de programación de software y de consultoría»; `72415000` PLACSP «…sitios web WWW.» / UE «…sitios web www».
- Las diferencias de redacción no afectan a la asignación de tiers ni de categorías; se anotan para S1 por si la fuente de referencia de las etiquetas debe ser otra.

## 4. Dígito de control: no incluido (desviación del contrato)

- El contrato pide `code` con dígito de control (p. ej. `72212000-4`). **Ninguna de las dos fuentes descargadas lo contiene**: el genericode de PLACSP y el de la UE usan solo 8 dígitos. Ni el índice de EU ni el de data.europa muestran dígitos de control.
- Intento de deducir el dígito con el algoritmo módulo 11 habitual: se probaron pesos 1..8, 2..9, 9..2, 8..1, 1-2-4-8-5-10-9-7 y su inverso, y una búsqueda exhaustiva de pesos 1..10 por posición. Ninguna combinación reproduce los dígitos de 10 códigos que se recordaban (la mejor coincide en 6/10). Los dígitos recordados no están verificados en esta sesión, así que no se usa ni el algoritmo ni esos valores.
- **Decisión**: `code` lleva los 8 dígitos oficiales (p. ej. `"72212000"`). Como el contraste de familias se hace por prefijo sin ceros finales, el código de 8 dígitos basta para el filtrado. Si S1 o el agente principal quieren el formato con dígito, hay que obtenerlo del Reglamento (EUR-Lex o DOUE) y añadirlo como paso aparte. **Pendiente**.

## 5. Códigos añadidos tras evaluar otras familias

Evaluados y **añadidos como related** (con `rationale` en cpv.json):
- 73000000, 73100000, 73110000, 73120000, 73200000, 73210000, 73220000, 73300000 (I+D y consultoría de I+D; solo si el objeto es desarrollo de software o IA).
- ~~80533000, 80533100, 80533200 (formación en informática)~~: retirados en la revisión S2 (§8).
- 79822500 «Servicios de diseño gráfico» (solo si incluye diseño web o de interfaces).
- 79999000 «Servicios de escaneado y facturación», 79999100 «Servicios de escaneado» (**confirmado** en la lista oficial), 79995100 «Servicios de archivado» (digitalización).

Evaluados y **no añadidos**: 73400000 y subfamilias militares; 80530000, 80531000, 80532000 (formación general); 79999200 «Servicios de facturación»; 79415200 «Servicios de consultoría en diseño»; 79930000 (diseño de interiores); 51310000–51330000 (instalación de equipos de radio y TV: fuera de alcance).

Códigos de la familia 72 marcados como **related** que merecen atención semántica: 72268000 «suministro de software» (riesgo de licencias sin trabajos), 72315000 «gestión de redes de datos» (posible telecomunicación), 72100000–72150000 (consultoría sobre equipo informático: encajan poco), 72700000–72720000 (redes).

## 6. Comprobación de la lista orientativa de SPEC §6

Los 14 códigos de SPEC §6 existen en la lista oficial (verificado por código; ninguno falta).

| Código SPEC | Etiqueta en SPEC | Etiqueta oficial (PLACSP) | ¿Coincide? |
|---|---|---|---|
| 48000000 | Software y sistemas de información | Paquetes de software y sistemas de información. | No (resumida) |
| 72000000 | Servicios de tecnologías de la información | Servicios TI: consultoría, desarrollo de software, Internet y apoyo. | No |
| 72200000 | Programación y consultoría de software | Servicios de programación de «software» y de consultoría. | No (paráfrasis) |
| 72212000 | Programación de software de aplicación | Servicios de programación de «software» de aplicación. | No (paráfrasis) |
| 72230000 | Desarrollo de software personalizado | Servicios de desarrollo de «software» personalizado. | No (paráfrasis) |
| 72260000 | Servicios relacionados con software | Servicios relacionados con el «software». | No (paráfrasis) |
| 72262000 | Desarrollo de software | Servicios de desarrollo de «software». | No (paráfrasis) |
| 72263000 | Implementación de software | Servicios de implementación de «software». | No (paráfrasis) |
| 72267000 | Mantenimiento de software | Servicios de mantenimiento y reparación de software. | No (paráfrasis) |
| 72300000 | Servicios relacionados con datos | Servicios relacionados con datos. | Sí |
| 72316000 | Análisis de datos | Servicios de análisis de datos. | No (abreviada) |
| 72413000 | Diseño de sitios web | Servicios de diseño de sitios web WWW. | No (abreviada) |
| 72415000 | Hospedaje y explotación de sitios web | Servicios de hospedaje de operación de sitios web WWW. | No (paráfrasis) |
| 72500000 | Servicios informáticos | Servicios informáticos. | Sí |

Conclusión: los códigos de SPEC §6 son correctos; las etiquetas de SPEC son orientativas. **Se usan las etiquetas oficiales**. SPEC no hay que cambiarlo, pero conviene no tomar sus etiquetas como texto oficial.

## 7. Limitaciones y pendientes

- Dígito de control: no verificado (ver §4).
- Los `rationale` de los códigos de 48 y 72 son genéricos y generados por regla; no se ha revisado cada código a mano. Las asignaciones de `core` dentro de la familia 72212 son por prefijo de familia, no por lectura individual.
- `cpv.json` no incluye la familia 513 ni la familia 30 distinta de 302 (fuera de la lista pedida).
- No se ha probado el consumo de `cpv.json` desde el pipeline ni el esquema Zod (es responsabilidad de C1).

## 8. Revisión S2 (Sonnet, 2026-11-29)

Comprobaciones hechas con un script (`scratchpad/research/S2/val_cpv.py`, fuera del repo):
- SHA-256 de la copia local = `d3ab386c...cf6b4` (igual al de `manifest.sha256`). La lista oficial tiene 9.454 filas.
- Muestra aleatoria de 30 códigos (semilla 20261129) comparada con la copia oficial: **30 de 30** etiquetas idénticas carácter a carácter (tras decodificar entidades XML). Comprobación completa: las etiquetas de los 926 códigos originales coinciden con el genericode.
- Cobertura de descendientes: oficial 198 códigos con prefijo 48 y 252 con prefijo 72; `cpv.json` contiene 198 y 252, sin faltantes ni sobrantes (diferencia de conjuntos vacía en ambos sentidos).
- Formato del contrato: claves exactas (`version`, `source{name,url,retrieved_at,local_copy}`, `codes[{code,label_es,tier,categories,rationale}]`), `tier` en el conjunto permitido, categorías de la taxonomía, sin duplicados, `rationale` no vacío. Única desviación conocida: `code` sin dígito de control (§4).

Correcciones aplicadas:
1. **Retirados** 80533000, 80533100 y 80533200 (formación y cursos de informática): no son desarrollo de software ni encajan con el objeto de SPEC §6; un contrato de formación en programación se detecta igualmente por palabras clave. 926 -> 923 códigos.
2. **related -> exclude_hint** (objeto hardware, infraestructura o redes; señal negativa, no descarte): 72100000, 72110000, 72120000, 72130000, 72140000 (consultoría sobre equipo informático), 72315000, 72315100, 72315200 (gestión y apoyo de redes de datos), 72700000, 72710000, 72720000 (servicios de red informática). Se mantiene 72150000 (auditoría informática) como related con rationale específico. Son los casos que R3 dejó pendientes de revisar.
3. **Categorías**: 72240000 y 72245000 pasan de `datos` a `software` (son análisis de sistemas y programación).
4. **Rationale**: reescritos de forma específica para los 14 códigos de SPEC §6 y para 72150000, 72240000, 72245000, 72267100, 72267200 (el texto genérico decía p. ej. «familia 72268» sin explicar el riesgo de licencias). Los demás siguen con texto por familia.
5. Códigos de otras familias (related): se mantienen 73xxx (I+D; solo si el objeto es software o IA), 79822500, 79995100, 79999000 y 79999100, cada uno con su justificación en el rationale. 72267000 queda en related (no core) porque «mantenimiento y reparación de software» incluye soporte de licencias de fabricante sin trabajos.

Pendiente: el dígito de control sigue sin poder obtenerse (EUR-Lex, SIMAP y op.europa.eu devolvieron HTTP 202 vacío o una página HTML de error en esta sesión). Recomendación: fijar el contrato con códigos de 8 dígitos, que es el formato que usa PLACSP en `cbc:ItemClassificationCode`.
