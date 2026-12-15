# SPEC — Enunciado original completo (fuente de verdad de requisitos)

> Copia literal del encargo. No editar salvo para corregir erratas evidentes. El seguimiento del avance de cada punto está en `PROGRESS.md`.

> **Objetivo cambiado el 15/12/2026 (D-031).** El proyecto ya no es para Impulsax: busca licitaciones de 15.000 € o menos sin IVA (2.000 € hasta D-034) (webs y CMS, software a medida, IA y automatización) que el usuario pueda hacer como autónomo. Donde este enunciado diga otra cosa, mandan `CLAUDE.md › Objetivo vigente` y las decisiones D-030 a D-034 de `PROGRESS.md`. El texto de abajo se conserva como estaba.

PROYECTO: IMPULSAX — EXPLORADOR INTELIGENTE DE LICITACIONES PÚBLICAS

## 1. Contexto del proyecto
Estamos realizando una prueba técnica para un puesto de trabajo en Impulsax, empresa que trabaja para administraciones públicas y se presenta habitualmente a licitaciones.
La empresa busca un perfil AI-First capaz de utilizar inteligencia artificial, agentes, scraping, programación y automatización para detectar oportunidades de contratación pública, analizar pliegos y facilitar la preparación de ofertas.
La prueba técnica consiste exactamente en lo siguiente:
Saca todas las licitaciones publicadas el 24 de noviembre de 2026 en España relacionadas con desarrollo web, software e inteligencia artificial, con un importe inferior a 70.000 €.
Para cada licitación se necesitan sus datos básicos (número de expediente, órgano de contratación, título y enlace directo) y estos cuatro bloques extraídos directamente de los pliegos PCAP/PPT:
- Qué piden: objeto y trabajos, en 3-4 líneas.
- Cuánto pagan: importe sin y con IVA, duración, prórrogas y forma de pago.
- Baremo: tabla con criterio, puntos y cómo se calcula, incluyendo la fórmula del precio y el criterio de anormalidad o baja temeraria.
- Cierre: fecha y hora exactas y dónde se presenta.

La empresa comprobará los resultados contra la lista real de licitaciones de ese día. Por tanto, la exhaustividad, precisión y veracidad de los datos son absolutamente prioritarias.
No quiero entregar únicamente un documento o una hoja de cálculo. Quiero desarrollar una plataforma web funcional, visual, profesional y reutilizable que demuestre nuestra capacidad para automatizar todo este proceso.

## 2. Instrucciones generales de trabajo
Actúa como arquitecto de software senior, ingeniero de datos, especialista en scraping, desarrollador full-stack y coordinador de agentes de inteligencia artificial.
Tienes autorización para desarrollar el proyecto completo dentro del directorio de trabajo, crear archivos, instalar dependencias necesarias, ejecutar scripts, investigar documentación pública, realizar pruebas y corregir errores.
Antes de comenzar:
1. Inspecciona el directorio de trabajo.
2. Investiga las fuentes oficiales disponibles y sus formatos reales.
3. Diseña un plan de desarrollo por fases.
4. Divide las tareas entre agentes especializados cuando sea posible.
5. Crea un archivo CLAUDE.md con las reglas permanentes del proyecto.
6. Crea un archivo PROGRESS.md para registrar avances, problemas y decisiones.
7. Comienza la implementación y no te quedes únicamente en la planificación.

Trabaja de forma autónoma. No solicites confirmación para decisiones técnicas menores. Documenta las decisiones importantes y continúa siempre que exista una alternativa razonable.
No des por terminada ninguna fase hasta haber realizado las comprobaciones correspondientes.

## 3. Stack tecnológico
Utiliza preferentemente:
- Astro como framework principal.
- CSS nativo para el diseño visual.
- TypeScript para la lógica y los modelos de datos.
- Node.js para los scripts, extracción y orquestación.
- Python cuando resulte más eficiente para procesar documentos o grandes volúmenes de información.
- Puppeteer o Playwright únicamente cuando sea necesario utilizar un navegador automatizado.
- SQLite para persistencia, caché y auditoría.
- JSON como formato de intercambio entre el extractor y Astro.
- Zod para validar estructuras de datos.
- PyMuPDF para la extracción de texto de PDF.
- OCR únicamente cuando los documentos sean escaneados y no dispongan de texto extraíble.

Evita añadir frameworks y dependencias innecesarias.
No utilices React, Vue, Angular o Tailwind salvo que exista una necesidad técnica suficientemente justificada.
La web deberá poder compilarse como sitio estático y desplegarse posteriormente en Cloudflare Pages o servicios equivalentes, sin exponer credenciales ni claves privadas.
El pipeline de extracción y análisis se ejecutará independientemente del frontend.

## 4. Investigación de fuentes oficiales
Antes de desarrollar el scraper, investiga exhaustivamente las fuentes oficiales españolas de contratación pública.
Fuentes principales:
- Plataforma de Contratación del Sector Público: https://contrataciondelestado.es/
- Portal de datos abiertos del Ministerio de Hacienda.
- Datos abiertos y sindicación de PLACSP.
- Plataformas autonómicas de contratación.
- Plataformas autonómicas agregadas a PLACSP.
- TED, Tenders Electronic Daily: https://ted.europa.eu/es/
- BOE y otros boletines oficiales cuando corresponda.

Investiga especialmente:
- Ficheros ATOM.
- Ficheros XML.
- Archivos ZIP históricos y mensuales.
- Servicios oficiales de sindicación.
- Especificaciones técnicas CODICE.
- Endpoints públicos documentados.
- Enlaces directos a expedientes y documentos.
- Frecuencia de actualización de los datos.
- Diferencias entre expedientes, anuncios y actualizaciones.
- Cobertura de plataformas autonómicas.
- Disponibilidad de contratos menores y lotes.

Verifica que las URL y endpoints funcionan realmente. No inventes rutas, servicios ni estructuras XML.
Crea un documento SOURCES.md que recoja todas las fuentes, sus formatos, enlaces, cobertura y limitaciones.

## 5. Estrategia de extracción de datos
La extracción debe seguir este orden de prioridad:
1. Datos abiertos oficiales estructurados.
2. API y endpoints públicos documentados.
3. Descarga de archivos ATOM, XML y ZIP.
4. Peticiones HTTP convencionales.
5. Extracción de HTML mediante selectores.
6. Automatización mediante Puppeteer o Playwright cuando sea imprescindible y esté permitida.

No utilices un navegador completo si los datos pueden obtenerse directamente mediante scripts.
Implementa:
- Procesamiento por lotes.
- Concurrencia controlada.
- Caché local.
- Reintentos con espera progresiva.
- Límites razonables de peticiones.
- Recuperación de ejecuciones interrumpidas.
- Detección de duplicados.
- Registro detallado de errores.
- Validación de archivos descargados.
- Verificación de enlaces.
- Identificación de documentos modificados.
- Conservación de los datos originales.

Respeta las condiciones de acceso de cada fuente. Si una fuente impide la extracción automatizada, busca alternativas oficiales o registra la limitación sin falsear la cobertura.
El extractor debe ser reutilizable para cualquier fecha y presupuesto, no estar desarrollado exclusivamente para el día de la prueba.

## 6. Reglas de búsqueda y filtrado
Parámetros iniciales:
- Fecha: 24/11/2026.
- Ámbito geográfico: España.
- Presupuesto: estrictamente inferior a 70.000 €.
- Categorías principales: desarrollo web, software e inteligencia artificial.

Como criterio provisional, utiliza el presupuesto sin IVA. Conserva también el importe con IVA y el valor estimado para poder modificar el criterio posteriormente.
Utiliza la fecha de publicación inicial del anuncio de licitación, no simplemente la fecha de actualización del expediente.
Analiza por separado:
- Rectificaciones publicadas ese día.
- Contratos menores que admitan presentación de ofertas.
- Lotes inferiores a 70.000 € pertenecientes a expedientes superiores a dicho importe.
- Licitaciones con importes ambiguos o incompletos.
- Expedientes potencialmente relevantes que no puedan verificarse.

No elimines estos casos definitivamente. Guárdalos para revisión y preséntalos en un apartado separado cuando corresponda.

### Búsqueda por CPV
Investiga los códigos CPV oficiales y utiliza sus familias y descendientes, especialmente:
- 48000000 — Software y sistemas de información.
- 72000000 — Servicios de tecnologías de la información.
- 72200000 — Programación y consultoría de software.
- 72212000 — Programación de software de aplicación.
- 72230000 — Desarrollo de software personalizado.
- 72260000 — Servicios relacionados con software.
- 72262000 — Desarrollo de software.
- 72263000 — Implementación de software.
- 72267000 — Mantenimiento de software.
- 72300000 — Servicios relacionados con datos.
- 72316000 — Análisis de datos.
- 72413000 — Diseño de sitios web.
- 72415000 — Hospedaje y explotación de sitios web.
- 72500000 — Servicios informáticos.

Estos códigos son orientativos. Amplía la lista tras investigar la clasificación oficial.
No consideres que pertenecer a un CPV informático significa automáticamente que la licitación encaja.

### Búsqueda semántica y palabras clave
Busca también mediante términos relacionados con:
- Desarrollo web.
- Portales web.
- WordPress y CMS.
- Sedes electrónicas.
- Software y aplicaciones informáticas.
- Aplicaciones móviles.
- ERP y CRM.
- Inteligencia artificial.
- Machine learning.
- Chatbots.
- LLM y RAG.
- Agentes de IA.
- Automatización y RPA.
- Digitalización.
- Integraciones y API.
- Bases de datos.
- Análisis de datos.
- SaaS.
- Mantenimiento evolutivo.
- Plataformas digitales.

Incluye equivalentes en catalán, valenciano, gallego y euskera.
El filtrado inicial debe ser suficientemente amplio para minimizar falsos negativos.
Después, utiliza análisis semántico mediante IA para determinar si el objeto contractual realmente encaja.
Excluye suministros de hardware, telecomunicaciones, licencias sin trabajos relevantes de software y otros servicios informáticos que no cumplan el objeto de la prueba, dejando constancia del motivo.

## 7. Descarga y análisis de documentación
Para cada expediente seleccionado, localiza y descarga:
- PCAP: Pliego de Cláusulas Administrativas Particulares.
- PPT: Pliego de Prescripciones Técnicas.
- Anuncio de licitación.
- Anexos.
- Cuadros de características.
- Rectificaciones.
- Documentación complementaria relevante.

Ten en cuenta que algunas administraciones utilizan nombres diferentes para estos documentos.
Analiza tanto el contenido textual como las tablas, fórmulas matemáticas e imágenes que contengan información relevante.
No inventes información cuando un documento no esté disponible.
Diferencia claramente:
- Información verificada.
- Información no especificada.
- Información no disponible.
- Información contradictoria.
- Información pendiente de revisión.

Cada dato importante debe tener asociada una referencia a su documento original, página, apartado o cláusula.
Cuando sea posible, permite abrir directamente la página correspondiente del PDF desde la web.
Conserva los documentos originales y su URL oficial.

## 8. Información obligatoria de cada licitación
Cada expediente tendrá una estructura de datos normalizada que incluya los siguientes bloques.

### Datos básicos
- Identificador interno único.
- Número de expediente.
- Título oficial completo.
- Título resumido para la interfaz.
- Órgano de contratación.
- Administración contratante.
- Comunidad autónoma.
- Provincia.
- Localización.
- Fecha de publicación inicial.
- Estado del expediente.
- Procedimiento de contratación.
- Códigos CPV.
- Categorías y subcategorías.
- Enlace directo al expediente oficial.
- Plataforma de procedencia.

### Bloque 1. Qué piden
Resumen de 3-4 líneas, claro y preciso, basado directamente en los pliegos.
Incluye adicionalmente, cuando corresponda:
- Trabajos principales.
- Funcionalidades solicitadas.
- Tecnologías obligatorias.
- Entregables.
- Integraciones.
- Mantenimiento.
- Formación.
- Requisitos de accesibilidad.
- Requisitos de seguridad.
- Recursos humanos exigidos.

El resumen debe permitir comprender rápidamente el trabajo que requiere la licitación.

### Bloque 2. Cuánto pagan
- Presupuesto sin IVA.
- Importe del IVA.
- Tipo de IVA.
- Presupuesto con IVA.
- Valor estimado del contrato.
- Duración.
- Plazo de ejecución.
- Prórrogas y duración de las mismas.
- Forma de pago.
- Pagos parciales.
- Hitos de facturación.
- Garantías exigidas.

No confundas presupuesto base, valor estimado e importe de adjudicación.

### Bloque 3. Baremo
Extrae todos los criterios de adjudicación y represéntalos en una tabla con:

| Criterio | Puntos máximos | Cómo se calcula | Fuente |
|---|---|---|---|

Incluye:
- Criterios económicos.
- Criterios técnicos.
- Criterios automáticos.
- Criterios sujetos a juicio de valor.
- Mejoras.
- Experiencia adicional.
- Umbrales mínimos.
- Subcriterios.
- Fórmula exacta del precio.
- Definición de las variables de la fórmula.
- Reglas de redondeo.
- Criterio de anormalidad o baja temeraria.
- Procedimiento aplicable a ofertas anormalmente bajas.

No simplifiques una fórmula hasta alterar su significado.
Comprueba que la suma de puntos coincide con lo establecido en los pliegos. No presupongas que todos los expedientes se valoran sobre 100 puntos.
Si el pliego remite a una norma jurídica para determinar la anormalidad, identifica la referencia exacta y diferencia lo que dice el pliego de la explicación normativa adicional.

### Bloque 4. Cierre
- Fecha límite exacta.
- Hora límite exacta.
- Zona horaria cuando proceda.
- Días y horas restantes.
- Estado abierto o cerrado.
- Plataforma de presentación.
- Enlace directo de presentación, si existe.
- Procedimiento de presentación.
- Documentación requerida.

Comprueba las posibles rectificaciones de plazo.

### Bloque adicional. Solvencia y requisitos
Extrae también:
- Solvencia económica.
- Solvencia técnica.
- Experiencia previa.
- Certificaciones obligatorias.
- Personal mínimo.
- Titulaciones.
- Inscripción en registros cuando proceda.
- Requisitos de seguridad y ENS.
- Garantías.
- Condiciones que puedan impedir presentarse.

Este bloque es importante para evaluar la viabilidad real de una oportunidad.

## 9. Clasificación de las licitaciones
Cada expediente podrá pertenecer a varias categorías.
Categorías principales:
- Desarrollo web.
- Software.
- Inteligencia artificial.
- Automatización.
- Mantenimiento.
- Datos.
- SaaS e integraciones.

Subcategorías posibles:
- WordPress.
- CMS.
- Aplicaciones web.
- Aplicaciones móviles.
- ERP.
- CRM.
- Chatbots.
- LLM.
- RAG.
- Agentes de IA.
- Machine learning.
- API.
- RPA.
- Bases de datos.
- ETL.
- Scraping.
- Accesibilidad.
- Digitalización.
- Mantenimiento evolutivo.

Asigna las categorías basándote en el objeto real del contrato y no exclusivamente en el título.

## 10. Sistema de valoración de dificultad
Implementa una valoración de dificultad del 1 al 10 mediante análisis de los pliegos.
La puntuación global se calculará mediante los siguientes factores:

| Factor | Peso |
|---|---|
| Complejidad técnica | 30 % |
| Solvencia y requisitos administrativos | 20 % |
| Integraciones y dependencias externas | 15 % |
| Carga de trabajo y entregables | 15 % |
| Plazo de ejecución | 10 % |
| Complejidad de preparación de la oferta | 10 % |

Cada factor tendrá una puntuación individual, una justificación y referencias a los requisitos que la sustentan.
Clasificación:
- 1-2: Muy fácil.
- 3-4: Fácil.
- 5-6: Dificultad media.
- 7-8: Difícil.
- 9-10: Muy difícil.

Utiliza colores progresivos desde verde hasta rojo para representar la dificultad.
Diferencia tres conceptos:
1. Dificultad técnica de ejecutar el proyecto.
2. Dificultad administrativa para presentarse.
3. Dificultad global.

Un proyecto sencillo técnicamente puede exigir certificaciones o experiencia previa que dificulten enormemente la presentación de una oferta.
Identifica expresamente los posibles requisitos excluyentes. No los ocultes detrás de una puntuación media favorable.
No afirmes que Impulsax cumple o incumple requisitos concretos si no disponemos de información suficiente sobre la empresa.
No interpretes una licitación como difícil únicamente porque tenga un presupuesto elevado o esté relacionada con inteligencia artificial.
Si faltan documentos relevantes, muestra una valoración provisional o indeterminada.
Las puntuaciones son estimaciones propias del sistema, no datos oficiales de la licitación.

## 11. Diseño de la web
Desarrolla una one page con Astro y CSS nativo.
Título principal:
IMPULSAX — Explorador de Licitaciones Públicas
Subtítulo:
Inteligencia, análisis y automatización de contratación pública.
Quiero una interfaz profesional, moderna, minimalista, empresarial y muy visual.
No quiero una web corporativa comercial tradicional ni una landing page genérica.
Tampoco quiero menús laterales, navegación innecesaria, grandes encabezados promocionales ni un exceso de componentes decorativos.
El objetivo es que una persona pueda identificar rápidamente qué licitaciones le interesan y consultar toda la información sin abandonar la página.

### Cabecera
Debe contener:
- Nombre del proyecto.
- Fecha analizada.
- Fecha de actualización de los datos.
- Número de licitaciones encontradas.
- Presupuesto acumulado sin IVA.
- Número de licitaciones de dificultad baja.
- Número de expedientes completamente verificados.

Calcula todas las estadísticas utilizando los datos reales.

### Barra de búsqueda y filtros
Implementa:
- Búsqueda por título.
- Búsqueda por expediente.
- Búsqueda por órgano de contratación.
- Filtro por categoría.
- Filtro por subcategoría.
- Filtro por dificultad técnica.
- Filtro por dificultad administrativa.
- Filtro por dificultad global.
- Filtro por presupuesto mínimo y máximo.
- Filtro por comunidad autónoma.
- Filtro por duración.
- Filtro por estado.
- Filtro por fecha de cierre.

Opciones de ordenación:
- Menor dificultad.
- Mayor dificultad.
- Mayor presupuesto.
- Menor presupuesto.
- Cierre más próximo.
- Cierre más lejano.
- Orden alfabético.
- Duración del contrato.

Por defecto, ordena las licitaciones desde menor a mayor dificultad global, utilizando el cierre más próximo como criterio secundario. Las dificultades indeterminadas irán al final.
Los filtros deben funcionar instantáneamente sin recargar la página.

### Fichas individuales
Cada licitación tendrá una ficha independiente.
En su vista resumida debe aparecer:
- Título de la licitación.
- Número de expediente.
- Órgano de contratación.
- Categorías.
- Presupuesto sin IVA.
- Presupuesto con IVA.
- Duración.
- Fecha y hora de cierre.
- Tiempo restante.
- Dificultad global del 1 al 10.
- Indicador visual de dificultad.
- Resumen del objeto.
- Enlace al expediente oficial.
- Botón para desplegar toda la información.

Al desplegar la ficha se mostrarán:
1. Qué piden.
2. Cuánto pagan.
3. Baremo de adjudicación.
4. Fórmula económica.
5. Baja temeraria.
6. Cierre y presentación.
7. Solvencia y requisitos.
8. Análisis de dificultad.
9. Documentación oficial.

Todas las fichas tendrán la misma estructura para facilitar su comparación.
La tabla de criterios de adjudicación debe ser especialmente legible.
Representa visualmente el reparto de puntos mediante barras horizontales, indicando claramente cuánto pesa el precio, la propuesta técnica y las mejoras.
Las fórmulas matemáticas deben mostrarse de forma clara, conservando la expresión original.
Incluye enlaces directos a los PDF y a las cláusulas correspondientes.

### Estética
Utiliza:
- Fondo gris muy claro.
- Fichas blancas.
- Azul oscuro como color corporativo.
- Tipografía profesional y legible.
- Bordes suaves.
- Sombras discretas.
- Iconografía coherente.
- Espaciado generoso.
- Animaciones mínimas.
- Colores semánticos para los niveles de dificultad.

La interfaz deberá funcionar correctamente en ordenador, tablet y móvil.
Prioriza la densidad de información, la legibilidad, la accesibilidad y la velocidad.
No utilices datos ficticios en la versión final.

## 12. Auditoría y transparencia
Incluye al final de la one page un apartado desplegable denominado Metodología y cobertura de datos.
Debe mostrar:
- Fuentes consultadas.
- Fecha de consulta.
- Registros procesados por fuente.
- Expedientes únicos.
- Duplicados eliminados.
- Expedientes descartados.
- Motivos de descarte.
- Expedientes seleccionados.
- Documentos descargados.
- Documentos analizados.
- Documentos no disponibles.
- Errores de extracción.
- Licitaciones pendientes de revisión.
- Limitaciones de cobertura.

Diferencia claramente entre datos oficiales y valoraciones generadas mediante IA.
No declares que se han encontrado todas las licitaciones si existen fuentes inaccesibles o problemas de cobertura no resueltos.
Guarda un registro de los expedientes descartados para poder revisar posibles falsos negativos.

## 13. Organización de agentes
Utiliza subagentes especializados en paralelo cuando las herramientas disponibles lo permitan.
- Agente 1 — Investigación de fuentes: investiga PLACSP, datos abiertos, plataformas autonómicas, TED, documentación técnica y mecanismos oficiales de acceso.
- Agente 2 — Extracción de datos: desarrolla los scripts de descarga, procesamiento XML/ATOM, normalización, filtrado, caché y deduplicación.
- Agente 3 — Clasificación: investiga los CPV, palabras clave, relevancia semántica, categorías y posibles falsos negativos.
- Agente 4 — Análisis administrativo: analiza PCAP, presupuestos, solvencia, fórmulas de precio, criterios de adjudicación, bajas temerarias y plazos.
- Agente 5 — Análisis técnico: analiza PPT, entregables, tecnologías, funcionalidades, integraciones y dificultad.
- Agente 6 — Frontend: desarrolla la interfaz Astro, CSS, filtros, fichas, tablas y diseño responsive.
- Agente 7 — Auditoría: realiza una revisión independiente de los resultados y contrasta cada expediente con las fuentes originales.
- Agente principal: coordina el trabajo, establece contratos de datos, resuelve conflictos, integra los resultados y garantiza que el proyecto funciona correctamente.

Evita que varios agentes modifiquen simultáneamente los mismos archivos.
Utiliza agentes o modelos económicos para tareas repetitivas y reserva los modelos con mayor capacidad de razonamiento para documentos complejos, fórmulas y auditoría.
Si no hay una API de IA configurada, utiliza las capacidades disponibles de Claude Code para analizar los documentos y persiste los resultados estructurados.
No conviertas la disponibilidad de una API externa de pago en un requisito obligatorio para visualizar el proyecto.

## 14. Estructura orientativa del repositorio
```
impulsax-licitaciones/
├── src/
│   ├── pages/
│   │   └── index.astro
│   ├── components/
│   │   ├── Header.astro
│   │   ├── Statistics.astro
│   │   ├── Filters.astro
│   │   ├── TenderCard.astro
│   │   ├── CriteriaTable.astro
│   │   ├── DifficultyScore.astro
│   │   └── SourceAudit.astro
│   ├── layouts/
│   ├── styles/
│   ├── scripts/
│   └── lib/
├── scraper/
│   ├── sources/
│   ├── parsers/
│   ├── filters/
│   ├── browser/
│   └── main.ts
├── analyzer/
│   ├── pdf/
│   ├── classification/
│   ├── administrative/
│   ├── technical/
│   └── difficulty/
├── agents/
├── data/
│   ├── raw/
│   ├── processed/
│   ├── documents/
│   ├── exports/
│   └── database.sqlite
├── public/
├── tests/
├── logs/
├── CLAUDE.md
├── PROGRESS.md
├── SOURCES.md
├── README.md
├── .env.example
├── .gitignore
├── astro.config.mjs
└── package.json
```
Puedes modificar esta estructura si existe una alternativa mejor justificada.

## 15. Automatización mediante comandos
Implementa comandos equivalentes a:
```
npm install
npm run scrape -- --date=2026-11-24 --max-budget=70000
npm run classify
npm run download-documents
npm run analyze
npm run audit
npm run export
npm run dev
npm run build
npm run test
```
Implementa también un comando que ejecute el pipeline completo:
```
npm run pipeline -- --date=2026-11-24 --max-budget=70000
```
Los scripts deberán poder ejecutarse posteriormente para otras fechas.
Evita repetir descargas y análisis cuando los datos ya estén disponibles y no hayan cambiado.

## 16. Exportación de resultados
Aunque la entrega principal será la web, permite exportar los datos a:
- JSON.
- CSV.
- Excel, si resulta viable.

El formato JSON debe estar preparado para integrarse posteriormente en un SaaS, una API o una base de datos externa.
Incluye las referencias documentales y los resultados de auditoría.

## 17. Control de calidad obligatorio
Antes de finalizar:
- Comprueba que cada expediente tiene un identificador único.
- Verifica la fecha de publicación inicial.
- Verifica los importes.
- Verifica que no existan duplicados.
- Comprueba la relevancia del objeto contractual.
- Contrasta los datos con los documentos oficiales.
- Comprueba las fórmulas económicas.
- Comprueba los criterios de anormalidad.
- Verifica la suma de puntos de adjudicación.
- Comprueba fechas y horas de cierre.
- Comprueba los enlaces.
- Revisa expedientes descartados para detectar falsos negativos.
- Prueba todos los filtros.
- Prueba todas las opciones de ordenación.
- Comprueba el diseño responsive.
- Ejecuta el proceso de compilación.
- Corrige errores de TypeScript.
- Revisa la consola del navegador.
- Comprueba que no se exponen credenciales.

Realiza una auditoría independiente antes de dar el proyecto por terminado.
Crea un informe final de calidad con los resultados reales de estas comprobaciones.

## 18. Orden de ejecución
- Fase 1: investigación exhaustiva de fuentes oficiales.
- Fase 2: desarrollo del extractor.
- Fase 3: extracción real de las licitaciones del 24/11/2026.
- Fase 4: clasificación, filtrado y deduplicación.
- Fase 5: descarga de pliegos y documentación.
- Fase 6: análisis documental y estructuración de resultados.
- Fase 7: análisis de dificultad.
- Fase 8: desarrollo de la interfaz web, que puede realizarse en paralelo con las fases anteriores.
- Fase 9: integración de los datos reales.
- Fase 10: auditoría independiente, pruebas y correcciones.
- Fase 11: compilación y preparación para el despliegue.

## 19. Resultado esperado
Al finalizar, quiero disponer de:
- Una web funcional y profesional.
- Una one page con todas las licitaciones reales que se hayan identificado y verificado.
- Fichas completas con los cuatro bloques exigidos por Impulsax.
- Clasificación por categorías.
- Valoración de dificultad justificada.
- Filtros y ordenación instantánea.
- Enlaces a las fuentes oficiales.
- Documentación original.
- Referencias documentales verificables.
- Un extractor reutilizable.
- Un sistema de análisis automatizado.
- Un registro de auditoría.
- Código limpio, mantenible y documentado.
- Instrucciones para ejecutar y desplegar el proyecto.

La web debe demostrar que no nos hemos limitado a resolver una prueba puntual, sino que hemos desarrollado una primera versión funcional de un sistema de detección y análisis de oportunidades de contratación pública.
La exactitud y exhaustividad de los datos tienen prioridad sobre cualquier aspecto estético.
No inventes expedientes, presupuestos, criterios, fórmulas, fechas, documentos ni resultados de auditoría.
No des por completada una tarea que realmente no hayas ejecutado y comprobado.
Comienza ahora inspeccionando el entorno, organizando los agentes disponibles y realizando la investigación de las fuentes oficiales. Después continúa con el desarrollo y la extracción real de los datos.
