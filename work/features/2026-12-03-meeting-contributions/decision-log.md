# Registro de decisiones

| ID | Decisión | Estado | Evidencia / impacto |
|---|---|---|---|
| D-01 | Ejecutar el plan de seis entregas presentado | Aprobada | «hazlo», solicitante, conversación Codex 2026-12-03 |
| D-02 | Producto/UX, backend y frontend; Cursor | Confirmada | «1 y 2» y «Cursor», respuestas de esta conversación |
| D-03 | Base técnica aaa9605/release ca8b6d5, worktree aislado | Implementación reversible | Preserva trabajo principal; assets observados y acta de release |
| D-04 | CP2 concreto, contratos, diseños, criterios, escenarios y datos sintéticos | Aprobada | «que sigue apruebo todo», solicitante, conversación Codex 2026-12-03, posterior al paquete de revisión |

| ID | Pregunta | Recomendación | Bloquea |
|---|---|---|---|
| Q-01 | Correo + Teams + bandeja | Confirmada: «1 y 3», formulario Codex 2026-12-03. Proveedor/cuenta de producción por configurar | Solo activación de envíos reales |
| Q-02 | Varias organizaciones Azure autorizadas | Confirmada: «Varias organizaciones autorizadas», formulario Codex 2026-12-03. Lista y credenciales solo en configuración privada | Activación de conexiones reales |
| Q-03 | Dos PDF en docs/estrella | Fuente indicada por el solicitante. Revisión: DEV PERT localizada; segundo PDF es ficha de contexto, no cronograma. Ver contracts/calculators.md | Cronograma general y regla de dependencias 5% |
| Q-04 | Contrato Graph delegado del mismo tenant | Reutilizar iniciativa SharePoint; autorización interactiva por usuario | Solo activación de descarga SharePoint real |
| Q-05 | Contrato invitado | Solo preguntas asignadas personalmente, expiración/revocación; confirmación interna | Contrato aprobado D-04; UAT productiva pendiente |

Q-01..Q-03 preguntadas al solicitante mediante formulario en esta conversación.
La búsqueda inicial por hojas de cálculo no encontró las fuentes; el solicitante indicó docs/estrella y se revisaron los dos PDF.
Las respuestas y la aprobación D-04 quedaron incorporadas literalmente.

D-04 habilita la implementación por entregas. Umbral propuesto de 24 h, acceso invitado individual de hasta 7 días y ajustes manuales explícitos quedan aceptados como parte del contrato. La configuración productiva y las reglas no documentadas continúan siendo dependencias reales; no se simula su disponibilidad.

## Observación fuera del despliegue objetivo

D-PEND-01: la UI de invitado usa la ruta API estándar `/dashboard/onboarding-v4/guest/api`.
El destino solicitado usa esa ruta y fue validado. Si se requiere instalar V4 bajo otro
`basePath`, adaptar la resolución relativa del módulo y añadir ese escenario a la prueba
browser antes de habilitarlo. No se agrega otra variante de despliegue en esta entrega.
