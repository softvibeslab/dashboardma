# Validación V4 — directorio publicado desde Personas

Fecha: 2026-11-27. Contrato: [CP2, secciones 3 y 4](../cp2-spec.md). Fixtures y sesiones exclusivamente sintéticos; no llamadas al VPS, cambios productivos ni inferencias Hermes.

## TDD ejecutado

| Tarea | Estado | Comando | Evidencia observada |
| --- | --- | --- | --- |
| V4-01 | RED | `node --test test/v4-team-directory-active.test.js test/v4-team-directory-status.test.js` | Ocho fallos esperados: esquema no admite active; hash compartido ausente; catálogo diagnóstico incluye área archivada; endpoint autenticado devuelve 404. [Salida](v4-active-red.txt). |
| V4-01 | GREEN | Mismo comando | Nueve pruebas PASS, cero omitidas, tras implementación y prueba adicional de validador directo. [Salida](v4-active-green.txt). |
| V4-02 | RED | `node --test --test-name-pattern='direct diagnosis output' test/v4-team-directory-active.test.js` | El validador directo aceptaba clasificar en un área archivada cuando recibía el directorio completo; `Missing expected exception`. [Salida](v4-active-validator-red.txt). |
| V4-02 | GREEN | `node --test test/v4-team-directory-active.test.js test/v4-team-directory-status.test.js` | Prueba directa y servicio rechazan clasificación archivada y aceptan activa; 9/9 PASS. [Salida](v4-active-green.txt). |

## Regresión y verificación

- `npm run test:v4`: **234/234 PASS**, cero fallos, canceladas u omitidas; incluye 225 pruebas previas y nueve nuevas. [Salida](v4-regression.txt).
- `npm run check:v4`: PASS. [Salida](v4-check.txt).
- `node --check src/onboarding-v4/diagnosis-contract.js`: PASS tras el ajuste del validador directo.
- `git diff --check`: PASS.

## Comportamientos cubiertos

- `active` opcional booleano; ausente equivale a activo. Se conserva el formato anterior y se rechazan tipos inválidos.
- `teamDirectoryHash` valida y normaliza contenido, omite revisión, ordena áreas/miembros/áreas de membresía y distingue archivado. Es el mismo export usado por productor y consumidor.
- Una instancia del loader observa reemplazos atómicos por ruta y rechaza cambiar `active` sin incrementar revisión. La prueba de ruta no sustituye la comprobación operativa del montaje de directorio Docker.
- No se clasifican preguntas nuevas ni adopciones en áreas archivadas. Preguntas anteriores conservan etiqueta, miembros y continuidad: tomar, guardar borrador, confirmar y mantener área al cambiar responsable elegible.
- UI conserva área archivada actual identificada, ofrece activas y no muestra otras archivadas como destinos nuevos.
- Diagnóstico envía catálogo activo y valida la salida incluso si el proveedor intenta devolver una archivada. Cambio de revisión invalida el análisis previo.
- `GET /api/team-directory-status` mantiene SSO `tid+oid`, admite identidad configurada sin roles elevados, rechaza anónimo/no asignado y solo entrega `{revision,contentHash}`. Observa nueva proyección atómica, falla cerrado ante misma revisión alterada y no crea casos.

## Límite operativo

El montaje completo del directorio y la proyección autoritativa People pertenecen a la integración/publicación de esta feature. No se ejecutó desde este subtrabajo un inicio de sesión corporativo humano ni una escritura productiva. El perfil Hermes, roles, grants y datos de expedientes permanecen fuera de estos cambios.
