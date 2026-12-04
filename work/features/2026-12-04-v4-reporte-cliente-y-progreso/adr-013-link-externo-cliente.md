# ADR-013: Link externo del reporte de descubrimiento para el cliente

**Estado:** Aceptado por el PO al aprobar la recomendación («si hazlo y ya implementalo y publicalo», 2026-12-04)
**Fecha:** 2026-12-04
**Feature:** `2026-12-04-v4-reporte-cliente-y-progreso`

## Contexto

El reporte de descubrimiento se publica en `/dashboard/enrich/<id>/` detrás de la sesión
corporativa. El PO pidió poder crear, desde la misma cuenta, un link para el cliente. Sería la
primera ruta de V4 sin sesión y el reporte contiene datos reales del cliente.

## Decisión

1. **Ruta:** `GET /dashboard/onboarding-v4/compartido/<token>`, servida por V4. No se cambia el
   proxy, porque esa ruta ya llega directo a V4.
2. **Token:** 32 bytes aleatorios en base64url. El servidor guarda solo el SHA-256 y busca por
   hash. La URL completa se devuelve una sola vez, al crear.
3. **Versión congelada:** al crear el link se lee el DATA del reporte publicado, se le quitan los
   datos internos y se escribe una copia HTML propia (`discovery-shares/copies/<shareId>.html`).
   Regenerar el reporte no la cambia.
4. **Contenido del cliente:** Resumen, Tareas (sin personas ni horas), Criterios y pruebas, Fases
   y Documento. Se quitan Bloqueantes, Reglas/roles/riesgos, el tablero, los enlaces internos, la
   ruta de gates internos, los pendientes del verificador y los nombres del encabezado.
5. **Vida del link:** caducidad obligatoria de 1 a 90 días (14 por defecto) y revocación
   inmediata. Los links vencidos, revocados o de un caso borrado responden 410. Un token
   desconocido responde 404. Ambos casos devuelven la misma página genérica.
6. **Permisos:** solo las personas de la lista privada `discovery-shares/access.json` crean o
   revocan. Cualquier persona con sesión y acceso al caso ve la lista sin tokens.
7. **Defensa:** límite de 30 solicitudes por minuto por IP; `Cache-Control: no-store`;
   `X-Robots-Tag: noindex, nofollow`; `Referrer-Policy: no-referrer`; CSP sin red
   (`default-src 'none'`, solo script y estilo inline de la plantilla).
8. **Registro:** crear, revocar y abrir se registran con fecha y resultado, sin token ni IP.

## Alternativas descartadas

- **Exigir login al cliente (cuentas invitadas):** más seguro, pero el PO pidió un link y no hay
  cuentas de cliente.
- **Servir el reporte vivo con el token:** expondría cambios no revisados; el PO pidió versión
  congelada.
- **Guardar el token en claro:** quien lea el disco podría reutilizarlo.

## Consecuencias

- Un link filtrado funciona hasta que vence o se revoca. Es el riesgo aceptado; se mitiga con
  caducidad corta por defecto, revocación y conteo de accesos.
- La copia congelada ocupa disco por link (unos 100 KB).
- El tablero de responsables (ADR-012) nunca se expone al cliente.
