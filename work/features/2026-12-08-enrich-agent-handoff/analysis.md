# Análisis de últimos cambios y continuidad del enrich

Fecha: 2026-12-08. Revisión de solo lectura del producto; documentos y diseño propuestos en esta feature.

## Qué versión se revisó

La raíz del checkout está en `feat/v4-azure-import-enriquecimiento-inicial`, commit `457e4e39f2ba0375a316e4153f5a74ebc638bd85`. No representa por sí sola las últimas capacidades publicadas.

`git worktree list` permitió encontrar el desarrollo posterior. La base más reciente inspeccionada es `.runtime/v4-analysis-scroll`, `de05776`. Su acta registra publicación de `fbce530c1fb59c77756ac2fa9c7f88158fc680f9` el 4 de diciembre a las 17:09:40 de Cancún, sobre `bcc3edb`. Es evidencia documental histórica; esta revisión no consultó el runtime del servidor para afirmar cuál SHA está activo hoy.

La navegación autenticada actual corroboró las capacidades visibles de reporte, progreso, guía general y retorno al expediente. No se hicieron despliegues ni cambios a datos del caso.

## Cambios recientes relevantes para demostrar

| Capacidad | Evidencia local | Situación comprobada |
|---|---|---|
| Bóveda de adjuntos, enriquecimiento inicial, brief y expediente HTML | `.runtime/v4-reporte-cliente/work/features/2026-12-03-v4-azure-import-enriquecimiento-inicial/cp5-closure.md` | Publicación y cierre documentados; enriquecimiento del caso visible en Chrome |
| Reporte de descubrimiento y progreso real | `.runtime/v4-analysis-scroll/src/onboarding-v4/discovery-report.js`, `analysis-progress.js` | Reporte y popup completados observados en producción |
| Reporte versionado, planeación y aportes de reuniones | `.runtime/v4-analysis-scroll/public/onboarding-v4/report.js`; actas de reuniones | Código/actas revisados; no se ejercitaron escrituras |
| Compartir copia externa y tablero | `.runtime/v4-analysis-scroll/public/onboarding-v4/analysis-panel.js` | Implementado y publicación documentada; no se generó enlace externo |
| Accesos a reportes y tokens Azure por organización | `.runtime/v4-accesos-reportes/`, `.runtime/v4-azure-tokens/` | Actas revisadas; no se cambiaron permisos ni credenciales |
| Corrección de scroll del popup | `.runtime/v4-analysis-scroll/work/features/2026-12-04-v4-analysis-progress-scroll/publication.md` | Último cambio publicado registrado; popup consultado en Chrome |

Las evidencias de la rama raíz que aún dicen «CP5 pendiente» para enriquecimiento inicial quedaron superadas por el acta de la rama release. Para implementar esta iniciativa se debe partir de la base publicada y conciliar cambios, no aplicar directamente sobre la raíz atrasada.

## Dónde está la brecha

| Punto | Archivo en `.runtime/v4-analysis-scroll/` | Comportamiento actual |
|---|---|---|
| Fin de análisis | `src/onboarding-v4/analysis-progress.js:63` | `done` cuando el reporte está publicado |
| Cierre de popup | `public/onboarding-v4/analysis-panel.js:31` | Abrir reporte / Copiar link |
| Publicación manual | `public/onboarding-v4/report.js:52` | Historial se refresca; no inicia guía al terminar |
| Vínculo de retorno | `src/onboarding-v4/discovery-data.js:143` | UUID del mismo expediente, ya disponible |
| Siguientes pasos | `src/onboarding-v4/stage-progress.js` | Pendientes y destino según el estado del caso |
| Ayuda del agente | `public/onboarding-v4/ecosystem-ui.js` y `chat.js` | Prepara consulta contextual; no envía sola |

No crear otro agente ni volver a importar el ticket. El cambio propuesto es conectar estas capacidades en una guía por caso y versión.

## Condiciones que el contrato debe conservar

1. `autoEnrichRuns.status=completed` solo confirma orquestación/encolado. No es la finalización del informe.
2. Un job Hermes terminado aún puede estar pendiente de renderizar/publicar el reporte. Usar reporte `published` y URL; comprobar vigencia con la información del backend antes de recomendar acciones.
3. Los reportes son versiones inmutables con hash. No editar el HTML publicado. Nuevos elementos en plantilla requieren una versión nueva; el reporte histórico conserva su enlace existente a V4.
4. Informe, propuesta, incorporación, respuesta confirmada y aprobación funcional son estados diferentes. La guía no debe confundirlos ni usar los contadores del informe como si fueran el estado operativo actual.
5. Leer un reporte no implica permiso para editar su caso. Las acciones se ajustan a los permisos actuales; la copia externa no recibe datos internos.
6. La guía general de inicio y la nueva bienvenida deben coordinarse para no mostrar dos paneles simultáneos ni cubrir una edición sin guardar.

## Comprobación actual

- Sitio sin prefijo `ia`: HTTP 404 en onboarding.
- Chrome con sesión existente: reporte de referencia abierto, retorno correcto al mismo expediente, popup 12/12, acciones finales sin guía específica del resultado.
- Chrome sin sesión de DevTools: Microsoft solicita inicio de sesión, comportamiento esperado.
- `npm run check:v4`: PASS en `.runtime/v4-analysis-scroll`.
- `node --test --test-concurrency=1 test/v4-analysis-progress.test.js test/v4-discovery-report.test.js`: 15/15 PASS.
- No se ejecutó una nueva inferencia ni se modificaron fuentes, asignaciones, aprobaciones o reportes.

El estado actual del índice `/dashboard/enrich/` queda pendiente de una inspección autenticada concluyente; el recorrido preparado usa la URL directa proporcionada y la entrada V4, ambas verificadas.
