# ADR-014 · Los reportes publicados son visibles para la organización por defecto

**Estado:** Aceptado (PO, 2026-12-04, historia HU-V4-REPORT-ACCESS v1)

## Contexto

Hasta 9c7c93a, un reporte publicado solo lo abría una identidad V4 relacionada con el caso (D-10). El PO pidió que lo vea cualquier persona que entre con el login corporativo de Azure, sin invitados, y poder restringir reportes concretos.

## Decisión

1. Lector de la organización = sesión corporativa firmada (`ma_ct_session`) con `tid` igual a `V4_ORG_TENANT_ID` y correo cuyo dominio está en `V4_ORG_EMAIL_DOMAINS` (configuración privada). El login de un solo tenant también emite sesión a invitados B2B; el dominio los separa sin cambiar `src/auth.js`, que comparten todos los dashboards.
2. Política por caso en `report-access/policies.json` (volumen privado): `org` (por defecto) o `restricted` con ids V4. Admins de V4 y coordinadores ven siempre.
3. Fallo seguro: sin tenant o dominios configurados, nadie califica como «organización» y solo las identidades V4 ven reportes `org`.
4. El tablero y el resto de la API de V4 siguen exigiendo alta en V4.

## Consecuencias

- Desde el despliegue, todos los reportes existentes quedan visibles para la organización (lo pedido). Restringir es inmediato desde el panel.
- Un invitado con correo de dominio corporativo calificaría; se acepta (Q-04). Alternativa más fuerte (claim `acct`) queda para cuando se toque el login compartido.
- Se reemplaza D-10 para la lectura del reporte publicado; los permisos sobre el caso no cambian.
