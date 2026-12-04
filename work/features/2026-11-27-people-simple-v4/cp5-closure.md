# CP5 — Equipo publicado y conectado con V4

Publicado el **2026-11-27 a las 10:40, America/Cancun**. Aprobación: «ok hazlo», conversación de Codex, después del plan y wireframe. Implementación `3f22e19df975337a989a87acceca84244507f57b`; release de código y manuales `f581c5f2765d102d76693e100c35d04031cdf5d2`. El cierre documental posterior no cambia las imágenes.

## Resultado

- [Equipo](https://iamobilityappsinc.com/dashboard/equipo/): buscar personas de la copia Azure, asignar varias áreas y principal; crear, renombrar, archivar y restaurar áreas.
- [Personas](https://iamobilityappsinc.com/dashboard/people/): vista completa conservada, enlace a Equipo y selector principal compatible.
- People publica el directorio de áreas que V4 relee; la UI verifica revisión y huella antes de anunciar aplicación. Conserva borradores ante conflictos y distingue falta de vínculo de fallo de publicación.
- Nueve áreas y once membresías aprobadas conservadas. Copia Azure de 28 personas, fecha original `2026-11-13T22:56:17.104Z`; no se afirma sincronización Azure en vivo. Las otras 17 identidades del snapshot permanecen sin vínculo V4 automático.
- [Manual de usuario y operación](../../../docs/people/equipo.md), [wiki V4](../../../docs/onboarding-v4/wiki/README.md) y plan general actualizados.

## Publicación y evidencia

Solo se recrearon People y V4. El volumen People estaba vacío: se comprobó antes y después de detener su único escritor, y se sembró desde la configuración V4 autorizada. La migración creó 20 entradas de auditoría de operación (9 áreas + 11 personas), sin atribuirlas a una sesión humana. Se preservó revisión 1 del directorio derivado por igualdad semántica. V4 se actualizó antes de habilitar el escritor compatible con `active`.

| Servicio | Imagen | ID |
| --- | --- | --- |
| People/Equipo | `dashboardma-people:f581c5f2765d102d76693e100c35d04031cdf5d2` | `sha256:8d6a92c026a671c2dac62709f7c3176c17a642a1842286c2768ef0120502a9b5` |
| V4 | `dashboardma-onboarding-v4:f581c5f2765d102d76693e100c35d04031cdf5d2` | `sha256:9ae69295a73aa18c19e880055a78872df19327365256519888a5dffc5738e179` |

Ambos servicios healthy. Preflight aislado y verificación privada sin suplantación: UID 1000, vínculos exactos 11/11, canónico/derivado/V4 iguales, montaje People rw y V4 ro, Hermes disponible. Hash semántico `4e1b2ccf2579793a07ea4363d403f3ea1429e52b99cf4c7af9bee4235eb572b9`.

[Evidencia de despliegue](evidence/deployment.json): roles, copia Azure, catálogo y cuatro archivos operativos V4 preservados por hash; V2 y V3 conservan contenedor, imagen y fecha de arranque. Respaldo privado de datos/configuración en `/root/.config/dashboardma-people/backups/equipo-20261127T153832Z`. Los secretos, vínculos e identidades no se copian a la evidencia pública.

[Smoke público](evidence/public-smoke.json): 19/19 comprobaciones PASS. Seis assets People/Equipo coinciden exactamente con el release; endpoints privados rechazan anónimos, Origin ajeno se rechaza y login inicia redirección a Microsoft. Regresión local: **260/260 pruebas**, sintaxis y gobierno estricto PASS; detalles y RED/GREEN en [CP4](cp4-validation.md).

## Límites y recuperación

El recorrido autenticado de creación/edición se verificó en Chromium con datos y sesiones sintéticas. En producción se verificaron la redirección Microsoft, controles anónimos, archivos y consumidor con identidades autorizadas; no se completó un inicio de sesión humano ni se hicieron cambios de prueba en la organización real. Esta UAT humana queda disponible al coordinador y no se declara ejecutada.

La copia Azure no es un sincronizador en vivo; nuevas autorizaciones V4 requieren su procedimiento independiente. Esta entrega no modifica bóveda, grafos, catálogo de permisos ni perfil Hermes.

Ante fallo de publicación, conservar el canónico y usar el reintento documentado. Para revertir, drenar y conservar escrituras posteriores: V4 debe seguir aceptando áreas archivadas y People debe preservar principal. No restaurar el respaldo encima de decisiones nuevas ni iniciar dos escritores contra el mismo volumen. Las recetas, entorno anterior e inventario privado están junto al respaldo/release; el override de directorio People debe permanecer al final de la composición V4.
