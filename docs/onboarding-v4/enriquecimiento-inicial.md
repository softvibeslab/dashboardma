# Enriquecimiento inicial al importar de Azure — manual y runbook

Feature: `work/features/2026-12-03-v4-azure-import-enriquecimiento-inicial/`
(estado y evidencia en `cp4-validation.md`; CP5 pendiente de la aprobación del PO).

## Qué hace

Al **importar un work item de Azure DevOps**, V4 puede ejecutar automáticamente el primer
paso del expediente: descargar los adjuntos a la bóveda del requerimiento, extraer su
contenido y arrancar el enriquecimiento del Ecosistema 360 con un subconjunto de etapas
configurado por administración. Todo lo generado es **propuesta**: nada se aplica al
funcional sin selección humana, igual que el enriquecimiento manual.

El flag maestro vive en la configuración administrada y **nace apagado**: instalar esta
versión no cambia el comportamiento de ningún import hasta que un administrador lo
encienda.

## Manual: importar con enriquecimiento inicial

1. **Importar** el ticket como siempre (Equipo → Importar de Azure). Si el flag está
   encendido, el import responde de inmediato y el enriquecimiento corre en segundo
   plano; la ficha se usa desde el primer segundo.
2. La sección de fuentes muestra la **bóveda**: cada adjunto del work item con su
   procedencia (`origin` con URL del adjunto y work item), su original descargable y el
   estado de extracción. Los formatos admitidos son los comunes del extractor
   (`txt md sql csv json pdf png jpg jpeg webp docx xlsx`); un formato no admitido queda
   visible como «no leído» con su motivo, nunca se omite en silencio.
3. El progreso del enriquecimiento es el mismo del botón manual (etapas, intentos,
   propuesta citable al final). La corrida automática queda registrada con su causa
   `azure-imported`.
4. **Si Hermes no está disponible**, el import no falla: la bóveda queda lista, la
   corrida queda `failed: profile-unavailable` y el reintento es el **botón normal de
   enriquecer** cuando el perfil vuelva. No hay un flujo de reintento aparte.
5. **Actualizar desde Azure** (azure-refresh) re-ingesta adjuntos nuevos a la bóveda y
   reagenda el diagnóstico, pero **no** dispara otra corrida automática: la idempotencia
   es por snapshot de la fuente.
6. El **brief del caso** (resumen ≤ 4 KB de secciones pobladas/vacías, preguntas
   abiertas y fuentes no leídas) se regenera solo y guía al agente de Hermes: el chat y
   el análisis de huecos lo usan como mapa para señalar qué falta.

## Administración (`/admin`, solo allowlist)

Página `public/onboarding-v4/admin(.html)` — requiere identidad en la allowlist (ver
runbook). Dos secciones:

**Configuración** (`GET/PUT /api/admin/enrich-config`, CRUD versionado con historial y
revisión optimista):

- **Flag maestro** on/off (apagado por defecto).
- **Presets** de etapas: subconjunto ordenado de las 8 etapas del ecosistema, modo
  `full` (bóveda + job de enriquecimiento) o `diagnose-only` (bóveda + diagnóstico de
  preguntas, sin job). Exactamente un preset activo.
- **Topes**: corridas por importación (1–50, operativo 8) y por día (1–1000, operativo
  100). Al alcanzarlos la corrida queda `skipped` con motivo visible; no se pierde nada,
  se reintenta manualmente.

**Indicadores de consumo** (`GET /api/admin/usage`): una fila por importación con el
detalle colapsable de corridas (tokens por etapa y origen `ecosystem`/`chat`/
`diagnosis`/`documentary`, duración, fallos con código), fuentes no leídas por motivo, y
agregados para mejorar proceso e infraestructura: totales, promedio de tokens por caso,
fallos por etapa, corridas de hoy contra el tope con **alerta al alcanzarlo**. Cuando el
worker no reporta `usage`, los tokens se estiman (bytes/4) y se marcan `estimated`.

## Runbook operativo

| Qué | Dónde | Notas |
|---|---|---|
| Allowlist de administración | env `V4_ADMIN_ALLOWLIST` (lista separada por comas de `tid:oid` del SSO o ids locales de revisión) | Sin ella nadie ve `/admin` ni las APIs admin (403). Se define en el runtime privado, nunca en el repo |
| Flag y topes | Entidad `data/onboarding-v4/enrich-config.json` (escritura atómica 0600, historial 50) | Editar solo vía la página o la API; el archivo es el estado, no configuración de despliegue |
| Bóveda | `data/onboarding-v4/context-files/<caso>/…` (originales inmutables 0600/0700) | Misma garantía que la ruta `vault/` del CP2 §2.1; decisión Q-12 anotada en cp4 |
| Ledger de consumo | `data/onboarding-v4/usage-ledger.jsonl` (JSONL solo-agregar, sin contenido de fuentes) | Rotación/retención: pendiente de definir con el PO; hoy crece sin límite |
| Drenado de extracciones | Automático tras la ingesta (`contextFiles.drain`); las extracciones commitean revisiones en segundo plano | Si una extracción queda `pending`, un refresh del caso re-drena |
| Reintento tras fallo | Botón normal de enriquecer (humano) | No hay endpoint de reintento; la corrida fallida queda en el registro con su código |
| Worker dedicado de análisis documental | **Pendiente de despliegue** (ADR-011 / T18): segundo socket bwrap/systemd en el VPS con una skill por formato (`integrations/hermes/onboarding-v4/skills-analysis/`) | El contrato del repo está listo (mapeo firma→skill, presupuestos 12/16 KB, prueba de paridad); el origen `doc-analysis` del ledger se emitirá cuando exista |
| Artefacto HTML del expediente | `GET /api/cases/:id/ecosystem/artifacts/html` (tras sesión) | Documento autocontenido imprimible; «exportar a PDF» = imprimir desde el navegador |
| OneDrive | No implementado; informe E5 con recomendación en `e5-informe-onedrive.md` (Q-13, decide el PO) | Si se aprueba, vive en la iniciativa SharePoint-context, no aquí |

### Diagnóstico rápido

- **No corre nada al importar** → ¿flag encendido en `/admin`? ¿preset activo con
  etapas? ¿tope diario alcanzado (los indicadores lo alertan)?
- **Corrida `skipped: already-enriched`** → ese snapshot ya produjo job/corrida; para
  re-enriquecer tras cambios usa «Actualizar desde Azure» (snapshot nuevo) o el botón
  manual.
- **Adjunto «no leído»** → el motivo está en la fila (formato no admitido, límite de
  descarga, fallo con código); el original puede estar igualmente en la bóveda.
- **403 en `/admin`** → la identidad no está en `V4_ADMIN_ALLOWLIST`; verificar
  `tid:oid` exactos del SSO.
