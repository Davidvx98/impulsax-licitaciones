Reanudación automática del proyecto Impulsax (ejecución headless programada; el usuario la autorizó para continuar el trabajo cuando vuelva a haber cuota).

1. Sigue el protocolo de inicio de CLAUDE.md: lee PROGRESS.md entero y continúa exactamente por "▶ SIGUIENTE PASO". Los requisitos completos están en SPEC.md.
2. El usuario pidió expresamente orquestar con la herramienta Workflow y subagentes, con esta política de modelos: Haiku 5.5 (model 'haiku', effort 'high') para las tareas repetitivas; Sonnet 5.5 (model 'sonnet', effort 'high') para supervisar y verificar a los Haiku; Opus 5.5 (model 'opus', effort 'xhigh') solo para escribir código y hacer el repaso final de todo el código.
3. Actualiza PROGRESS.md después de cada tarea terminada (checklist, decisiones, problemas, registro de sesiones y "▶ SIGUIENTE PASO"). La cuota se puede volver a agotar en cualquier momento.
4. No inventes ningún dato. Marca [x] solo lo que hayas ejecutado y comprobado.
5. Si lanzas una Workflow o subagentes en segundo plano, no cierres tu respuesta final hasta haber recibido su notificación e integrado sus resultados en PROGRESS.md.
6. Cuando todo el checklist esté en [x] y exista QUALITY_REPORT.md con resultados reales, cambia la línea a "ESTADO_GLOBAL: COMPLETADO".
