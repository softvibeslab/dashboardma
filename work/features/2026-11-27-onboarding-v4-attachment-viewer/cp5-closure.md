# CP5 — Visor de adjuntos V4
**Estado:** publicado y verificado.
**Autorización de implementación y publicación:** «hazlo y publicalo» — solicitante/PO, conversación Codex 2026-11-27.

## Entrega

Publicado en https://iamobilityappsinc.com/dashboard/onboarding-v4/ el **2026-11-27 a las 11:40:49 America/Cancun** (16:40:49 UTC).

- Código desplegado: `11a07919c2bef44d6be7537d77c2a8400e2fb512`, rama `feat/v4-attachment-viewer-20261127`, base `73a022c` del release anterior.
- Imagen: `dashboardma-onboarding-v4:11a07919c2bef44d6be7537d77c2a8400e2fb512`; ID `sha256:967428bacd2854cb3b7ae70170bee8aa5370e9bf083f0085c7a930a7330841c8`.
- Servicio `dashboardma-onboarding-v4`: running/healthy. Solo V4 fue recreado; People, V3 y V2 conservan sus contenedores y fechas de arranque.
- Ruta de uso: recargar V4 → requerimiento → Contexto → Recursos y límites de lectura → Adjuntos → Ver archivo o Descargar original.
- Vistas: texto UTF-8 TXT/MD/SQL/CSV/JSON, PNG/JPEG/WebP y PDF nativo. Office y demás formatos: descarga original. La lectura del visor no altera la cobertura de extracción IA.
- Manual actualizado: `docs/onboarding-v4/wiki/user-guide.md`.

## Evidencia ejecutada

| Verificación | Resultado | Evidencia |
|---|---|---|
| Build, lint y suite completa sobre el código desplegado | PASS; 258/258 pruebas, cero fallos/omitidas | `evidence/quality-gates.txt` |
| Imagen y configuración previa | PASS; SSO, Azure, documentación y Hermes disponibles | `evidence/build-preflight.txt` |
| Cambio de servicio | PASS; saludable, cuatro archivos operativos y configuración privada intactos; cero trabajos activos antes del cambio | `evidence/cutover.txt` |
| Sitio público | 13/13 PASS; configuración/rutas, cinco assets idénticos al release y rechazo anónimo de adjuntos | `evidence/public-smoke.json` |
| Lectura real Azure desde el servicio autorizado | 6/6 PASS: MD, PNG y SQL en vista previa; HTML y XLSX en descarga; expediente sin cambios | `evidence/live-attachments.json` |
| Auditoría independiente posterior | PASS; imagen/health coinciden; People/V3/V2 sin reinicios; evidencias de lectura y preservación consistentes | `evidence/deployment-audit.md` |
| Gobierno estricto, anti-drift y TRUST 5 | PASS | `evidence/governance.txt`, CP4 |

La comprobación real usó el servicio interno y una identidad ya autorizada por el catálogo, sin crear sesiones, modificar permisos ni escribir datos. No equivale a un inicio de sesión humano Microsoft ni a UAT del PO. El recorrido completo del navegador usa fixtures sintéticos. El snapshot productivo actual no contiene PDF; su renderizado nativo de una página se comprobó en Chromium y captura sintética, con una sola solicitud. El primer smoke durante el arranque no obtuvo JSON; se repitió tras alcanzar healthy y pasó completo.

## Operación y reversión

Se respaldaron datos y configuración privada antes del cambio en `/root/.config/dashboardma-onboarding-v4/backups/attachment-viewer-20261127T163947Z/`. El recibo conserva solo metadatos, nunca secretos ni documentos.

Release nuevo: `/root/.config/dashboardma-onboarding-v4/releases/11a07919c2bef44d6be7537d77c2a8400e2fb512/`.

Para reversión operativa, restaurar únicamente la imagen anterior `dashboardma-onboarding-v4:f581c5f2765d102d76693e100c35d04031cdf5d2`, manteniendo el volumen vigente. Su release está en `/root/.config/dashboardma-people/releases/f581c5f2765d102d76693e100c35d04031cdf5d2/`. Usar proyecto Compose `dashboardma-v4`, su env privado y los cinco archivos en este orden: base, preview, inherit, hermes y people-directory; `up -d --no-deps onboarding-v4`. El montaje people-directory debe ser el último. No restaurar una copia de datos por defecto ni reiniciar otros servicios. No se requirió reversión.

Los cambios documentales posteriores a la imagen registran esta evidencia; no modifican el código desplegado. No quedan tareas de implementación/publicación del alcance aprobado. Los ajustes opcionales de comentarios Azure siguen fuera de este contrato.
