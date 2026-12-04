# Evidencia UI: herencia V3 en V4

Fecha: 2026-11-26. H02-test / H02-impl del plan `../v3-inheritance-plan.md`, dentro de REQ-003, REQ-008 y REQ-010 aprobados. Fixtures sintéticos; sin llamadas a Azure corporativo ni inferencia externa.

## RED → GREEN observado

| Par | Estado | Comando | Salida observada |
|---|---|---|---|
| H02-context | RED | `node --test test/v4-ui-inheritance.test.js` | 6 pruebas, 0 pass, 6 fail. Aserciones: proyección de texto y enlace todavía ausentes; Contexto no era primer paso; resumen seguía en JSON; faltaban selección de guía por fuente y control de revisión exacta. Sin errores de sintaxis/importación. |
| H02-context | GREEN | `node --test test/v4-ui-inheritance.test.js` | 6 pruebas, 6 pass, 0 fail, 45.6 ms. |
| H02-derived-binding | RED | `node --test test/v4-ui-inheritance.test.js` | 8 pruebas, 6 pass, 2 fail. Una propuesta aún permitía incorporar después de guardar una guía nueva; faltaba comprobación de reemplazo del resumen incluido. |
| H02-derived-binding + regresión UI/Chrome | GREEN | `node --test test/v4-ui.test.js test/v4-ui-inheritance.test.js test/v4-browser.test.js` | 19 pruebas, 19 pass, 0 fail, 5652.7 ms. Chrome real con CDP, sin librerías nuevas; 0 excepciones de ejecución. |

La prueba previa que esperaba acciones IA al pie de Funcional se trasladó a Contexto, siguiendo el cambio de ubicación autorizado. Conserva la expectativa: una ficha manual no puede inferir sin fuente compatible aunque exista adaptador.

## Comportamiento comprobado

- Entrada a expediente e importación: Contexto → Funcional → Preguntas → Revisión → Entrega, con Historial transversal. Cinco pasos visibles en desktop y móvil. Navegar conserva el borrador funcional y no cambia la revisión persistida ni la aceptación.
- Fuente Azure: texto normalizado sin insertar HTML de origen; enlace canónico validado contra organización, proyecto e ID; raíz/hijos, comentarios parciales y adjuntos. Metadatos no se presentan como lectura o análisis. Original completo accesible como evidencia secundaria.
- Resumen y propuesta: grupos legibles, citas y límites. Aporte de adjuntos solo asociado a texto extraído. La guía guardada se selecciona por fuente actual; el resumen incluido exige coincidencia exacta de propuesta, versión, salida y fuente revisadas.
- Copiar instrucción deja texto editable y no cambia la revisión ni llama al proveedor. Vista previa bloqueada ante guía pendiente. Cancelar la navegación conserva ese texto. Guardar guía es una acción explícita separada de generar.
- Las acciones de incorporación se deshabilitan ante cambios de fuente, versión funcional, guía guardada o resumen incluido. La UI explica el motivo con metadata existente; el servidor conserva la comprobación autoritativa de integridad y vigencia.
- Regresión completa en Chrome: dos expedientes independientes, campos/criterios/escenarios, responsables, pregunta propia de QA, comentario de revisión, aceptación de criterio y funcional por persona distinta, entrega, conflicto concurrente conservando borrador, teclado e importación/IA/adopción explícitas. Generar no modifica funcional; incorporar no acepta.
- Ancho de 1440 y 390 px sin desbordamiento horizontal, incluidos cinco pasos y Contexto. Una inferencia de transporte sintético explícita en el recorrido; ninguna al leer, navegar, editar, revisar, copiar o guardar guía.

## Evidencia visual

Capturas inspeccionadas visualmente. Datos e identidades sintéticos, con aviso visible de revisión local.

- [Contexto desktop y recorrido de cinco pasos](screenshots/v4-inherited-context-desktop.png)
- [Contexto móvil y recorrido de cinco pasos](screenshots/v4-inherited-context-mobile.png)

El servidor sirve el nuevo módulo estático `context.js`; no se añadieron APIs, modelos, roles ni dependencias. Estas pruebas no demuestran disponibilidad de conexiones corporativas o publicación: esa verificación corresponde al runtime/despliegue de la feature.
