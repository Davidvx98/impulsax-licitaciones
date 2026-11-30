# Fuentes que bloquean el acceso automático · 2026-11-29

Generado el 2026-11-30T10:22:09+01:00 con `pnpm run blocked-sources --date=2026-11-29`. Límite de presupuesto: 70.000,00 € sin IVA.
Ninguna fuente se ha rastreado saltándose su protección. Cada una se obtiene por la vía que deja abierta (API oficial o la Plataforma de Contratación, donde esos órganos publican). Para revisar a mano, usa los enlaces de entrada de cada fuente y el enlace de cada licitación.
La lista completa, con todas las columnas, está en `blocked-sources.csv`. Aquí se muestran las licitaciones con señal tecnológica.

## Euskadi · KontratazioA (catálogo de datos abiertos)

- **Por qué está bloqueada:** El buscador del catálogo (opendata.euskadi.eus/catalogo/-/busqueda) responde 403 también con Chrome; el catálogo se genera con JavaScript.
- **Cómo se obtiene aquí:** API oficial documentada api.euskadi.eus/procurements/contracting-notices (sin token), ordenada por fecha de primera publicación.
- **Resultado:** 0 licitaciones, 0 con señal tecnológica, ninguna que falte en la Plataforma (consultado el 2026-11-30T10:22:09+01:00).
- **Entrar a mano:**
  - [KontratazioA: portal de contratación de Euskadi (buscador de anuncios)](https://www.contratacion.euskadi.eus/inicio/) · HTTP 200 el 30/11/2026 (RV2-H2)
  - [Catálogo de datos abiertos de contratación (ábrelo con el navegador)](https://opendata.euskadi.eus/datu-katalogoa/?r01kQry=tC:euskadi;tT:ds_contrataciones) · HTTP 200; la lista se genera con JavaScript (RV2-H2, Chrome)
  - [Contrataciones de los últimos 90 días (JSON, diario)](https://opendata.euskadi.eus/contenidos/ds_contrataciones/ultimas_contrataciones_admin/opendata/contratos.json) · HTTP 200, 1,4 MB (RV2-H2)
  - [Documentación de la API de contrataciones](https://opendata.euskadi.eus/api-procurements/?api=procurements) · HTTP 200, Swagger (RV2-H2)

## Comunidad de Madrid · Portal de la Contratación Pública

- **Por qué está bloqueada:** El formulario de búsqueda por fecha activa un sistema antibot («Submission failed») y rechaza el envío automatizado (RV2-H3, dos intentos).
- **Cómo se obtiene aquí:** Los anuncios del portal llegan a la Plataforma de Contratación del Sector Público por agregación (feed 1044): registros cuyo enlace oficial es contratos-publicos.comunidad.madrid.
- **Resultado:** 0 licitaciones, 0 con señal tecnológica (consultado el 2026-11-30T10:22:09+01:00).
- **Entrar a mano:**
  - [Buscador de contratos (filtra por «Fecha de publicación en el Portal»)](https://contratos-publicos.comunidad.madrid/contratos) · HTTP 200; a mano funciona, el envío automatizado lo bloquea el antibot (RV2-H3)
  - [Portada del portal](https://contratos-publicos.comunidad.madrid/) · HTTP 200 (RV2-H3)

## Castilla y León · datos abiertos de contratación

- **Por qué está bloqueada:** El robots.txt de analisis.datosabiertos.jcyl.es prohíbe /api/ a los agentes; sus conjuntos de contratación se actualizaron por última vez el 03/11/2026.
- **Cómo se obtiene aquí:** Los órganos de Castilla y León publican en la Plataforma de Contratación (feeds 643 y 1143): registros cuyo código postal o NUTS es de Castilla y León.
- **Resultado:** 0 licitaciones, 0 con señal tecnológica (consultado el 2026-11-30T10:22:09+01:00).
- **Entrar a mano:**
  - [Portal de datos abiertos: búsqueda «licitación»](https://analisis.datosabiertos.jcyl.es/explore/?search=licitaci%C3%B3n) · HTTP 200 con navegador; 23 resultados (RV2-H3)
  - [Contratación administrativa de la Junta (enlaza a la Plataforma)](https://contratacion.jcyl.es/web/es/contratacion-administrativa.html) · HTTP 200 (RV2-H3)

## Canarias · plataforma y datos abiertos

- **Por qué está bloqueada:** contratacion.gobiernodecanarias.org no resuelve el DNS; el catálogo de datos abiertos solo tiene adjudicaciones, con un mes de retraso.
- **Cómo se obtiene aquí:** Los órganos de Canarias publican en la Plataforma de Contratación (feeds 643 y 1143): registros cuyo código postal o NUTS es de Canarias.
- **Resultado:** 7 licitaciones, 0 con señal tecnológica (consultado el 2026-11-30T10:22:09+01:00).
- **Entrar a mano:**
  - [Datos abiertos de Canarias: búsqueda «licitaciones» (API CKAN, JSON)](https://datos.canarias.es/catalogos/general/api/3/action/package_search?q=licitaciones) · HTTP 200; solo adjudicaciones (RV2-H3)
  - [Plataforma de contratación del Gobierno de Canarias](https://contratacion.gobiernodecanarias.org/) · No resolvía el DNS el 30/11/2026 (RV2-H3)

| Licitación | Órgano | Publicación | Sin IVA | < límite | Señal | En el pipeline |
|---|---|---|---|---|---|---|
| [Cabinas almacenamiento para servicio de ficheros para el Gobierno de Canarias.](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=ei3iw3GRV7bVGIpKDxgsAQ%3D%3D) · 26 023 SM JD AB AUC11 | Viceconsejería de la Presidencia del Gobierno de Canarias | 2026-11-29 | 3.850.000,00 € | no | ninguna | Descartada por el filtro amplio: Solo CPV de hardware, redes o telecomunicaciones (exclude_hint), sin palabras clave positivas |
| [Pólizas de seguro de vida del Cabildo Insular de Lanzarote y La Graciosa, seguro de accidentes de actividades ](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=KzL2GXqd36bzAq95uGTrDQ%3D%3D) · 19058/2026 | Consejería del Área de Hacienda y Contratación del Cabildo Insular de Lanzarote y La Graciosa | 2026-11-29 | 1.530.000,00 € | no | ninguna | Descartada por el filtro amplio: Sin señal TIC: ni CPV de la lista ni palabras clave en el título, el objeto o los lotes |
| [Rehabilitación energética de 5 grupos de viviendas protegidas de promoción pública de 92 viviendas Añaza I-15,](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=gY0Lb7K6%2FBYQyBAnWzHfCg%3D%3D) · OBR/2026/0000221322 | Instituto Canario de la Vivienda | 2026-11-29 | 10.606.815,37 € | no | ninguna | Descartada por el filtro amplio: Sin señal TIC: ni CPV de la lista ni palabras clave en el título, el objeto o los lotes |
| [Servicio de limpieza de las dependencias del Consejo Insular de Aguas de Tenerife](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=jzi0t8Deb5uopEMYCmrbmw%3D%3D) · 2525/2026 | Presidencia del Consejo Insular de Aguas de Tenerife | 2026-11-29 | 112.066,86 € | no | ninguna | Descartada por el filtro amplio: Sin señal TIC: ni CPV de la lista ni palabras clave en el título, el objeto o los lotes |
| [Servicio de Prevención Ajeno para la Autoridad Portuaria de Las Palmas.](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=cocDVVppHgBJ8Trn0ZPzLw%3D%3D) · G-2026/12 | Consejo de Administración de la Autoridad Portuaria de Las Palmas | 2026-11-29 | 367.317,30 € | no | ninguna | Descartada por el filtro amplio: Sin señal TIC: ni CPV de la lista ni palabras clave en el título, el objeto o los lotes |
| [Suministro de material promocional y merchandising para las acciones desarrolladas por SPET, Turismo de Teneri](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=j89TSiOLduCsNfRW6APEDw%3D%3D) · 40/2026 | Consejo de Administración de Spet, Turismo de Tenerife, S.A. | 2026-11-29 | 504.854,30 € | no | ninguna | Descartada por el filtro amplio: Sin señal TIC: ni CPV de la lista ni palabras clave en el título, el objeto o los lotes |
| [Suministro, puesta en marcha y mantenimiento, durante el periodo de garantia, de tres enfriadoras con destino ](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=BskQLKKaqCLua%2Fi14w%2FPLA%3D%3D) · SUM/2026/0000216305 | Dirección del Servicio Canario de Salud | 2026-11-29 | 700.934,58 € | no | ninguna | Descartada por el filtro amplio: Sin señal TIC: ni CPV de la lista ni palabras clave en el título, el objeto o los lotes |

## Aragón · datos abiertos de contratación

- **Por qué está bloqueada:** El robots.txt de opendata.aragon.es prohíbe GA_OD_Core; los «Anuncios del perfil del contratante» terminan el 12/02/2021 porque desde entonces se publica en la Plataforma.
- **Cómo se obtiene aquí:** Los órganos de Aragón publican en la Plataforma de Contratación (feeds 643 y 1143): registros cuyo código postal o NUTS es de Aragón.
- **Resultado:** 1 licitaciones, 0 con señal tecnológica (consultado el 2026-11-30T10:22:09+01:00).
- **Entrar a mano:**
  - [Ficha del conjunto «Anuncios del perfil del contratante» (API CKAN, JSON)](https://opendata.aragon.es/aod/api/3/action/package_show?id=anuncios-del-perfil-del-contratante-del-gobierno-de-aragon) · HTTP 200; datos hasta el 12/02/2021 (RV2-H3)

| Licitación | Órgano | Publicación | Sin IVA | < límite | Señal | En el pipeline |
|---|---|---|---|---|---|---|
| [Mejora de Instalaciones Deportivas en Jaraba](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=UncxUzoHVfvzAq95uGTrDQ%3D%3D) · 109/2026 | Alcalde del Ayuntamiento de Jaraba | 2026-11-29 | 49.398,33 € | sí | ninguna | Descartada por el filtro amplio: Sin señal TIC: ni CPV de la lista ni palabras clave en el título, el objeto o los lotes |

## Plataforma de Contratación · documentos que el pipeline no pudo obtener

- **Por qué está bloqueada:** El robots.txt de contrataciondelestado.es es «Disallow: /» (P-008): no se abren sus páginas con navegador automatizado. Algunos enlaces de documentos fallan en el origen (HTTP 500).
- **Cómo se obtiene aquí:** documents.json de la fecha: cada documento no descargado, con la página oficial de su expediente para abrirlo a mano.
- **Resultado:** 2 documentos, 2 con señal tecnológica (consultado el 2026-11-30T10:22:09+01:00).
- **Entrar a mano:**
  - [Plataforma de Contratación del Sector Público (buscadores de licitaciones)](https://contrataciondelestado.es/wps/portal/plataforma) · Enlazada desde contratacion.jcyl.es (RV2-H3); robots.txt «Disallow: /» para rastreadores

| Licitación | Órgano | Publicación | Sin IVA | < límite | Señal | En el pipeline |
|---|---|---|---|---|---|---|
| [12 PPT AM Simulacion 2026 UME.pdf — Acuerdo Marco para el suministro de sistemas de simulación para la instruc](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=nvy5Rq5xChq8ebB%2FXTwy0A%3D%3D) · 2026/SP03038000/00003276E | Jefatura de la Sección de Asuntos Económicos de la Unidad Militar de Emergencias | 2026-11-29 | 0,00 € | — | cpv | Excluida: Suministro de hardware o equipamiento |
| [41 PCAP AM ATLANTIS N2.pdf — Acuerdo Marco para el suministro de sistemas de simulación para la instrucción y ](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=nvy5Rq5xChq8ebB%2FXTwy0A%3D%3D) · 2026/SP03038000/00003276E | Jefatura de la Sección de Asuntos Económicos de la Unidad Militar de Emergencias | 2026-11-29 | 0,00 € | — | cpv | Excluida: Suministro de hardware o equipamiento |
