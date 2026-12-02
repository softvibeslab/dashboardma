# Diseño propuesto · repositorios y evidencia

**Carril:** Contrato — diseño previo a la especificación e implementación.
**Estado:** propuesta para revisar; no publicado ni conectado a servicios.
**Fecha:** 2026-12-02.

La ampliación se incorpora al diálogo **Checkpoints** existente. Conserva las cinco etapas de Onboarding V4, la revisión humana y la independencia de quien aprueba. Todos los nombres, hashes, porcentajes, ejecuciones y resultados de estas vistas son **datos sintéticos**.

- [Wireframe navegable y adaptable](wireframe.html): CP3, CP4, CP5 y estados alternativos; funciona sin servidor ni conexiones.
- [Vista de escritorio](wireframe-desktop.svg).
- [Vista móvil](wireframe-mobile.svg).
- [Flujo y relaciones de evidencia](flow.md).

## Alcance que ilustra

1. **CP3:** seleccionar uno o varios repositorios del producto por capa; consultar la rama y resolver su commit completo e inmutable; revisar rutas, contratos, tareas, gates y reversión ya requeridos por el expediente.
2. **CP4:** consultar una ejecución existente del pipeline autorizado; verificar su repositorio y commit frente al plan aprobado. Mostrar fecha, conclusión, resultados y referencias disponibles. La consulta no inicia builds ni despliegues.
3. La persona selecciona evidencia verificable para incorporarla. Un pipeline verde no se convierte automáticamente en pruebas, seguridad o TRUST 5 aprobados. Cada categoría requiere su evidencia y revisión.
4. Si cambia el plan, el commit o la base funcional, mostrar **Desactualizada** y pedir nueva revisión; conservar el historial.
5. **CP5:** mantener el resumen, relevo, pendientes y aprobación independiente existentes. Consultar o incorporar evidencia no aprueba el cierre.

## Decisiones pendientes del contrato

- Repositorios y ramas objetivo por capa; todavía no se guardan como elección del usuario.
- Proveedor/pipeline autorizado por repositorio y acceso de lectura disponible.
- Resultados/artefactos que representan pruebas y seguridad; formato verificable de TRUST 5.
- Contrato de consulta, incorporación, vigencia y manejo de permisos. El wireframe no define APIs ni concede acceso nuevo.

## Estados y accesibilidad propuestos

La lista de evidencias distingue **Pendiente**, **Consultando**, **Falló**, **Desactualizada**, **Sin acceso**, **Sin evidencia** y **Lista para revisar** con texto además de color. En móvil las filas se apilan, los hashes pueden partirse y las acciones principales quedan visibles sin desplazamiento horizontal. Las acciones que dependen de datos verificados aparecen deshabilitadas con su motivo próximo.

Validación de este artefacto: revisión estática de marcado, enlaces locales y ausencia de recursos remotos. No se realizó prueba interactiva de navegador; esta maqueta no es evidencia de la implementación.
