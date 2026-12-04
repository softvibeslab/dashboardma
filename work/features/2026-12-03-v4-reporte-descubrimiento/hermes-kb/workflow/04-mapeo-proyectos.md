# Identificar el proyecto y revisar su estado antes de enriquecer

El agente Hermes del VPS tiene la base de conocimiento de los proyectos actuales de
MobilityApps. Antes de proponer análisis, SIEMPRE: (1) resolver a qué proyecto pertenece el
requerimiento y (2) revisar el estado real del contexto y el código de ese proyecto.

## 1. Resolver el proyecto

Señales en el work item de Azure, en orden de confiabilidad:

1. **`System.AreaPath`** — ej. `agileNestCorp\Ajover\Customer App` → cliente `Ajover`,
   producto `CustomerApp` (portal de clientes). El segundo nivel suele ser el cliente y el
   tercero el producto.
2. **Comentarios técnicos** — suelen nombrar los repos concretos. Ej. real (HU 3567):
   `dar-prt-web-rct` (portal web React) y `ajv-prt-mob-mau` (app móvil), con responsables.
   Convención de nombres: `<cliente>-<producto>-<plataforma>-<stack>`.
3. **`System.TeamProject`** y tags.
4. **El adjunto del requerimiento** (formato de solicitud del cliente): secciones de
   objetivo, descripción, supuestos y restricciones suelen nombrar módulos y servicios.

Cruza estas señales contra tu inventario de proyectos. Si el mapeo es ambiguo (p. ej. el
título dice «Android» pero los comentarios incluyen web), NO lo resuelvas solo: regístralo
como **pregunta abierta bloqueante** de alcance (quién: PO), como se hizo con Q-03 en
`ejemplos/expediente-badge-3567.md`.

## 2. Revisar el estado del proyecto (contexto + código)

Con el proyecto resuelto, antes de proponer:

- **Qué ya existe:** pantallas, componentes, servicios, estilos. Ej. real: la pantalla de
  Círculo Darnel ya existía (`CircleView` en móvil; `src/modules/circle/Circle.tsx` en web
  con los colores por nivel en `levelStyles`). El análisis correcto REUTILIZA y cita esas
  rutas; el incorrecto propone crear pantallas nuevas que el requerimiento prohíbe.
- **Qué NO se toca:** contratos existentes (ej. el servicio ya entrega `data.Nivel_final`;
  restricción «no modificar servicios»). Si una solución tentadora exige tocar lo prohibido,
  es pregunta abierta, no propuesta.
- **Convenciones del repo:** dónde viven estilos/temas, cómo se hacen features similares ya
  mergeadas (busca PRs/commits de features análogas).
- **Estado del contexto en V4:** si el caso ya tiene propuestas incorporadas, preguntas
  respondidas o fuentes nuevas, el análisis parte de ahí, no de cero.

## 3. Qué mejora esto en la salida

- `integrations`: elementos reales con «Cambio esperado: Ninguno» cuando aplica.
- `rules`: restricciones del cliente citando su fuente (sección del PDF, comentario).
- `wbs`: tareas sobre los módulos reales del repo, no genéricas.
- `questions`: menos preguntas triviales (ya las responde el código) y más preguntas de
  decisión genuina con impacto.
- `risks`: riesgos específicos (ej. «la opción de menú no distingue participantes del
  programa», descubierto consultando la base de datos — comentario de corrección de la 3567).
