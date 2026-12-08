# UAT corporativa del onboarding en vivo

**Fecha:** 8 de diciembre de 2026, America/Cancun. Posterior a la publicación de las 04:52.
**Release:** `22b42c19deb111ef1da8acfea10edc5c04d12cd0`.
**Entorno:** Chrome nativo, perfil MA y sesión Microsoft ya iniciada por el usuario. Caso existente `8b45be19-9fe9-432b-8924-fd40d5a92121`.

## Resultado observado

| Comprobación | Resultado |
|---|---|
| Entrada `?liveDemo=1` al caso autorizado | Abre coach con «Sesión corporativa» y escena 1 de 8; consume el parámetro. |
| Contexto | Pantalla real y título/version del expediente presentes. |
| Reporte | Ruta `/report`, escena 2 de 8 y Reporte Visitado. |
| Funcional | Ruta `/functional`, escena 3 de 8 y Funcional Visitado. |
| Preguntas | Ruta `/questions`, escena 4 de 8 y Preguntas Visitado. |
| Revisión | Ruta `/review`, escena 5 de 8 y Revisión Visitado. |
| Entrega | Ruta `/delivery`, escena 6 de 8 y Entrega Visitado. |
| Guía del reporte | Panel existente «Tu reporte está listo.»; coach cede el espacio. |
| Escape desde la guía | Regresa coach compacto en escena 7; al expandir registra 7 pantallas visitadas. |
| Hermes | Chat visible con consulta contextual preparada y botón Enviar. No se pulsa Enviar. |
| Escape desde Hermes | Chat cerrado; coach compacto en escena 8. |
| Cerrar y reabrir | Cierre visible; «Demo guiada» reabre y muestra 8 pantallas visitadas. |
| Preparación para presentar | Recarga explícita del enlace de inicio: Contexto, sesión corporativa, escena 1 de 8 y una pantalla visitada. |

Se usaron observaciones de accesibilidad y una comprobación visual en el navegador. La primera activación accesible de Reporte dejó una observación transitoria no concluyente (URL actualizada y contenido previo); se verificó la pantalla con una interacción directa y lectura posterior antes de registrar el paso como aprobado. Las demás escenas y los regresos quedaron confirmados en su estado final.

## Alcance y privacidad

La UAT consultó el expediente y el reporte existentes. No generó ni regeneró reportes, guardó campos, incorporó propuestas, respondió preguntas, asignó personas, aceptó criterios o envió mensajes. No se extrajeron cookies, tokens, correos ni contenido del cliente al repositorio. No se guardaron capturas de producción; las capturas versionadas son sintéticas y locales.

Las carreras, borradores, cambio de actor/caso y móvil a 390 px se verificaron localmente con las pruebas de controlador/integración. Esta acta no atribuye esas pruebas automatizadas a la sesión productiva. La publicación, los hashes y el smoke están en [deployment-result.json](deployment-result.json).
