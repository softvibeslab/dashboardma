# Threat Model — guest-access-external-people

**Feature:** `guest-access-external-people`
**Owner (Security):** Security (revisión en CP4)
**Date:** 2026-12-04

> Modelo de amenazas ligero basado en STRIDE. Obligatorio: la feature toca auth y superficie externa.

## 1. Assets

| Asset | Sensitivity | Notes |
|---|---|---|
| Token de invitación | high | Equivale al acceso; solo hash en reposo (NFR-001) |
| Sesión de invitado (cookie) | high | HttpOnly+Secure+SameSite, Path restringido (NFR-002) |
| Contenido de requerimientos expuesto al invitado | med | Solo preguntas asignadas + contexto mínimo (Q-02) |
| Datos personales de externos (nombre, correo, organización) | med | Solo visibles a sesiones internas; al invitado solo su propio nombre |
| Identidades internas (nombres/correos del equipo) | med | Invitado ve nombres, nunca correos (NFR-004/Q-07) |
| People store e historial | high | Única fuente de verdad; escrituras solo rol coordinator |

## 2. Trust Boundaries

1. Internet → ruta pública de canje `/dashboard/guest/{token}` (única entrada sin SSO).
2. Sesión de invitado → API de invitado (superficie propia, denegación por defecto; nunca handlers internos).
3. Sesión SSO interna → APIs de coordinación (sin cambio).
4. People store → proyección publicada a V4 (directorio v2, ADR-001).

## 3. Data Flow (text)

```text
Coordinador (SSO) -> API Equipo -> People store (externo + hash de token + history)
People store -> proyección v2 -> team-directory.json -> server V4
Invitado -> /dashboard/guest/{token} -> canje (hash, tiempo constante, rate-limit) -> cookie de sesión
Invitado (sesión) -> API de invitado -> vista filtrada (preguntas asignadas) / respuesta borrador -> case store
```

## 4. STRIDE Threats

| Category | Threat | Affected Asset | Mitigation | Status |
|---|---|---|---|---|
| Spoofing | Adivinar o forzar un token por fuerza bruta | Token | ≥256 bits CSPRNG; comparación de hash en tiempo constante; rate-limit ≤10/min/IP; expiración 7 días | mitigated (verif. ESC-10, CP4) |
| Spoofing | Reuso de un token filtrado por un tercero | Sesión de invitado | Multiuso aceptado por decisión del PO (Q-04); ventana corta + revocación inmediata + un solo link vigente; auditoría de canjes | mitigated-residual (ver §6) |
| Tampering | Manipular el personId/alcance desde la sesión de invitado | Case store | El alcance se deriva en servidor del registro de invitación, nunca de parámetros del cliente; respuestas solo como borrador | mitigated (ESC-07/09) |
| Tampering | Alterar el directorio v2 para elevar un guest a actor SSO | Proyección V4 | Prefijo reservado `guest:`; validación de schema; actorId guest jamás autoriza fuera de sesión de invitado (ADR-001) | mitigated |
| Repudiation | Negar quién creó/revocó un link o respondió una pregunta | Historial | history con actor y timestamp en el 100 % de operaciones (NFR-005); respuestas atribuidas a la identidad externa | mitigated (ESC-01/04) |
| Information Disclosure | Token en claro en logs, URLs internas o almacenamiento | Token | Solo hash en reposo; canje inmediato por cookie; prueba de higiene | mitigated (ESC-10) |
| Information Disclosure | Invitado accede a contenido no asignado o a identidades internas | Contenido / identidades | Denegación por defecto; proyección filtrada en servidor; nombres sin correos; página de acceso inválido única sin causa | mitigated (ESC-05/06/07) |
| Denial of Service | Inundar el canje de tokens o el alta de externos | Server | Rate-limit en canje por cliente: bucket `remoteAddress + última entrada de X-Forwarded-For` (RSK-006/D-11, verificado en T13); gestión de externos tras SSO + rol coordinator; límites de tamaño ya presentes en stores | mitigated |
| Elevation of Privilege | Sesión de invitado alcanza APIs internas o rol coordinator | People store / APIs | Superficie separada sin handlers compartidos (NFR-003); cookie con Path restringido; pruebas de denegación | mitigated (ESC-07) |

## 5. Secrets & Config

- [x] Sin secretos hardcoded (token generado en runtime; solo hash persiste).
- [x] Secretos via entorno (reusa `SESSION_SECRET` existente para firmar la cookie de invitado o secreto propio equivalente).
- [x] Dependencias revisadas — confirmado en CP4: cero dependencias nuevas (solo `node:crypto`, `node:fs`, `node:http` nativos; `package.json` únicamente agrega archivos al script `check:v4`).

## 6. Residual Risk

- Rate-limit del canje (RSK-006/D-11): si el proceso fuera alcanzable SIN el proxy, un atacante
  directo puede rotar `X-Forwarded-For` y multiplicar sus propios buckets; no puede agotar los de
  otros clientes (su `remoteAddress` particiona) y la fuerza bruta sigue siendo inviable contra
  tokens de 256 bits. Residual aceptable mientras el servicio solo se publique detrás de Traefik.

El link es un secreto portador ("quien lo tiene, entra") compartido por canales que no controlamos: riesgo residual de fuga aceptado por el PO (RSK-004, waiver RSK-005 para sesiones en memoria) a cambio de la fricción cero para invitados; se compensa con vigencia de 7 días, un solo link vigente, revocación inmediata, alcance mínimo y auditoría. Revisión formal de Security en CP4 antes de publicar.
