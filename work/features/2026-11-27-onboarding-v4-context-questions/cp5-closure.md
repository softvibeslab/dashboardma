# CP5 — publicado: diagnóstico y preguntas por área

Fecha: 2026-11-27. URL: https://iamobilityappsinc.com/dashboard/onboarding-v4/.

## Entrega

Publicado el código `b911161538eec84c01ef0cac402a0fa745efaa35` como `dashboardma-onboarding-v4:b911161538eec84c01ef0cac402a0fa745efaa35`. Imagen `sha256:443574a687832864a28360c46467ab2a389d95cbafe165598d1882d346061201`. Perfil `onboarding-v4`, revisión `6d42dd53a884c02f3202d865a4c8206b4b4b73f461c6a6c5a70833518a65201b`, modelo `gpt-6.1-sol` y runtime fijado `ae2a81ccc00e9b7c06301523e5bb09608397149c`. Los ocho skills y presupuestos se conservan; el perfil añade diagnóstico y consulta centrada en pregunta.

- Diagnóstico de contexto suficiente, enriquecible, decisiones pendientes o fuentes parciales.
- Preguntas clasificadas por área, sugerencia IA separada de respuesta humana, asignación a área/persona y toma de responsabilidad.
- Borradores privados, confirmación/reconfirmación y reanálisis tras decisiones o incorporación de propuestas; aceptación funcional independiente.
- Chat vinculado a cada pregunta, con copia al borrador local y fuentes compartibles. El chat general conserva RK-001 y su historial privado.
- [Base de wiki y manual](../../../docs/onboarding-v4/wiki/README.md), [guía de usuario](../../../docs/onboarding-v4/wiki/user-guide.md), [referencia técnica](../../../docs/onboarding-v4/wiki/technical-reference.md), mockup, diagrama y capturas sintéticas.

## Verificación ejecutada

| Verificación | Resultado y evidencia |
|---|---|
| Suite V4 | 225/225 PASS, cero omitidos; [CP4](cp4-validation.md) y [salida](evidence/v4-suite-green.txt) |
| Sintaxis / gobierno | PASS; [sintaxis](evidence/check-v4.txt), [gobierno](evidence/governance.txt), historia LISTA |
| Runtime nativo Linux | Cuatro intenciones con inferencia determinista y siete comprobaciones de aislamiento; [publicación](evidence/publication-green.txt) |
| Hermes real | Diagnóstico (14 fuentes leídas, 2 preguntas), chat de pregunta sin escritura, confirmación/reanálisis y enriquecimiento revisable: PASS. Almacén temporal, identidad sintética, cero escrituras productivas; [registro](evidence/runtime-diagnostic-probe.txt) |
| URL pública | 7/7 PASS; [smoke](evidence/public-smoke.txt) |
| Archivos / acceso | HTML y cuatro assets idénticos al release; CSP local, tres rutas nuevas rechazan anónimos y redirección Microsoft: 9/9 PASS; [registro](evidence/public-assets-auth.txt) |
| Preservación | Un expediente productivo idéntico en bytes antes/después. V3 conserva imagen, inicio y salud. [Recibo](evidence/deployment.json) |

El primer intento de publicación se detuvo al fallar el diagnóstico real; no llegó a conmutar la web y restauró el perfil anterior. [Registro completo](evidence/publication-attempt.txt). Ese primer smoke no conservaba el código nativo del fallo, por lo que no se atribuye una causa confirmada. Se añadió registro seguro de código/intención al script de validación. Un nuevo intento explícito en mediador aislado del VPS completó el recorrido entero con el mismo código y perfil, sin cambiar límites ni relajar validadores. La publicación reutilizó esa evidencia exacta para evitar repetir llamadas pagadas; volvió a verificar perfil, runtime nativo y configuración efectiva.

El primer smoke HTTP se lanzó durante la recreación del contenedor y observó redirecciones/404 transitorios del proxy; se conserva en [evidencia de conmutación](evidence/public-smoke-during-cutover.txt). La verificación definitiva se realizó con el servicio saludable y pasó. No se realizó un inicio de sesión Azure humano; se comprobaron la configuración SSO, el redirect y el rechazo técnico anónimo.

## Operación y pendientes explícitos

Respaldo privado: `/root/.config/dashboardma-onboarding-v4/backups/context-cutover-20261127T140450Z`. Configuración y código por revisión en `/root/.config/dashboardma-onboarding-v4/releases/b911161538eec84c01ef0cac402a0fa745efaa35/`. Servicio dedicado `dashboardma-onboarding-v4-hermes.service`; no se recreó V3. Antes de otra actualización deben drenarse trabajos nativos, documentales, chat y contextJobs. El preflight de configuración usa `V4_DATA_DIR` temporal: no iniciar un segundo escritor contra el volumen productivo. Reversión y límites en [operación](../../../docs/onboarding-v4/hermes-chat-operations.md).

En el despliegue inicial el directorio contenía ocho categorías y cero membresías. Posteriormente, el solicitante proporcionó la relación de personas y áreas: quedó aplicada la revisión 1 con nueve áreas y once membresías, incluido IA/Lead. Las identidades Azure están verificadas y los cinco roles existentes se conservaron; seis altas quedaron sin roles elevados mientras se define esa preferencia. Véase [configuración operativa y evidencia](team-directory-operation.md). La pantalla Personas administra su propio directorio y todavía no sincroniza V4.

La bóveda automatizada, extracción/OCR y grafo siguen pendientes del plan general. Los adjuntos sin extracción se muestran sin procesar. El catálogo de clientes/proyectos continúa sin grants inventados. No se creó una plataforma wiki externa ni se enviaron notificaciones: se entregan fuentes Markdown para la wiki/manual posterior.
