# Decision log

| ID | Fecha | Decisión | Motivo | Quién |
|---|---|---|---|---|
| D-01 | 2026-12-04 | Organización = tenant + dominio corporativo de correo | Excluir invitados sin tocar el login compartido (Q-04) | PO (aprobado en v1) |
| D-02 | 2026-12-04 | Admins V4 y coordinadores crean y revocan links, además de la lista `sharers` | Q-05 | PO (aprobado en v1) |
| D-03 | 2026-12-04 | Admins V4 y coordinadores ven siempre reportes restringidos | Q-06 | PO (aprobado en v1) |
| D-04 | 2026-12-04 | El panel es una página aparte (`/accesos-reportes`), como `/admin` | Aísla el cambio del flujo de casos | Agente |
| D-05 | 2026-12-04 | Lectores sin alta V4 ven el aviso existente del tablero («Tu usuario no tiene acceso a Onboarding V4») | Q-07; sin cambio de plantilla | PO (aprobado en v1) |
| D-06 | 2026-12-04 | Corrección de expectativa: un link revocado responde 410, no 404 (ESC-06 decía 404) | ADR-013, ya publicado, define 410 para vencidos, revocados o de caso borrado; la expectativa de la historia estaba mal. Se corrige la prueba y el texto de ESC-06; no cambia la implementación | Agente (informado al PO) |
| D-07 | 2026-12-04 | `sharing_requires_allowlist_session_and_published_report`: «sin lista nadie comparte» pasa a «sin lista no comparte quien no es admin ni coordinador; el coordinador sí» | Consecuencia directa de D-02 (Q-05 aprobado); el actor por defecto del fixture es coordinador. No es regresión | Agente (informado al PO) |
| D-08 | 2026-12-04 | **Decidido por el PO («agregalos asi»):** restringir un reporte no revoca los links externos ya activos (sus copias congeladas siguen accesibles sin login hasta vencer o revocarse) | TRUST 5 hallazgo 2; la historia no lo define. Se implementa la recomendación: al elegir «Solo personas autorizadas» con links activos, el panel avisa «Hay N links activos» y ofrece revocarlos; no se revocan automáticamente (T07) | PO |
| D-09 | 2026-12-04 | T05: la segunda afirmación se reformuló con `ba` (relación con el caso) en lugar de `autorizada` (sin relación, rechazada por la ruta del caso desde antes) | Error de diseño de la prueba, no del comportamiento; la primera afirmación (la que reproduce el hallazgo) no cambió | Agente |
