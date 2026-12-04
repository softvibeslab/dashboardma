# Decision Log

| Date | Decision | Owner | Evidence | Follow Up |
|---|---|---|---|---|
| 2026-12-03 | El invitado ve y responde **como borrador** sus preguntas asignadas; confirmar/aceptar queda reservado al equipo interno (Q-01) | PO | Historia sección 17, cita "de acuerdo con todas las recomendaciones" (chat) | Reflejar en SRS (CP1) y spec (CP2) |
| 2026-12-03 | Visibilidad del invitado limitada a sus preguntas + contexto mínimo citado; nunca la etapa Contexto completa (Q-02) | PO | Historia sección 17 | Diseñar la proyección filtrada en CP2 |
| 2026-12-03 | Link con vigencia de 7 días, renovable; generar uno nuevo revoca el anterior; multiuso durante la vigencia (Q-03, Q-04) | PO | Historia sección 17 | Parámetros en CP2 |
| 2026-12-03 | Externos viajan a V4 en un directorio v2 con actores `guest:{uuid}`, compatible con v1 (Q-05) | PO + responsable técnico | Historia sección 17 | **ADR obligatorio en CP2** |
| 2026-12-03 | Sin envío de correos en v1; el coordinador copia y comparte el link (Q-06). El invitado ve nombres pero nunca correos internos (Q-07) | PO | Historia sección 17 | Textos y privacidad en CP2 |
| 2026-12-04 | Historia v2 aprobada; arranca CP0 | PO | "Apruebo la historia v2 — Rogelio García, PO" (chat, 2026-12-04); `verify-story` LISTA | CP1 (SRS) |
| 2026-12-04 | CP1 y CP2 aprobados (incluye ADR-001 y threat model); autorizado continuar CP3→CP5 | PO | "si apruebo sigue con todo" (chat, 2026-12-04) | CP3 con TDD |
| 2026-12-04 | D-07: link `{origin}/dashboard/onboarding-v4/guest#<token>` (token en fragmento: no aparece en logs del servidor; sin cambios de proxy). Contrato funcional intacto | Técnica (dentro de REQ-004/005) | `cp3-implementation-plan.md` §2 | Validar con PO en UAT (ESC-11) |
| 2026-12-04 | D-08: sesión de invitado = cookie firmada HMAC re-verificada contra `guest-access.json` en cada request (revocación inmediata, sobrevive reinicios) | Técnica | `cp3-implementation-plan.md` §2 | Mitiga RSK-005 |
| 2026-12-04 | D-09: nombres de archivos de test adaptados a los globs de `npm run test:people` / `test:v4`; mapeo AC→test del CP2 conservado | Técnica | `cp3-implementation-plan.md` §2 | Tabla de evidencia en CP4 |
| 2026-12-04 | D-10: la confirmación de respuestas de invitado usa el flujo interno existente (assign interno → confirm); `guestDraft` visible al equipo | Técnica (dentro de Q-01) | `cp3-implementation-plan.md` §2 | UAT ESC-11 |
| 2026-12-04 | D-11: RSK-006 (hallazgo TRUST 5) se resuelve con la opción (a): bucket del rate-limit = `remoteAddress + última entrada de X-Forwarded-For`, porque la spec aprobada (NFR-003) exige límite por IP; la opción (b) cambiaba un requisito aprobado. Evidencia RED→GREEN en `v4-guest-http` T13 | Técnica (implementa NFR-003) | `risk-register.md` RSK-006, `cp4-validation.md` | Residual de acceso directo documentado en threat model §6 |
| 2026-12-04 | UAT ESC-11 delegado por el PO al agente ("haz tu la UAT y toma screenshots y documenta toda la prueba y los resultados"); ejecutado con 16/16 PASA y evidencia en `evidence/uat-esc11.md`. El visto bueno citable del PO sobre los resultados y sobre D-07 sigue PENDIENTE (responder "sigue" no constituye aprobación según la regla de historia lista §4) | Agente (ejecución); PO (aprobación pendiente) | `evidence/uat-esc11.md`, `evidence/screenshots/` | Obtener aprobación explícita del PO; hasta entonces CP5 queda en borrador |
