# FTD: Orden de las secciones de contexto

**Status:** done
**Lane:** FTD
**Author:** Codex
**Branch:** fix/v4-context-section-order-20261202
**Date:** 2026-12-02
**Ticket:** Solicitud del usuario en conversación Codex

## Claridad

- **Solicitud:** «pon primero esta seccion EL CONTEXTO, ANTES DEL ACUERDO / Qué recibimos de Azure y despues Archivos del requerimiento».
- **Entendimiento:** Mostrar primero el panel de la fuente Azure, inmediatamente después los archivos con su grafo y adjuntos, y luego los recursos y límites existentes. Conservar el resto del funcionamiento.
- **Hecho cuando:** Orden correcto en escritorio y móvil, un único espacio de archivos, apertura y grafo operativos, regresión aprobada y ajuste publicado.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: orden explícito | Fuente → archivos → recursos | Respondida |

## Intencion

Leer primero la fuente del requerimiento y después consultar o añadir sus archivos.

## Alcance

Una sola capa: frontend. Ajuste visual menor de dos días. Sin cambios de API, datos, autenticación, dependencias ni contratos. El requerimiento manual conserva su introducción y muestra después sus archivos. Publicación autorizada en esta conversación.

## Escalamiento

No aplica: una sola capa, solo orden visual de componentes existentes.

## Wireframe y flujo

```text
┌ Qué recibimos de Azure ───────────────────┐
│ Descripción, criterios y datos originales │
└──────────────────────────────────────────┘
┌ Archivos del requerimiento ── Ver grafo ──┐
│ Adjuntos de Azure · cantidad existente    │
│ Añade fuentes al requerimiento           │
└──────────────────────────────────────────┘
┌ Recursos y límites de lectura ───────────┐
│ Comentarios, hijos y evidencia original  │
└─────────────────────────────────────────┘
```

```mermaid
flowchart TD
  A[Preparar contexto] --> B[Qué recibimos de Azure]
  B --> C[Archivos del requerimiento]
  C --> D[Recursos y límites de lectura]
  D --> E[Actualizar fuente y ayuda de Hermes]
```

## Checklist

- [x] T01: mover el punto de montaje después del panel de origen.
- [x] T02: comprobar orden visual, opciones existentes y regresión.
- [x] T03: publicar web y verificar recursos públicos.

## Evidencia

Excepcion TDD: ajuste puramente visual del orden de paneles existentes. Se validó directamente el DOM y la presentación en escritorio/móvil, además de ejecutar la regresión existente; no se agregan pruebas que dupliquen el marcado.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | GREEN | Revisión independiente y render directo Node | Marcador único después del primer panel; caso manual correcto y contenido conservado. [Revisión](evidence/review.md). |
| T02 | GREEN | Chrome headless/CDP, fixture sintético | Escritorio 1440 px y móvil 390 px: Azure → Archivos → Recursos, sin desborde ni errores. Adjunto, grafo y recarga correctos. [Mediciones](evidence/visual-measurements.json). |
| T02 | GREEN | `npm run check:v4` | Sintaxis aprobada. [Salida](evidence/check-v4.txt). |
| T02 | GREEN | `node --test --test-concurrency=1 test/v4*.test.js` | 381/381 aprobadas, cero fallos u omitidas. [Salida](evidence/suite-v4.txt). |
| T03 | GREEN | Publicación web y comprobación HTTP pública | Servicio saludable; cinco comprobaciones aprobadas; app.js y context.js coinciden con el commit. [Evidencia](evidence/public-smoke.json). |
| Gobierno | GREEN | `verify-governance.sh ... --strict` | Completo. [Salida](evidence/governance.txt). |

## TRUST 5 (alcance FTD)

- [x] Tested: comprobación visual y regresión existente.
- [x] Readable: opción interna explícita del punto de montaje.
- [x] Unified: componentes y estilos existentes.
- [x] Secured: mismas rutas, controles y fuentes.
- [x] Trackable: alcance, evidencias y publicación en esta feature.

## Siguiente

Completado y publicado. [Acta de publicación](publication.md).
