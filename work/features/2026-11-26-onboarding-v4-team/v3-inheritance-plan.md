# Adaptación del onboarding V3 a V4

Fecha: 2026-11-26. Carril Contrato, continuación de CP2 v1 aprobada.

## Solicitud y claridad

Solicitud del usuario: «conecta y hereda lo que aporte del dashjboard v3 adapta el onboarding v3 a este». Destino confirmado: «V3 publicada en iamobilityappsinc.com».

Se retoman REQ-003, REQ-008 y REQ-010: contexto y fuentes, adaptadores Azure/IA existentes y recorrido guiado. La nueva instrucción autoriza usar explícitamente la configuración de esa V3 para la conexión; no se buscarán credenciales arbitrarias ni se ampliarán roles. La configuración de despliegue se verificará antes de utilizarla. La sesión SSO y los adaptadores mantienen sus contratos actuales.

## Alcance concreto

- Onboarding guiado por expediente: Contexto → Funcional → Preguntas → Revisión → Entrega; Historial transversal. Navegar no persiste etapas ni aprueba contenido.
- Contexto Azure legible con descripción/criterios, enlace humano validado, hijos, comentarios, adjuntos y límites de lectura. Original íntegro en evidencia secundaria.
- Resúmenes y propuestas IA legibles, citas y uso/límites de adjuntos; sugerencia a guía editable con guardado independiente. Incorporación selectiva humana preservada.
- Herencia explícita por allowlist de SSO/identidades, lectura Azure y broker documental ya autorizado. Variables V4 presentes prevalecen, incluso vacías; no se heredan puerto, ruta ni datos V3.
- Arranque local sintético sigue desconectado de fuentes corporativas. Preparación del artefacto V4 aislado para el mismo origen, con estado propio y sin recrear V3.

No se cambian APIs funcionales, esquema de expedientes, actores autorizados ni condiciones de aceptación. Catálogo/staffing, migración de expedientes y siete fases técnicas requieren una ampliación de contrato independiente; no se reinterpretan como aprobaciones funcionales.

## Repo Paths y pares TDD

| Par | Archivos | RED esperado | GREEN requerido |
|---|---|---|---|
| H01-test / H01-impl | src/onboarding-v4/runtime-config.js, test/v4-runtime-config.test.js | Herencia y precedencia aún ausentes | Solo claves admitidas; valores vacíos apagan, aislamiento de rutas/datos y modo de prueba |
| H02-test / H02-impl | public/onboarding-v4/app.js, context.js, styles.css; test/v4-ui*.test.js, v4-browser.test.js | Falta contexto legible y guía | Recorrido con mismos permisos/versiones y fuentes escapadas |
| H03-test / H03-impl | src/onboarding-v4/server.js, Dockerfile.onboarding-v4, deploy/onboarding-v4*.yml | Wiring/configuración de V4 ausente | Arranque y health propios; sin credenciales en imagen/respuestas |

Excepcion TDD: recetas de despliegue y documentación se comprueban con sintaxis, configuración efectiva redactada, construcción y smoke acotado; comportamiento de runtime/UI sí lleva RED→GREEN. Las integraciones reales se reportarán solo si se comprueban; no ejecutar inferencia pagada ni importaciones operativas para probar readiness.

## Ajustes de integración verificados

- Health del broker V4 exige también el modelo configurado. Se añade una opción `expectedModel` al transporte compartido; los consumidores V2/V3 que no la suministran conservan su comportamiento. No cambia la ruta ni el payload de inferencia.
- Cada ejecución V4 tiene un ID de transporte derivado de aplicación/expediente/actor/ID local antes de calcular el inputHash. El recibo conserva ID local, brokerExecutionId y hash real. Esto evita colisiones al heredar el broker/journal; no se presenta como aislamiento adversarial entre dos aplicaciones que comparten credencial.
- `--check-config` usa la misma validación de runtime/identidades que el servidor y no declara SSO configurado con roles inválidos.

## Estado de destino

La URL pública V3 respondió HTTP 200 y declaró SSO el 2026-11-26. Después de autorizar la clave SSH y confirmar el dominio, el usuario habilitó la publicación V4. Se reconstruyó su runtime privado mediante la allowlist desde el entorno efectivo V3, conservando secretos en el VPS y exactamente los roles existentes. V4 está publicada en https://iamobilityappsinc.com/dashboard/onboarding-v4/, con smoke público 7/7 y Microsoft como destino del ingreso. [Registro operativo y límites de verificación](publication.md). No se migraron expedientes ni se modificaron los servicios V3/broker/firmante.
