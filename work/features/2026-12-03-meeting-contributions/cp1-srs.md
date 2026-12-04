# CP1 · Necesidades y alcance incremental

**Estado:** análisis completado; validación contractual pendiente

| Necesidad | Evidencia de reunión | Capacidad vigente | Brecha |
|---|---|---|---|
| NEED-01 Contexto comercial correcto | 3 dic 37:25–38:06 | Contexto por proyecto/cliente autorizado | Expresar adquisición/configuración/adaptación/nuevo y no presuponer reconstrucción |
| NEED-02 Fuentes realmente leídas | 1 dic 11:07; 3 dic 59:38–1:02:25 | Bóveda, extracción, citas y cobertura | SharePoint autenticado e inventario de contexto faltante |
| NEED-03 Preguntas comprensibles | 3 dic 38:07–39:27 y 57:32 | Edición, chat por pregunta y borrador | Reformulación con comparación y aplicación explícita |
| NEED-04 Respuestas sin recaptura | 3 dic 26:05–28:02 | Adjuntos y propuestas | Correspondencia revisable entre documento y preguntas |
| NEED-05 Coordinación por responsables | 3 dic 52:59–55:03 | Directorio, asignaciones y bandeja | Fechas, seguimiento y avisos |
| NEED-06 Participación de cliente | 1 dic 18:37 y 22:33 | Acceso corporativo | Invitado limitado a preguntas expresamente asignadas |
| NEED-07 Reporte coherente | 1 dic 37:07–43:21 | Plantilla BA y reporte Azure | Publicación sin Azure, versiones e identidad del expediente |
| NEED-08 Planning validado | 1 dic 46:27–49:05; 3 dic 58:33–59:07 | WBS SFA con horas manuales; alta Azure asistida | Planeación operativa y reproducción de dos calculadoras |

## Restricciones

No se reconstruyen intake, chat, extracción, directorio, formato BA ni motor de diagnóstico.
No se asume que iniciar sesión dé acceso delegado a Graph. No se amplía conocimiento entre
clientes ni organizaciones por inferencia. No se inventan fórmulas de las calculadoras.
Los reportes conservan la diferencia entre propuesta IA y contenido aceptado.

## Entregas y dependencias

- E0: base y pruebas actuales; ejecutable sin cambiar código productivo.
- E1: contexto de negocio y calidad de fuentes; parte local independiente de Graph.
- E2: reformulación y revisión de respuestas; depende del contrato de cambios de preguntas.
- E3: seguimiento interno; canal externo pendiente. Invitados requiere contrato de acceso.
- E4: reportes por expediente y versiones; reutiliza el generador vigente.
- E5: planning revisado. Adaptadores de calculadora dependen de sus fuentes originales;
  escritura automática Azure depende del destino y del contrato de publicación.

## Riesgos concretos

- Una URL puede devolver login HTML en lugar del documento: no declarar lectura exitosa.
- Cambiar el texto de una pregunta confirmada puede dejar una respuesta sin vigencia.
- Un reporte estático requiere comprobar acceso al caso, incluso al consultar su histórico.
- Un ID de Azure no identifica por sí solo la organización/proyecto.
- La aprobación funcional y la aprobación del desglose de tareas son decisiones distintas.
