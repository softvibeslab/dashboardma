# Demo guiada sobre la aplicación real

El onboarding acompaña el expediente abierto con ocho escenas y notas de presentación. La aplicación conserva la sesión, los permisos, la versión y las fuentes existentes.

[Iniciar onboarding en vivo](https://iamobilityappsinc.com/dashboard/onboarding-v4/?liveDemo=1#case/8b45be19-9fe9-432b-8924-fd40d5a92121/context) · [Dashboard y evidencias](../2026-12-08-enrich-agent-handoff/dashboard.html) · [Wireframe](design/wireframe.svg) · [Flujo](design/flow.md).

Publicado y comprobado con sesión corporativa el 8 de diciembre de 2026. El enlace requiere la sesión corporativa y acceso al expediente.

## Presentación de 8–10 minutos

| Escena | Tiempo | Qué mostrar |
|---|---|---|
| Contexto | 1 min | Origen, fuentes y personas del caso abierto. |
| Reporte | 1:30 min | Informe y versiones disponibles; publicación separada de incorporación. |
| Funcional | 1 min | Necesidad, alcance, criterios y escenarios incorporados. |
| Preguntas | 1 min | Responsables, respuestas y pendientes del equipo. |
| Revisión | 1 min | Controles y aceptación humana según permisos. |
| Entrega | 1 min | Condiciones reales del relevo técnico. |
| Guía del reporte | 1 min | Orientación del reporte vigente y sus siguientes pasos. |
| Hermes | 1 min | Consulta preparada con contexto; el presentador decide cuándo enviarla. |

**Uso:** abre el enlace en el perfil de Chrome con tu sesión. También puedes abrir cualquier expediente autorizado y pulsar **Demo guiada**. Elige una escena o **Siguiente**; el coach navega a la pantalla correspondiente. **Minimizar** deja más espacio. **Cerrar demo** termina el recorrido; el botón superior lo retoma. Al cerrar la guía o Hermes, el coach vuelve compacto.

Si existe un borrador o un diálogo abierto, el recorrido espera y conserva tu trabajo. Cambiar de expediente termina el recorrido anterior. Las pantallas visitadas son progreso de presentación, no aprobación del requerimiento. El tour sólo consulta; las acciones operativas siguen disponibles en sus controles habituales.

En móvil empieza compacto y se expande cuando lo necesitas. El dashboard documental sigue siendo el respaldo local: contiene diagramas, fuentes y evidencia, y su botón principal abre la aplicación real en otra pestaña.

## Trazabilidad

[FTD y TRUST 5](ftd.md) · [Preparación de publicación](evidence/preflight-readiness.md). Las capturas locales usan datos sintéticos. [Publicación verificada](evidence/deployment-result.json) y [UAT con sesión real](evidence/production-uat-readonly.md). Suite V4: 696/696; smoke público: 7/7; tres assets iguales al commit publicado `22b42c19`.
