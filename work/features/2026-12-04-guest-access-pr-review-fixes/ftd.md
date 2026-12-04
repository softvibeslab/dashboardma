# FTD: Fixes post-review del acceso invitado (auditoría en mount :ro y botones tras guardar)

**Status:** done — SUPERSEDED (2026-12-04): el código corregido por este FTD se retiró junto con la feature `2026-12-04-guest-access-external-people` al conservar la implementación de producción (`question-guests`); ver su `decision-log.md`
**Lane:** FTD
**Author:** RogerDevAndroid (ejecución delegada al agente)
**Branch:** feat/v4-azure-import-enriquecimiento-inicial
**Date:** 2026-12-04
**Ticket:** PR #2 (softvibeslab/dashboardma) — comentarios del revisor cubic, verificados
**Historia (opcional):** derivados de `work/features/2026-12-04-guest-access-external-people/` (cerrada)

## Claridad

- **Solicitud:** el PO aprobó ("si", chat 2026-12-04) corregir por FTD los dos defectos
  confirmados del review del PR #2 sobre la feature de acceso invitado.
- **Entendimiento:** (a) en el despliegue con el directorio publicado montado `:ro`
  (`deploy/onboarding-v4-people-directory.override.yml`), la auditoría `guest-audit.jsonl`
  —que por defecto se escribe junto a `guest-access.json`— falla y tumba TODO canje de
  invitado; el arranque desde entorno debe escribir la auditoría en una ruta escribible
  (por defecto el `dataDir` del case store) con override `V4_GUEST_AUDIT_FILE`. (b) en
  `public/onboarding-v4/guest.js`, tras guardar el primer borrador los botones "Guardar
  borrador" quedan deshabilitados (el re-render de `load()` ocurre con `busy=true` y el
  `finally` no re-habilita); la invitada no puede guardar un segundo borrador sin recargar.
  No cambia ningún contrato funcional ni de API: solo la ruta de un archivo interno de
  auditoría (configurable) y el estado de los botones.
- **Hecho cuando:** (a) con la carpeta de proyección en solo lectura, el canje responde 200 y
  la auditoría queda en el `dataDir` escribible (test nuevo en verde); (b) tras "Borrador
  guardado", el botón queda habilitado y un segundo guardado persiste (e2e extendido en
  verde); regresión guest completa en verde y TRUST 5 proporcional al cierre.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: los dos defectos están confirmados con traza (`guest-access.js:35`, `server.js:189-192`, `guest.js:33-43`) y el PO aprobó el plan propuesto | — | Respondida |

## Intencion

Que el acceso invitado funcione en la topología de despliegue real (directorio publicado
montado solo lectura) y que la invitada pueda guardar más de un borrador por sesión sin
recargar. Sin esto, (a) el canje fallaría al 100 % en preview/prod y (b) la experiencia de
respuesta queda rota tras el primer guardado.

## Alcance

- Incluye: `src/onboarding-v4/runtime-config.js` (env `V4_GUEST_AUDIT_FILE`),
  `src/onboarding-v4/server.js` (param `guestAuditFile` + default escribible en
  `createV4ServerFromEnv`), comentario del override de deploy,
  `public/onboarding-v4/guest.js` (re-habilitar botones en `finally`), tests nuevos.
- No incluye: cambios al formato de auditoría, al contrato `guest-access.v1`, a las rutas
  `/api/guest/*`, ni al resto de hallazgos del review (pertenecen a otros bloques del tren).
- Capa: backend (fix a) + frontend (fix b). **Nota de carril:** son DOS bugs independientes de
  una capa cada uno, originados en el mismo review y corregidos juntos por economía; ninguno
  crea contrato nuevo ni decisión de arquitectura. El PO aprobó explícitamente agruparlos en
  un FTD ("¿Procedo con el FTD?" → "si", chat 2026-12-04).

## Escalamiento

Confirma que NO aplica ninguno (si alguno aplica, este trabajo va por CP0-CP5):

- [x] Una sola capa — por bug (ver nota de carril arriba; agrupación aprobada por el PO).
- [x] Sin cambio de contrato (API/OpenAPI, eventos, payloads) — `V4_GUEST_AUDIT_FILE` es
  configuración de runtime, mismo patrón que `V4_TEAM_DIRECTORY_FILE`.
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorización, datos sensibles ni superficie externa nueva — endurece la
  operación de la superficie ya aprobada en la feature cerrada.
- [x] Sin dependencias nuevas.
- [x] Sin decisión que amerite ADR.
- [x] Menos de 2 días (horas).

## Checklist (tests primero)

- [x] T01-test: con la carpeta del directorio publicado en solo lectura, `createV4ServerFromEnv`
  canjea un token válido (200) y escribe la auditoría bajo `V4_DATA_DIR` — hecho: FALLÓ por la
  razón esperada (canje 500 al escribir `guest-audit.jsonl` en la carpeta `:ro`).
- [x] T01-impl: `V4_GUEST_AUDIT_FILE` en runtime-config + param `guestAuditFile` en
  `createV4Server` + default `path.join(dataDir,'guest-audit.jsonl')` en
  `createV4ServerFromEnv` — hecho: PASA sin romper `v4-guest-http` ni `v4-guest-access`.
- [x] T02-test: tras "Borrador guardado", el botón sigue habilitado y un segundo guardado
  persiste — hecho: FALLÓ por la razón esperada (botón `disabled` tras el primer guardado).
- [x] T02-impl: re-habilitar los botones de guardado al liberar `busy` en `guest.js`
  (sin re-render completo, para no perder texto escrito si el guardado falló) — hecho: PASA.

## Evidencia

Ejecutado 2026-12-04 en macOS local.

| Par | Fase | Comando | Salida observada |
|---|---|---|---|
| T01 | RED | `node --test test/v4-guest-audit-path.test.js` | `fail 1`: `AssertionError … redemption must survive a read-only published directory — actual: 500, expected: 200` |
| T01 | GREEN | `node --test test/v4-guest-audit-path.test.js …` (suite guest) | `tests 13 · pass 13 · fail 0` |
| T02 | RED | `node --test test/v4-guest-browser.test.js` | `fail 1`: `AssertionError … save button stays enabled after the first draft` |
| T02 | GREEN | `node --test test/v4-guest-browser.test.js …` (suite guest) | incluido en `tests 13 · pass 13 · fail 0` (e2e con segundo borrador persistido) |

Regresión: `node --test --test-concurrency=1 test/v4*.test.js` → `tests 516 · pass 516 · fail 0`;
`npm run test:people` → `tests 31 · pass 31 · fail 0`; `npm run check:v4` → OK.

## TRUST 5 (proporcional)

- **Tested:** RED→GREEN observado en ambos pares; regresión serial completa en verde (arriba).
- **Readable:** comentarios solo donde el código no puede decirlo (por qué la auditoría no va
  junto a los archivos publicados; por qué se re-habilita sin re-render). Identificadores en
  inglés, documento funcional en español.
- **Unified:** `V4_GUEST_AUDIT_FILE` sigue el patrón de configuración existente
  (`V4_TEAM_DIRECTORY_FILE`); el default de clase de `GuestAccess` (hermano del archivo) se
  conserva para uso programático y tests; solo el arranque desde entorno elige una ruta
  escribible.
- **Secured:** sin secretos ni datos reales; la auditoría se crea con modo 0600 (un archivo
  preexistente en `V4_GUEST_AUDIT_FILE` conserva sus permisos: es responsabilidad del operador)
  y nunca registra el token; el cambio reduce un modo de falla de disponibilidad (DoS
  accidental del canje en despliegue `:ro`).
- **Trackable:** origen = comentarios P1/P2 del revisor cubic en PR #2, verificados con traza;
  evidencia arriba; commit `0d3f270` (PR #3).

**Siguiente paso:** push y PR (el PR #2 ya fue mergeado; estos fixes van en un PR nuevo).
