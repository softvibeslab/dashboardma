# T04 — evidencia de interfaz y conexión al servidor

Datos exclusivamente sintéticos. Los porcentajes del fixture visual son ejemplos; en la aplicación se usa `view.stageProgress` del servidor.

| Prueba | RED observado | GREEN observado |
|---|---|---|
| Control de etapa, checklist/CTA/ruta, CP y selección | `ui-red.txt`: 5 fallos de comportamiento antes de implementar los controles | `ui-green.txt`: 17 pruebas unitarias y de actividad aprobadas, 0 fallos |
| Explicar detalles incorporados y recuperar actividad incierta | `ui-details-red.txt`: no explicaba detalle guardado y conservaba un estado incierto tras observar el job | Incluidas en `ui-green.txt` |
| Mostrar detalle obsoleto y proteger un formulario CP con borrador local | `ui-stale-draft-red.txt`: faltaba aviso de vigencia; el formulario ocultaba el error de borrador sin guardar | Unidad y navegador aprobados |
| Unificar Enriquecer funcional del chat | `ui-chat-shortcut-red.txt`: el botón enviaba el flujo puntual y no abría la confirmación del enriquecimiento completo | Navegador aprobado: abre confirmación, 0 POST, conserva compositor |
| Reanudación cuya respuesta se perdió | `ui-resume-red.txt`: el indicador quedaba fallido aunque el servidor confirmó la reanudación | Unidad aprobada: pasa a trabajando con una sola actividad |

Comando unitario final:

```sh
node --test test/v4-ecosystem-ui.test.js test/v4-hermes-activity.test.js
```

Comando de navegador final:

```sh
V4_ECOSYSTEM_SCREENSHOTS=work/features/2026-12-02-onboarding-v4-ecosystem/evidence/screenshots node --test test/v4-chat-e2e.test.js test/v4-ecosystem-browser.test.js
```

Resultado: `ui-browser.txt`, **2 pruebas Chrome aprobadas, 0 fallos**. Incluyen:

- UI completa con fixture de API: porcentaje exacto del servidor; valor no evaluable; foco al campo; CTA de análisis sin enviar; guía en compositor; confirmación desde chat sin perder el borrador; respuesta de inicio perdida recuperada por GET sin duplicar la inferencia; finalización diferida mientras hay otro diálogo; preservación de edición funcional; rechazo visible de aplicar/registrar CP mientras hay borrador; selección por operación, sección y pregunta; texto del modelo escapado; formularios CP0/CP3/CP4 con tipo de evidencia/CP5/decisión; exportación; diálogo con teclado y ancho de 390 px sin desbordamiento.
- Chrome → servidor HTTP real → persistencia real con proveedor Hermes determinista: conversación y aplicación previa, resumen conservado, acceso Generar propuesta redirigido al pipeline de ocho etapas, DTO con cinco etapas y seis CP, selección de campo y detalle guardada una vez, estado parcialmente incorporado, ningún CP aprobado automáticamente y explicación del recibo en Hermes.

La prueba existente `v4-chat-e2e.test.js` se actualizó al nuevo contrato: el enriquecimiento completo vive en `view.ecosystem.jobs`, mientras el resumen conserva `case.proposals`. Se cierra el popup del resumen antes de abrir el siguiente. La expectativa de aplicación reconoce `partially-applied` porque la selección de la prueba omite otros apartados propuestos.

Capturas inspeccionadas:

- `screenshots/stage-desktop.png`: cinco porcentajes, bloqueante, botones y ruta; guía inicial oculta.
- `screenshots/stage-mobile.png`: navegación y control de etapa a 390 px.
- `screenshots/proposal-desktop.png`: diferencias y fuente literal escapada.
- `screenshots/proposal-mobile.png`: preguntas por área y selección, dentro del ancho disponible.
- `screenshots/checkpoints-desktop.png`: documento y decisión por versión.
- `screenshots/real-server-applied.png`: recibo real del servidor reflejado en la ficha y explicación de Hermes.

`node --check` pasó para los tres módulos productivos modificados y `git diff --check` no reportó problemas. La validación integral y la publicación corresponden al cierre CP4/CP5 de la iniciativa.
