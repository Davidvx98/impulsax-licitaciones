# Captura manual de licitaciones

Copia el contenido completo de [capturar-licitaciones.js](../scripts/capturar-licitaciones.js). El script lee los resultados o la ficha que ya tienes abierta y guarda un archivo JSON en el navegador. Cada ejecución captura una sola página.

## Orden rápido de captura

Para revisar una fecha concreta en Madrid, utiliza el filtro de publicación del portal antes de capturar. El listado general muestra la última actualización y el plazo de ofertas. Usa `data/exports/manual/` para las capturas pendientes de revisión.

Abre estos tres enlaces en orden. En cada ficha, abre el apartado de documentos, pulsa `Ctrl+Mayús+J`, pega el mismo [script](../scripts/capturar-licitaciones.js) y pulsa `Enter`. Guarda los JSON y los PDF que encuentres en `C:\Users\lPent\Desktop\Impulsax\data\exports\manual\`.

1. [Clubes de lectura de Madrid · 300/2026/00590](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=8B%2BBQLiuBxw3vLk2DU2Ddg%3D%3D). Busca **Estudio Económico** e **Informe sobre consulta preliminares**. Es una ficha para los dos documentos.
2. [FIIBAP · CM 100/2026](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=KUOqb2y4PIMl5NjlNci%2BtA%3D%3D). Mira si aparece **Pliego** o **Rectificación de Pliego**. Si alguno se abre con un botón de la ficha, úsalo para guardar el PDF.
3. [CACV · CMENOR/2026/CONSE/024](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=UxrTkkicklnN3k3tjedSGw%3D%3D). Busca el **informe de necesidad** y, si aparece, el **pliego técnico**. El informe devolvió un error 500 en la revisión anterior. Si vuelve a fallar, basta con la captura de la ficha.

La revisión anterior ya recuperó los dos pliegos de la UME y comprobó sus huellas contra el XML. Para Euskadi, la API oficial ya aporta el [expediente 2026/CO_MSUM/0046](https://www.contratacion.euskadi.eus/webkpe00-kpeperfi/es/contenidos/anuncio_contratacion/expjaso763114/es_doc/index.html), el único menor con plazo de ofertas hallado en la muestra sin coincidencia en los feeds consultados.

Los perfiles autonómicos de Castilla y León, Canarias y Aragón publican las licitaciones actuales en la Plataforma estatal. Sus páginas regionales enlazan a ese mismo origen y se pueden dejar fuera de esta pasada. [Castilla y León](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-26793) · [Canarias](https://www.gobiernodecanarias.org/hacienda/contratacion/perfil_contratante/) · [Aragón](https://www.aragon.es/plataforma-de-contratacion-del-sector-publico/perfil-del-contratante)

## Dónde buscar

| Fuente | Qué revisar | Entrada |
|---|---|---|
| Comunidad de Madrid | El envío automático del buscador se bloqueó. Abre el buscador y filtra por la fecha de publicación en el Portal. Para seguir oportunidades, revisa el tipo de publicación y el plazo de ofertas. El listado y las fichas tienen captura estructurada. | [Buscador de contratos](https://contratos-publicos.comunidad.madrid/contratos) · [Información oficial sobre contratos menores](https://contratos-publicos.comunidad.madrid/perfil-contratante/publicidad-contrataciones/contratos-menores) |
| Plataforma de Contratación del Sector Público | Abre la ficha de un expediente cuando falten datos o enlaces a documentos. La captura estructurada recoge los enlaces visibles de la ficha. | [FIIBAP CM 100/2026](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=KUOqb2y4PIMl5NjlNci%2BtA%3D%3D) · [CACV CMENOR/2026/CONSE/024](https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=UxrTkkicklnN3k3tjedSGw%3D%3D) |
| Castilla y León | El catálogo revisado no aportó anuncios del 24/11. La Junta enlaza a la Plataforma estatal. | [Contratación administrativa](https://contratacion.jcyl.es/web/es/contratacion-administrativa.html) |
| Canarias | El dominio antiguo no resolvía y el catálogo abierto revisado solo ofrecía adjudicaciones. Las licitaciones de sus órganos se encontraron en la Plataforma estatal. | [Buscador de la Plataforma estatal](https://contrataciondelestado.es/wps/portal/plataforma) · [Catálogo de Canarias](https://datos.canarias.es/catalogos/general/api/3/action/package_search?q=licitaciones) |
| Aragón | El conjunto autonómico de anuncios del perfil llega hasta febrero de 2021. Los anuncios actuales revisados se encontraron en la Plataforma estatal. | [Buscador de la Plataforma estatal](https://contrataciondelestado.es/wps/portal/plataforma) · [Ficha del conjunto histórico](https://opendata.aragon.es/aod/api/3/action/package_show?id=anuncios-del-perfil-del-contratante-del-gobierno-de-aragon) |
| Euskadi | La API oficial aporta los anuncios de la fecha aunque falle el buscador del catálogo. El contraste del 24/11 dio 36 anuncios de licitación, todos presentes en la Plataforma estatal. | [Portal KontratazioA](https://www.contratacion.euskadi.eus/inicio/) · [Documentación de la API](https://opendata.euskadi.eus/api-procurements/?api=procurements) |

El feed estatal 1044 excluye contratos menores de las plataformas agregadas. Las convocatorias de esos contratos con plazo para presentar ofertas son el hueco que merece revisar en el portal de origen. El 25/11 se encontró un ejemplo en Euskadi mediante su API oficial, el expediente 2026/CO_MSUM/0046. La muestra revisada no confirma un caso equivalente en Madrid. [Ficha oficial del feed 1044](https://datos.gob.es/es/catalogo/e05250001-licitaciones-publicadas-en-la-plataforma-mediante-mecanismos-de-agregacion-excluyendo-los-contratos-menores)

## Cómo guardar el archivo

1. Abre el enlace y deja en pantalla el listado de resultados o la ficha pública. Si hay pestañas plegadas con documentos, abre las que quieras recoger.
2. En Chrome o Edge, abre la consola con `Ctrl+Mayús+J`, pega el script completo y pulsa `Enter`.
3. Guarda el archivo `impulsax-*.json` de Descargas. Repite en cada página adicional o ficha de interés. Para una página con otra estructura, selecciona primero el texto público que quieras guardar y vuelve a ejecutar el script. Esa captura adjunta la URL de la página y el texto seleccionado.
4. Deja los JSON en `data/exports/manual/`. Si encuentras un pliego que se pueda descargar, guarda el PDF en la misma carpeta. El JSON recoge los enlaces públicos visibles y conserva las etiquetas de las fechas e importes tal como aparecen en la página.

Si el navegador sigue mostrando un error, informa del mensaje y del enlace. El script actúa sobre el contenido disponible en la página abierta y no inicia peticiones al portal.

## Cotejo con Impulsax

Desde la carpeta del proyecto, ejecuta el comando con la fecha que filtraste y la ruta del JSON. La fecha del ejemplo corresponde a una extracción local disponible.

```powershell
pnpm.cmd run review-capture --date=2026-11-24 '--file=C:\Users\lPent\Downloads\impulsax-madrid-archivo.json'
```

El informe queda en `data/raw/capturas-manuales/<fecha>/`, identificado por la huella SHA-256 del archivo. Coteja el enlace oficial o el número de expediente junto con el título u órgano. Un número aislado o varias coincidencias pasan a revisión. «Sin coincidencia local» significa que el expediente no se identificó en los datos guardados de la fecha elegida. Los documentos y el texto libre quedan disponibles como evidencia para revisar antes de incorporar cambios al explorador.
