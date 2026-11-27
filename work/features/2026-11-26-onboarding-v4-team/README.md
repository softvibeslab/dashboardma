# V4 — espacio de trabajo del equipo

**Estado:** V4 publicada en https://iamobilityappsinc.com/dashboard/onboarding-v4/ (healthy, smoke público 7/7, Microsoft verificado como destino del login) y validada localmente (98/98). Cierre global condicionado a regresión heredada en su entorno; UAT y designación reviewer/qa pendientes.
**Fecha:** 2026-11-26
**Solicitud:** «haz una version 4 enfocada a el equipo» — conversación del proyecto.

## Resultado implementado

Cada integrante puede identificar qué funcionalidad está trabajando el equipo, qué falta acordar, quién debe actuar y qué versión se está revisando. La ficha funcional se acepta antes de pasar a la preparación técnica.

La primera entrega es una aplicación V4 interna, con entrada y almacenamiento propios, que conserva V3. La navegación comienza en **Mi trabajo / Equipo**, con expedientes por funcionalidad, y continúa en un detalle compartido. Las vistas por responsabilidad organizan la información; los permisos los valida el servidor con la identidad autenticada.

## Recorrido visible

1. **Equipo:** buscar, filtrar y abrir funcionalidades; ver etapa, responsables, preguntas bloqueantes y siguiente acción.
2. **Ficha funcional:** necesidad, alcance, reglas, proceso, precondiciones, dependencias, maquetas de referencia y criterios completos.
3. **Preguntas y revisión:** responder por responsabilidad, comentar un criterio o sección y revisar cambios de versión.
4. **Aceptación funcional:** solicitar revisión, devolver con motivo o aceptar una versión concreta.
5. **Preparación técnica:** partir del alcance aceptado y conservar el vínculo a esa versión. Plan QA temprano, separado de pruebas ejecutadas.

El trabajo diario se organiza por funcionalidades; las tareas técnicas y sus dependencias pertenecen al detalle de cada expediente.

## Vistas del mismo expediente

| Vista | Qué necesita ver primero |
|---|---|
| PM/BA | Madurez funcional, responsables, bloqueos y siguiente acción |
| Negocio | Funcionalidad, reglas, pantallas, criterios y solicitudes de revisión |
| Arquitectura/Desarrollo | Alcance aceptado, impactos, contratos y preparación técnica |
| QA | Criterios y escenarios desde el análisis; evidencias cuando existan |

## Decisiones aprobadas para este incremento

- Usar una estructura funcional provisional derivada de la reunión. La plantilla consolidada anunciada no se recibió; no se afirma que estos campos sean esa plantilla oficial.
- Limitar el piloto a integrantes internos configurados. El acceso externo de clientes queda para un contrato posterior.
- Reutilizar la lectura Azure y el proveedor documental que estén configurados; indicar fuentes no extraídas y servicios no disponibles. El puente de agente nativo candidato no se anuncia como conectado.
- Estimaciones automáticas, calculadoras, cronograma y publicación en Azure quedan para el siguiente incremento, después de acordar sus reglas.
- Crear V4 separada, sin migración automática ni sobrescritura de expedientes V3.

## Paquete revisable

- [Historia, diseño, criterios y datos simulados](../../stories/2026-11-26-onboarding-v4-team.md).
- [Contrato funcional y técnico CP2](cp2-spec.md).
- [Contexto y fuentes CP0](cp0-intake.md).
- [Necesidades y trazabilidad CP1](cp1-srs.md).
- [ADR aceptado: aislamiento y reutilización](adr-001-v4-isolation.md).
- [Fronteras y controles verificados](threat-model.md).
- [Estado de validación](cp4-validation.md).

El usuario aprobó el contrato v1 mediante «si» el 2026-11-26. La historia pasó a LISTA antes del código. V4 está implementada en la rama feature/onboarding-v4-team y tiene evidencia RED→GREEN.

[Guía de uso y configuración](../../../docs/onboarding-v4/README.md). Iniciar con `npm run review:v4` y abrir http://127.0.0.1:4194/dashboard/onboarding-v4/. Las claves sintéticas se conservan localmente; no se precargan expedientes.

V4 pasa 98/98 pruebas incluido Chrome real, conservación de borradores y resolución de conflictos; la regresión específica de adaptadores anterior pasó 5/5. El estado exacto de la suite general y su bloqueo de entorno está en [CP4](cp4-validation.md). La entrega local y el límite del cierre global están en [CP5](cp5-closure.md).

Adaptación de V3: [plan de herencia](v3-inheritance-plan.md). Recorrido Contexto → Funcional → Preguntas → Revisión → Entrega y fuentes/IA legibles incorporados. Configuración heredada comprobada en el VPS; [instalación y pendientes de publicación](publication.md).
