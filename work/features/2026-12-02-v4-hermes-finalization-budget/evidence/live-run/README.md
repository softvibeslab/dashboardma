# Validación final del caso real — Onboarding V4

**Resultado de la auditoría: PASS, 14/14 controles.** El recorrido observado completó ocho etapas, permitió revisar e incorporar una selección y generó un diagnóstico vigente. El requerimiento permanece en borrador con decisiones humanas pendientes; este PASS no equivale a aceptación funcional ni cierre CP5 del producto.

Abrir [dashboard QA](qa-dashboard.html), [evidencia de lectura](final-audit.json) y [observaciones de interfaz del coordinador](manual-ui-observations.json).

## Resultado observado

- Ocho etapas generadas en el mismo trabajo; popup final automático. La revisión incorporó **cero campos, cinco apartados y una pregunta**. No se incorporaron automáticamente las tres operaciones propuestas ni todos los apartados/preguntas.
- Chat abierto tras incorporar, con explicación de los cambios y estado Terminado. El diagnóstico final es vigente y **parcial**: seis fuentes leídas, cinco parcialmente, cero fuentes admitidas sin leer o procesar. No propuso preguntas adicionales.
- Las dos preguntas/respuestas anteriores y sus confirmaciones permanecen idénticas y vigentes. También se conservaron Azure, archivos, enlaces, selección y decisiones previas.
- Revisión final del caso: **49**, versión funcional **7**. La auditoría dejó los 942344 bytes del caso intactos, con la misma huella antes y después. Cero inferencias, escrituras, sesiones creadas o servidores iniciados por la auditoría.
- La interfaz mostró la ruta crítica, abrió Lectura y límites y permitió continuar con Hermes con conexión verificada. El mensaje preparado no se envió. Estas observaciones pertenecen al coordinador mediante CUA; no son resultados de una fixture.

## Avance y pendientes reales

| Etapa | Avance | Próximo paso observado |
|---|---:|---|
| Contexto | 50 % | Revisar cobertura/fuentes y registrar la revisión del contexto. |
| Funcional | 25 % | Completar iniciativa, alcance, recorrido, reglas, criterios/escenarios y detalles faltantes. |
| Preguntas | 66 % | Asignar y resolver la pregunta pendiente del área Product Manager / Product Owner. |
| Revisión | 20 % | Configurar un aprobador independiente y completar la revisión. |
| Entrega | 0 % | Obtener aceptación y preparar el relevo. |

Hay tres preguntas: dos confirmadas y una pendiente de asignación. El área de la pregunta pendiente tiene **cero personas elegibles**; la UI mostró la bandeja del área. No se inventó una persona ni una respuesta. Tampoco hay aprobador independiente configurado.

La cobertura parcial continúa visible. El catálogo del caso no tiene proyecto mapeado; no existe en esta evidencia una conexión verificada con el repositorio/CI del producto. Los checkpoints de implementación y entrega no se aprueban con las pruebas del portal. El export contiene la estructura de 24 apartados, lo que no significa que todo su contenido esté completo o confirmado.

## Qué prueba cada evidencia

| Evidencia | Alcance |
|---|---|
| `final-audit.json` | Proyección real de etapas/checkpoints/preguntas, preservación, incorporación selectiva y diagnóstico vigente. |
| `manual-ui-observations.json` | Siete observaciones del coordinador en navegador autenticado: popup, estados, chat, ruta crítica y selector de personas. |
| Fixtures y suite de regresión del FTD | Comportamiento del software con datos sintéticos. No sustituyen este recorrido ni decisiones humanas. |
| Recibos `diagnosis-publication-*.json` | Publicación nativa y preservación del host/caso antes del último diagnóstico. |

## Reproducción de lectura

[audit-readonly.mjs](audit-readonly.mjs) carga módulos de la aplicación desplegada y usa proyecciones sin construir servicios con recuperación de jobs. Requiere `AUDIT_CASE_ID` y `AUDIT_BASELINE_BASE64` suministrados desde el entorno privado autorizado. La baseline incluye únicamente identidades para comparar y hashes de la captura anterior; no se versiona. La ejecución observada usó esa misma lógica con la baseline inyectada en memoria.

No crear sesiones, llamar a generación ni escribir el caso para reproducir la auditoría. Las salidas versionadas excluyen IDs de caso/personas, nombres de clientes, contenidos fuente, credenciales y configuración privada. Los identificadores e imágenes reales permanecen en los artefactos privados del coordinador.

Los informes anteriores que mostraban SSO pendiente son capturas históricas. Este recorrido usó la sesión corporativa real, renovada mediante Microsoft, y es la evidencia posterior; no reescribe sus resultados históricos.
