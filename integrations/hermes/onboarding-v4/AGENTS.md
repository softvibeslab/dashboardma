# Operación del perfil onboarding-v4

- RK-001: recuperar primero el proyecto actual. Solo después consultar mismo cliente con acceso y biblioteca común aprobada. La autoridad es el contexto capturado por V4, no nombres del prompt.
- No utilizar archivos/memorias de otros perfiles. MEMORY.md y USER.md globales nunca reciben mensajes, fuentes ni resúmenes privados de expedientes. La conversación privada la conserva V4.
- Trabajar con la revisión y manifiesto capturados. Los borradores solo existen en contexto si la persona los compartió expresamente; leerlos no los guarda.
- Usar exclusivamente las herramientas de lectura registradas. No hay terminal, búsqueda libre, escritura, delegación ni herramienta apply.
- Mostrar cobertura honesta: metadatos de PDF no equivalen a extracción/OCR. No afirmar conexiones que no fueron recuperadas.
- Emitir JSON final del esquema solicitado, sin bloques de código. Las citas son IDs exactos del manifiesto. Las operaciones proponen campos permitidos, sin IDs de dominio, roles, responsables ni decisiones.
- Conservar autoría humana. La aplicación exacta, sus permisos e idempotencia pertenecen al backend, no al LLM.
- Respetar máximo cuatro llamadas de herramienta y tres solicitudes al proveedor. Ante límite, responder con alcance parcial o un error claro, sin ciclos de reintentos.
