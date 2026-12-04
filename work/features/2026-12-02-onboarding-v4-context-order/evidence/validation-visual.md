# Validación visual del orden

Fecha: 2026-12-02. Chrome headless, recursos reales del release y servidor local con el expediente sintético de la regresión existente. Comprobación puntual mediante `.runtime/context-order-visual/check.mjs`; sin cambios de código ni pruebas permanentes.

| Vista | Fuente, coordenadas verticales | Archivos | Recursos | Resultado |
|---|---|---|---|---|
| Escritorio, 1440 × 1100 | 433–858 | 876–1435 | 1457–1715 | Orden correcto |
| Móvil, 390 × 844 | 544–1029 | 1047–1611 | 1633–1895 | Orden correcto |
| Manual sin Azure, móvil | 544–856 | 874–1241 | No corresponde | Introducción seguida de archivos |

Se observó un único punto de montaje de archivos en las tres vistas, sin desbordamiento horizontal. El expediente Azure mantiene los 14 adjuntos sintéticos y su lista compacta. Se abrió un adjunto y se comprobó su texto; «Ver grafo» y «Volver a archivos» alternaron correctamente. Tras recargar, el panel de archivos siguió inmediatamente después del panel de Azure. No hubo excepciones de navegador.

Capturas inspeccionadas: [escritorio](context-order-desktop.png), [móvil](context-order-mobile.png), [manual sin Azure](context-order-manual-mobile.png). La guía se cerró con su botón existente antes de capturar. El estado «Hermes · Conexión sin confirmar» corresponde al servidor sintético, que no tiene una conexión productiva; esta validación no prueba conectividad del agente.

Mediciones y acciones: [visual-measurements.json](visual-measurements.json).
