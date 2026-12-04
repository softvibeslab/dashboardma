# E5 · Informe spike OneDrive (REQ-019, Q-13)

**Feature:** v4-azure-import-enriquecimiento-inicial
**Timebox:** 8 h (REQ-019: informe de viabilidad, sin implementación)
**Fecha:** 2026-12-03
**Decide:** Estrella (PO) — este informe recomienda, no aprueba.

## Pregunta (Q-13)

«Ver la posibilidad de vincular con la cuenta de OneDrive, que es la misma que la de
Azure» (D-03). ¿Dónde vive esa vinculación: dentro de esta feature, en una iniciativa
propia, o se descarta?

## Qué se verificó dentro del timebox

| Hallazgo | Evidencia | Implicación |
|---|---|---|
| OneDrive for Business y SharePoint Online comparten API: Microsoft Graph `drives`/`driveItems`; un enlace compartido de OneDrive se resuelve con el mismo endpoint `GET /shares/{urlCodificada}/driveItem` que uno de SharePoint | Documentación Graph (shares-get, driveitem-get-content) | **No hay que construir dos integraciones**: resolver «OneDrive» y «SharePoint» es el mismo conector |
| La sesión V4 (SSO Entra) guarda identidad `tid+oid` pero **no conserva el access token** ni pide scopes de archivos (`openid profile email User.Read`) | `src/auth.js` (`exchangeCode`) | La misma cuenta no basta: se necesita una **conexión delegada de documentos** con ciclo de vida propio (OAuth code + PKCE, scope mínimo `Files.Read`) |
| Ya existe una iniciativa completa para esto: CP0 + historia + análisis + wireframes de «Gestión de archivos y enlaces SharePoint» | `work/features/2026-12-01-onboarding-v4-sharepoint-context/` (`cp0-intake.md`, `analysis.md` §3 Autenticación) | El trabajo de contrato, autenticación, semántica de copia y estados de UI **ya está diseñado**; OneDrive entra ahí como el mismo proveedor |
| La bóveda de esta feature (E1) ya es el destino natural: `ContextFileService` guarda original inmutable + `origin` con procedencia y el extractor cubre docx/xlsx/pdf/imagen | `src/onboarding-v4/context-files.js`, `vault-ingest.js` | Un documento traído de OneDrive aterriza igual que un adjunto de Azure: misma procedencia, mismo análisis por formato (E4), mismo ledger |
| Dependencias de despliegue sin verificar: registro de app Entra con callback, consentimiento (individual vs admin), políticas de acceso condicional del tenant | `analysis.md` §3 («Dependencias de despliegue por verificar») | Riesgo externo: puede requerir al administrador del tenant de MA; no se resuelve con código |

No se escribió código ni se pidió ningún token (el spike no lo requiere y la regla de
privacidad lo prohíbe fuera de `~/.ecosystem360/`).

## Opciones para Q-13

**A. (Recomendada) OneDrive se resuelve dentro de la iniciativa SharePoint-context
existente, no dentro de esta feature.** El conector delegado Graph (PKCE, `Files.Read`,
tokens cifrados fuera del repo) se diseña una sola vez y sirve a ambos tipos de enlace;
su destino es la bóveda de esta feature, con lo que el análisis por formato y los
indicadores de consumo ya construidos aplican sin trabajo extra. Esta feature solo
garantiza el punto de enganche (ya existe: `upload()` acepta `origin`).
Esfuerzo estimado cuando se apruebe esa iniciativa: 3–5 días (conector + UI + pruebas),
más la gestión del registro Entra con el administrador del tenant.

**B. Implementar OneDrive dentro de esta feature.** Rechazada: agrega autenticación y
superficie externa nuevas (criterio de escalamiento), exige extender CP2 y un ADR de
tokens delegados, y duplicaría el contrato que SharePoint-context ya tiene diseñado.

**C. Cuenta de servicio / token global compartido.** Rechazada por seguridad: una
credencial global daría a cualquier editor acceso a documentos que su cuenta no puede
ver; el análisis previo ya lo descarta (identidad delegada `tid+oid`).

## Riesgos que la decisión debe considerar

- **Consentimiento del tenant:** si MA exige aprobación administrativa para la app
  Entra, el plazo depende del administrador, no del desarrollo.
- **URL de compartición como llave:** el enlace compartido puede conceder acceso por sí
  mismo; no debe persistirse visible ni enviarse a Hermes (ya contemplado en
  `analysis.md` §4).
- **Permisos divergentes:** importar crea una copia visible para quien accede al
  requerimiento; revocar en OneDrive no revoca la copia. El aviso previo en UI es parte
  del contrato.

## Siguiente paso

Estrella decide Q-13 con este informe. Si elige A, la iniciativa
`2026-12-01-onboarding-v4-sharepoint-context` avanza a CP2+ADR con OneDrive incluido
como proveedor del mismo conector; esta feature queda cerrada sin deuda al respecto.
