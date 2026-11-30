# RV-H4 · Verificación de referencia legal, umbrales UE y recuentos

Agente: RV-H4 (Haiku). Fecha de ejecución: 30/11/2026.
Carpeta de descargas (no ejecutadas, solo lectura): `C:/Users/lPent/AppData/Local/Temp/claude/dae05d87f38acd3d/74c52583-720a-44c4-8a97-660300067877/scratchpad/rv/RV-H4/`
Scripts de lectura: `.../scratchpad/rv/scripts/` (mismo directorio raíz).
Acceso: GET con el User-Agent de navegador indicado en el encargo, `-L` y `Accept-Language: es-ES,es;q=0.9`. Ninguna petición HEAD. No se descargó ningún ZIP. No se modificó ningún archivo del proyecto.

Leyenda de estados: `verified`, `not_specified`, `not_available`, `contradictory`, `pending_review`. Las valoraciones propias se marcan `ai_generated`.

---

## Resumen

1. **LCSP (Ley 9/2017), texto consolidado BOE**: 53 citas literales comprobadas por búsqueda exacta en el XML descargado (arts. 21–23, 63, 118, 135, 145, 146, 149, 154, 156, 157, 159, 347). Todas `verified`.
2. **Contradicción con el encargo (art. 159)**: el umbral de 100.000 € para suministros y servicios (159.1.a) solo existió hasta 31/12/2020. Desde 01/01/2021 el texto remite a los arts. 21.1.a) y 22.1.a). El umbral del apartado 6 es 80.000 € **solo para obras**; para suministros y servicios es **60.000 €** (desde 01/01/2021; 35.000 € antes).
3. **Umbrales UE 2026-2027**: el Reglamento Delegado (UE) 2025/2152 está verificado en el DOUE (copia Cellar). Cifras: obras 5.404.000 €; suministros AGE 140.000 €; otros suministros y servicios 216.000 €; servicios sociales 750.000 € (no modificado).
4. **Corrección al encargo**: el 2025/2152 modifica **solo** la Directiva 2014/24/UE. La 2014/23/UE (concesiones) la modifica el 2025/2151; la 2014/25/UE, el 2025/2150. La cifra 5.538.000 € es la **anterior**, no la nueva.
5. **España**: la Orden HAC/1517/2025, de 18 de diciembre (BOE 26/12/2025), traslada las cifras a la LCSP desde 01/01/2026 (verificado).
6. **EUR-Lex** responde HTTP 202 con cuerpo vacío a todas las URLs probadas (`not_available` para EUR-Lex). Se usó Cellar (`publications.europa.eu`), que sí devuelve el texto.
7. **Recuentos** (25, 26 y 27/11): `count` coincide con `items.length` en todos los ficheros (ver tabla 3).
8. **Pendiente de revisión**: discrepancia de fecha de actualización del BOE (HTML 21/11/2026 frente a XML 27/11/2026) y la afirmación de la Orden sobre el Reglamento 2025/2487 (2009/81/CE), que no he podido abrir.

---

## Tarea 1 · Ley 9/2017 (LCSP), texto consolidado del BOE

### 1.1 Fuentes descargadas

| Fuente | URL exacta | HTTP | Contenido clave | Estado |
|---|---|---|---|---|
| API de legislación consolidada (XML) | `https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/BOE-A-2017-12902` | 200 (GET), 2.238.725 bytes | `fecha_actualizacion` 20261127T091439Z; `estado_consolidacion` Finalizado; `estatus_derogacion` N; `fecha_publicacion` 20171109 (BOE 272); `url_eli` https://www.boe.es/eli/es/l/2017/11/08/9 | verified |
| Texto consolidado (HTML) | `https://www.boe.es/buscar/act.php?id=BOE-A-2017-12902` | 200 (GET), 2.013.176 bytes | Pie: «Última actualización publicada el 21/11/2026» | verified |

**Discrepancia de fecha**: el XML indica actualización 27/11/2026 y el HTML, 21/11/2026. No la resuelvo; ambas figuran en el BOE. `pending_review`.

**Anclas**: comprobadas en el HTML (p. ej. `id="a6-5"` → «Artículo 63. Perfil de contratante.»). Forma de la URL: `https://www.boe.es/buscar/act.php?id=BOE-A-2017-12902#a6-5`.

**Versiones**: cada artículo tiene varias `version` en el XML. Se cita la última (la vigente). Según el propio XML:
- Arts. 63, 135, 145, 146, 149, 156, 157, 158: una sola versión (publicación 09/11/2017, vigencia 09/03/2018).
- Art. 118 y arts. 154, 347: dos versiones; la vigente, la de 2020 (art. 118) y la de 2021 (arts. 154 y 347).
- Art. 159: seis versiones; la última publicada 29/12/2021, vigente desde 01/01/2022.
- Arts. 21–23: seis versiones; la última publicada 26/12/2025, vigente desde 01/01/2026.

### 1.2 Citas literales (comprobadas con búsqueda exacta en el XML)

Las 53 cadenas se comprobaron con un script (`check_quotes.py`, con listas en `quotes_boe.json`, `extra_q.json` y `extra2.json`) sobre `boe_api.xml`, todas `OK`. Tres cadenas de primera redacción no coincidían con el texto y se corrigieron a la forma literal antes de dar el resultado. Las cifras de la columna «Estado» se refieren a la versión indicada.

| Art. | Apdo. | Cita literal | URL (ancla) | Utilidad en la prueba (`ai_generated`) | Estado |
|---|---|---|---|---|---|
| 63 | 1 | «Los órganos de contratación difundirán exclusivamente a través de Internet su perfil de contratante» | `…#a6-5` | Perfil de contratante como canal oficial | verified |
| 63 | 3.c | «Los anuncios de información previa, de convocatoria de las licitaciones, de adjudicación y de formalización de los contratos» | `…#a6-5` | Qué anuncios deben publicarse en el perfil | verified |
| 63 | 4 | «La publicación de la información relativa a los contratos menores deberá realizarse al menos trimestralmente.» | `…#a6-5` | Publicación trimestral de menores | verified |
| 63 | 4 | «aquellos contratos cuyo valor estimado fuera inferior a cinco mil euros» (excepción con anticipo de caja fija) | `…#a6-5` | Excepción de publicación | verified |
| 118 | 1 | «Se consideran contratos menores los contratos de valor estimado inferior a 40.000 euros, cuando se trate de contratos de obras, o a 15.000 euros, cuando se trate de contratos de suministro o de servicios» | `…#a1-30` | Umbrales de contrato menor (no cambian entre versiones) | verified |
| 118 | 6 (versión 2020; apdo. 4 en la de 2018) | «Los contratos menores se publicarán en la forma prevista en el artículo 63.4.» | `…#a1-30` | Remisión a la publicación trimestral | verified |
| 135 | 1 | «El anuncio de licitación para la adjudicación de contratos de las Administraciones Públicas, a excepción de los procedimientos negociados sin publicidad, se publicará en el perfil de contratante.» | `…#a1-47` | Anuncio de licitación en el perfil | verified |
| 135 | 1 | «Cuando los contratos estén sujetos a regulación armonizada la licitación deberá publicarse, además, en el «Diario Oficial de la Unión Europea»» | `…#a1-47` | Anuncio en el DOUE si hay armonización | verified |
| 145 | 2 | «Los criterios cualitativos deberán ir acompañados de un criterio relacionado con los costes» | `…#a1-57` | Criterio económico obligatorio junto a los cualitativos | verified |
| 145 | 4 | «los criterios relacionados con la calidad deberán representar, al menos, el 51 por ciento de la puntuación asignable en la valoración de las ofertas» | `…#a1-57` | Peso mínimo de calidad en servicios intelectuales (Anexo IV) | verified |
| 145 | 7 | «En el caso de que se establezcan las mejoras como criterio de adjudicación, estas deberán estar suficientemente especificadas.» | `…#a1-57` | Mejoras | verified |
| 145 | 7 | «en los supuestos en que su valoración se efectúe de conformidad con lo establecido en el apartado segundo, letra a) del artículo siguiente, no podrá asignársele una valoración superior al 2,5 por ciento.» | `…#a1-57` | Tope de mejoras (cuando se valoran según el art. 146.2.a) | verified |
| 146 | 2 | «se dará preponderancia a aquellos que hagan referencia a características del objeto del contrato que puedan valorarse mediante cifras o porcentajes obtenidos a través de la mera aplicación de las fórmulas establecidas en los pliegos.» | `…#a1-58` | Preferencia por criterios evaluables con fórmulas | verified |
| 146 | 2.a | «un comité formado por expertos con cualificación apropiada, que cuente con un mínimo de tres miembros» | `…#a1-58` | Comité de valoración de juicios de valor (abierto/restringido de AAPP) | verified |
| 146 | 2 | «La elección de las fórmulas se tendrán que justificar en el expediente.» | `…#a1-58` | Justificación de las fórmulas | verified |
| 146 | 2 | «En todo caso, la evaluación de las ofertas conforme a los criterios cuantificables mediante la mera aplicación de fórmulas se realizará tras efectuar previamente la de aquellos otros criterios en que no concurra esta circunstancia» | `…#a1-58` | Orden de evaluación (juicio de valor antes que fórmulas) | verified |
| 146 | 3 | «deberá precisarse en el pliego de cláusulas administrativas particulares o en el documento descriptivo la ponderación relativa atribuida a cada uno de los criterios de valoración» | `…#a1-58` | Ponderación obligatoria en el pliego | verified |
| 149 | 2 | «debiendo contemplarse en los pliegos, a estos efectos, los parámetros objetivos que deberán permitir identificar los casos en que una oferta se considere anormal.» | `…#a1-61` | Parámetros objetivos de anormalidad en el pliego | verified |
| 149 | 4 | «deberá requerir al licitador o licitadores que las hubieren presentado dándoles plazo suficiente para que justifiquen y desglosen razonada y detalladamente el bajo nivel de los precios» | `…#a1-61` | Audiencia al licitador | verified |
| 149 | 4 | «En el procedimiento deberá solicitarse el asesoramiento técnico del servicio correspondiente.» | `…#a1-61` | Informe técnico obligatorio | verified |
| 149 | 4 | «no siendo justificables precios por debajo de mercado» | `…#a1-61` | Límite material de la justificación | verified |
| 156 | 2 | «el plazo de presentación de proposiciones no será inferior a treinta y cinco días» | `…#a1-68` | Plazo abierto armonizado (35 días, desde el envío al DOUE) | verified |
| 156 | 3.b | «no será inferior a quince días contados desde la fecha del envío del anuncio de licitación» | `…#a1-68` | Plazo de urgencia (art. 119) | verified |
| 156 | 6 | «no será inferior a quince días, contados desde el día siguiente al de la publicación del anuncio de licitación del contrato en el perfil de contratante» | `…#a1-68` | Plazo abierto no armonizado (15 días) | verified |
| 156 | 6 | «En los contratos de obras y de concesión de obras y concesión de servicios, el plazo será, como mínimo, de veintiséis días.» | `…#a1-68` | Plazo de obras no armonizadas (26 días) | verified |
| 157 | 3 | «la apertura de las proposiciones deberá efectuarse en el plazo máximo de veinte días» | `…#a1-69` | Apertura tras el plazo | verified |
| 159 | 1.a | «Que su valor estimado sea igual o inferior a 2.000.000 de euros en el caso de contratos de obras» | `…#a1-71` | Umbral de obras del procedimiento simplificado | verified |
| 159 | 1.a | «que su valor estimado sea inferior a las cantidades establecidas en los artículos 21.1, letra a), y 22.1, letra a), de esta Ley, respectivamente» (versión vigente) | `…#a1-71` | Umbral de suministros y servicios por remisión; **no** es 100.000 € (ver 1.3) | verified (texto) / cifra derivada |
| 159 | 3 | «El plazo para la presentación de proposiciones no podrá ser inferior a quince días» y «En los contratos de obras el plazo será como mínimo de veinte días.» | `…#a1-71` | Plazos del simplificado | verified |
| 159 | 4.b | «No procederá la constitución de garantía provisional por parte de los licitadores.» | `…#a1-71` | Sin garantía provisional | verified |
| 159 | 6 | «En contratos de obras de valor estimado inferior a 80.000 euros, y en contratos de suministros y de servicios de valor estimado inferior a 60.000 euros» | `…#a1-71` | Tramitación sumaria (apdo. 6) | verified |
| 159 | 6.a | «no podrá ser inferior a diez días hábiles» (cinco días hábiles para compras corrientes) | `…#a1-71` | Plazo del apdo. 6 | verified |
| 21 | 1 (vigente desde 01/01/2026) | a) «140.000 euros, cuando se trate de contratos adjudicados por la Administración General del Estado» · b) «216.000 euros, cuando se trate de contratos de suministro distintos» | `…#a2-3` | Umbral SARA de suministros | verified |
| 22 | 1 (vigente desde 01/01/2026) | a) «140.000 euros, cuando los contratos hayan de ser adjudicados por la Administración General del Estado» · b) «216.000 euros, cuando los contratos hayan de adjudicarse por entidades del sector público distintas a la Administración General del Estado» · c) «750.000 euros, cuando se trate de contratos que tengan por objeto los servicios sociales» | `…#a2-4` | Umbral SARA de servicios | verified |
| 23 | 1 (vigente desde 01/01/2026) | a) «siempre que su valor estimado sea igual o superior a 5.404.000 euros.» · b) «cuyo valor estimado sea igual o superior a 216.000 euros.» | `…#a2-5` | Contratos subvencionados (obras 5.404.000) | verified |
| 347 | 1 | «pondrá a disposición de todos los órganos de contratación del sector público una plataforma electrónica» | `…#a3-59` | Plataforma de Contratación (PLACSP) | verified |
| 347 | 3 (párr. 3) | «la convocatoria de todas las licitaciones y sus resultados en la Plataforma de Contratación del Sector Público.» | `…#a3-59` | Publicación de las CCAA en PLACSP | verified |
| 347 | 3 (párr. 5) | «prevalecerá la primera.» (discrepancia entre el servicio autonómico y PLACSP) | `…#a3-59` | Prevalencia del servicio autonómico | verified |
| 347 | 4 | «La plataforma deberá contar con un sistema de sellado de tiempo que permita acreditar fehacientemente el inicio de la difusión pública de la información que se incluya en la misma.» | `…#a3-59` | Sellado de tiempo | verified |
| 154 | 1 | «deberá publicarse, junto con el correspondiente contrato, en un plazo no superior a quince días tras el perfeccionamiento del contrato en el perfil de contratante del órgano de contratación.» | `…#a1-66` | Formalización en perfil (15 días) | verified |
| 154 | 5 | «Los contratos menores serán objeto de publicación en las condiciones establecidas en el apartado 4 del artículo 63.» (versión 2021) | `…#a1-66` | Remisión de menores | verified |

Nota sobre el art. 347.3: el XML marca como inconstitucional y nulo un inciso del párrafo 5 del apartado 3, por la STC 68/2021. La cita anterior no lo incluye.

Nota sobre el art. 154.7: el XML indica que los párrafos segundo y tercero del apartado 7 no son conformes con el orden constitucional de competencias (STC 68/2021). No se cita.

Art. 155 (comunicación a candidatos y licitadores): texto consultado, sin cita en la tabla. Art. 145.3.h (criterios ambientales): texto consultado, sin cita en la tabla.

### 1.3 Contradicciones con el encargo (art. 159)

| Punto del encargo | Texto consolidado | Estado |
|---|---|---|
| «100.000 € suministros y servicios (art. 159.1.a)» | Ese importe figura en las versiones de 2018 a 2020 (publicadas 09/11/2017 a 19/09/2020). Desde 01/01/2021 el texto remite a los arts. 21.1.a) y 22.1.a). Por remisión, la cifra vigente es 140.000 € (art. 21.1.a: AGE). | `contradictory` (la cifra del encargo es histórica) |
| «80.000 € el apartado 6 (sumario)» | Obras: 80.000 € en todas las versiones (verificado). Suministros y servicios: 35.000 € hasta 19/09/2020 y **60.000 €** desde 01/01/2021. | `contradictory` (solo es 80.000 € para obras) |
| «15/10 días» del apartado 6 | Presentación en 10 días hábiles (5 para compras corrientes). Apdo. 3 del simplificado: 15 días (20 para obras). | `verified` |

El umbral 2.000.000 € de obras del art. 159.1.a) sí coincide con el encargo.

### 1.4 Artículos sin cita (no verificados o no pedidos)

- Arts. 20 y 318.b) (solo citados dentro de la Orden HAC/1517/2025, no abiertos en el XML).
- Art. 149.2.a: la remisión a «parámetros objetivos que se establezcan reglamentariamente» no está comprobada con cita.
- Art. 155 y art. 145.3.h: texto leído, sin cita en la tabla.

---

## Tarea 2 · Umbrales UE 2026-2027

### 2.1 Fuentes

| Documento | URL exacta usada | Resultado HTTP | Estado |
|---|---|---|---|
| Reg. (UE) 2025/2152 · EUR-Lex | `https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:32025R2152` | 202, cuerpo vacío | `not_available` |
| Reg. (UE) 2025/2152 · EUR-Lex (ELI) | `https://eur-lex.europa.eu/eli/reg_del/2025/2152/oj` | 202, cuerpo vacío | `not_available` |
| Reg. (UE) 2025/2152 · EUR-Lex (HTML) | `https://eur-lex.europa.eu/legal-content/ES/TXT/HTML/?uri=CELEX:32025R2152` | 202, cuerpo vacío | `not_available` |
| Variantes EUR-Lex (OJ:L_202502152, búsqueda) | varias | 202 | `not_available` |
| **Reg. (UE) 2025/2152 · Cellar (DOUE, versión ES)** | `http://publications.europa.eu/resource/celex/32025R2152` → `http://publications.europa.eu/resource/cellar/ed53995b-afac-11f0-b37f-01aa75ed71a1.0007.03/DOC_1` | 200 (GET), 14.715 bytes | `verified` |
| Reg. (UE) 2025/2151 (concesiones, Cellar ES) | `http://publications.europa.eu/resource/cellar/86c7a83c-afad-11f0-b37f-01aa75ed71a1.0007.03/DOC_1` | 200 | `verified` |
| Reg. (UE) 2025/2150 (sectores especiales, Cellar ES) | `http://publications.europa.eu/resource/cellar/3df932e2-afad-11f0-b37f-01aa75ed71a1.0007.03/DOC_1` | 200 | `verified` |
| Orden HAC/1517/2025 (BOE) | `https://www.boe.es/buscar/doc.php?id=BOE-A-2025-26605` | 200 (GET) | `verified` |

Cabecera del DOUE en la copia ES del 2025/2152: «23.10.2025» (serie L, «L_202502152ES.000101»). El texto dice «Hecho en Bruselas, el 22 de octubre de 2025».

### 2.2 Reglamento Delegado (UE) 2025/2152 (verificado en el texto)

- Título: «que modifica la Directiva 2014/24/UE del Parlamento Europeo y del Consejo por lo que se refiere a los umbrales para los contratos públicos de obras, suministros y servicios y los concursos de proyectos para los años 2026 y 2027». Solo modifica la **Directiva 2014/24/UE**.
- Artículo 2: «Será aplicable a partir del 1 de enero de 2026.»

| Concepto (artículo modificado) | Antes | Ahora | Cita literal (art. 1 del Reglamento) | Estado |
|---|---|---|---|---|
| Obras (art. 4, letra a)) | 5.538.000 EUR | **5.404.000 EUR** | «en la letra a), «5 538 000 EUR» se sustituye por «5 404 000 EUR»» | verified |
| Suministros AGE (art. 4, letra b)) | 143.000 EUR | **140.000 EUR** | «en la letra b), «143 000 EUR» se sustituye por «140 000 EUR»» | verified |
| Otros suministros (art. 4, letra c)) | 221.000 EUR | **216.000 EUR** | «en la letra c), «221 000 EUR» se sustituye por «216 000 EUR»» | verified |
| Obras subvencionadas (art. 13, párr. 1, letra a)) | 5.538.000 EUR | **5.404.000 EUR** | «En el artículo 13, el párrafo primero se modifica como sigue» · letra a) | verified |
| Servicios subvencionados (art. 13, párr. 1, letra b)) | 221.000 EUR | **216.000 EUR** | letra b) | verified |
| Servicios sociales y otros servicios específicos (750.000 EUR) | 750.000 EUR | Sin cambio: no figura en el artículo 1 del reglamento | — | `verified` (no modificado); cifra 750.000 € confirmada en art. 22.1.c) LCSP |

La asignación de letra a cada materia (obras/suministros/otros) para el art. 4 de la Directiva se basa en el texto de la Orden española (que aplica «5.538.000 euros» a obras y «143.000 euros» a suministros de la AGE). El reglamento no nombra la materia. `ai_generated` en esa asignación.

### 2.3 Otros reglamentos delegados del mismo paquete (verificados en Cellar)

- **Reg. (UE) 2025/2151** (Dir. 2014/23/UE, concesiones), art. 1 (única referencia del texto): «En el artículo 8, apartado 1, de la Directiva 2014/23/UE, «5 538 000 EUR» se sustituye por «5 404 000 EUR».» Vigente desde 01/01/2026. `verified`.
- **Reg. (UE) 2025/2150** (Dir. 2014/25/UE, sectores especiales), art. 1: «en la letra a), «443 000 EUR» se sustituye por «432 000 EUR»» y «en la letra b), «5 538 000 EUR» se sustituye por «5 404 000 EUR»». `verified`.
- Dir. 2009/81/CE (defensa): la Orden la cita con el Reglamento Delegado (UE) 2025/2487 (DOUE 4/12/2025). **No abierto**: `pending_review`.

### 2.4 Traducción española: Orden HAC/1517/2025

- Título: «Orden HAC/1517/2025, de 18 de diciembre, por la que se publican los límites de los distintos tipos de contratos a efectos de la contratación del sector público a partir del 1 de enero de 2026.»
- Publicación: BOE núm. 311, de 26/12/2025, páginas 175133 a 175134 («Fecha de publicación: 26/12/2025»). `verified`.
- Artículo único, apartado 1 (LCSP, Ley 9/2017), cita literal:
  - «La cifra de 5.538.000 euros por la de 5.404.000 euros, en los artículos 20.1, 23.1.a) y 318.b).» `verified`.
  - «La cifra de 221.000 euros por la de 216.000 euros, en los artículos 21.1.b), 22.1.b), 23.1.b) y 318.b).» `verified`.
  - «La cifra de 143.000 euros por la de 140.000 euros, en los artículos 21.1.a) y 22.1.a).» `verified`.
- La Orden cita «Reglamentos Delegados (UE) 2025/2151, 2025/2152 y 2025/2150» (`verified`) y el «Reglamento Delegado (UE) 2025/2487» (`verified` como cita del preámbulo; no abierto).
- Coincidencia con el XML de la LCSP: la versión de 01/01/2026 de los arts. 21, 22 y 23 contiene las mismas cifras (verificado).

### 2.5 Comparación con las cifras de «resúmenes de terceros» (SOURCES §6.2)

| Cifra de SOURCES §6.2 | Resultado | Estado |
|---|---|---|
| 140.000 € (suministros AGE) | **Confirmada**: 2025/2152 art. 1 (letra b) y LCSP art. 21.1.a) y 22.1.a) vigentes desde 01/01/2026. | `verified` |
| 216.000 € (otras entidades) | **Confirmada**: 2025/2152 art. 1 (letra c) y art. 13.b); LCSP arts. 21.1.b), 22.1.b) y 23.1.b). | `verified` |
| 5.404.000 € (obras) | **Confirmada**: 2025/2152 art. 1 (letra a) y art. 13.a); 2025/2151 para concesiones; LCSP arts. 20.1, 23.1.a). | `verified` |

Correcciones al encargo:
- «obras 5.538.000 €» como cifra nueva: **incorrecto**; 5.538.000 € es la cifra **anterior** (2024-2025). La nueva es 5.404.000 €.
- «concesiones 5.538.000 €» como cifra nueva: **incorrecto**; la nueva es 5.404.000 € (Reg. 2025/2151).
- «El Reg. 2025/2152 modifica las Directivas 2014/24, 2014/25, 2009/81 y 2014/23»: **incorrecto**; solo modifica la 2014/24 (2014/25 → 2025/2150; 2014/23 → 2025/2151; 2009/81 → 2025/2487, según la Orden).
- «servicios sociales 750.000»: **confirmado** como sin cambio.
- «suministros AC 143.000 (2024-2025)»: **confirmado** (art. 21.1.a LCSP, versión vigente desde 01/01/2024: «143.000 euros»).

---

## Tarea 3 · Recuentos de `scrape-review.json` y `scrape-candidates.json` (solo lectura)

Lectura de `data/processed/2026-11-25/`, `2026-11-26/` y `2026-11-27/`. No se modificó nada. Esquema común: `impulsax-scrape/1`, `max_budget` 70000, `budget_basis` sin_iva, `timezone` Europe/Madrid. Los motivos de review están en `items[].decision.review_flags` y `items[].decision.notes`. Todos los items tienen `decision.section` = `review`, y `discard_reason` = null.

### 3.1 Cabeceras y comprobación `count` = `items.length`

| Fecha | run_id | generated_at | review: count / len | candidates: count / len |
|---|---|---|---|---|
| 2026-11-25 | 2 | 2026-11-30T03:20:44.191Z | 13 / 13 (OK) | 35 / 35 (OK) |
| 2026-11-26 | 5 | 2026-11-30T04:34:02.048Z | 13 / 13 (OK) | 33 / 33 (OK) |
| 2026-11-27 | 8 | 2026-11-30T05:21:08.733Z | 21 / 21 (OK) | 32 / 32 (OK) |

### 3.2 Review por plataforma, relación y presupuesto

| Fecha | PLACSP (643) | PLACSP_AGREGADA (1044) | PLACSP_MENORES (1143) | relation initial / rectification | budget.status below / over |
|---|---|---|---|---|---|
| 25/11 | 4 | 9 | 0 | 5 / 8 | 5 / 8 |
| 26/11 | 3 | 10 | 0 | 2 / 11 | 7 / 6 |
| 27/11 | 10 | 7 | 4 | 6 / 15 | 13 / 8 |

### 3.3 Review por `decision.review_flags` (ítems pueden tener varios flags)

| Fecha | rectification_on_date | lot_below_threshold | unverifiable | minor_contract | Ítems con algún flag |
|---|---|---|---|---|---|
| 25/11 | 8 | 3 | 5 | 0 | 13 / 13 |
| 26/11 | 11 | 0 | 6 | 0 | 13 / 13 |
| 27/11 | 15 | 5 | 3 | 4 | 21 / 21 |

### 3.4 Review por `decision.notes` (categoría, recuento de ítems que la contienen)

| Fecha | Señales negativas (no descartan) | Señal débil (solo palabras de peso 1) | Expediente supera el límite y tiene N lotes (nota) | Lotes por debajo del límite | Fecha perfil ≠ otro medio |
|---|---|---|---|---|---|
| 25/11 | 6 | 5 | 5 | 3 | 2 |
| 26/11 | 6 | 3 | 6 | 0 | 0 |
| 27/11 | 8 | 4 | 3 | 5 | 0 |

### 3.5 Candidates por plataforma

| Fecha | PLACSP (643) | PLACSP_AGREGADA (1044) | PLACSP_MENORES (1143) |
|---|---|---|---|
| 25/11 | 23 | 12 | 0 |
| 26/11 | 26 | 7 | 0 |
| 27/11 | 27 | 5 | 0 |

Observación: en `scrape-candidates.json` no hay ningún ítem de plataforma 1143 en ninguna de las tres fechas. Los 4 menores del 27/11 están solo en review. `verified` (recuento).

Estado global de los recuentos: `verified` (conteo directo del JSON). La interpretación de los motivos es `ai_generated`. Las fechas esperan la IA del cron (Gemini), según el encargo; no he comprobado si esa ejecución ha ocurrido.

---

## Lo no verificado (pendiente)

- EUR-Lex: no se obtuvo ninguna página (HTTP 202 vacío en todas las URLs). Se usó Cellar como fuente oficial equivalente. `not_available` para EUR-Lex en sí.
- Reglamento Delegado (UE) 2025/2487 (Dir. 2009/81/CE): solo se conoce por la Orden. No abierto. `pending_review`.
- Discrepancia de fecha de actualización del BOE (HTML 21/11/2026 frente a XML 27/11/2026). `pending_review`.
- Art. 149.2.a (parámetros reglamentarios), art. 20.1 y art. 318.b) LCSP: no abiertos ni citados.
- El HTML del BOE se verificó en anclas y títulos, no en cada cita literal (las citas salen del XML, que es la misma fuente).
- Asignación de las letras del art. 4 de la Directiva 2014/24 a «obras / suministros / otros» (se infiere del texto español): `ai_generated`.
- Vigencia de los arts. 63, 135, 145, 146, 149, 156–158 según el BOE: una sola versión (09/11/2017). Esto solo indica que el BOE no registra modificaciones en esos artículos, no que no existan.
- No hay comprobación de la Ley de Contratos del Sector Público frente a su Real Decreto-ley 3/2020 en los artículos no citados (el XML recoge las notas de modificación; no se han leído todas).
- No se comprobó la aplicación práctica (si cada plataforma publica con el mismo criterio); no era parte del encargo.

Ruta de este informe: `C:/Users/lPent/Desktop/Impulsax/docs/agent-reports/RV-H4.md`
