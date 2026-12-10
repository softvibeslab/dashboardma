# FTD: selector de Azure por organización

**Fecha:** 2026-12-10
**Carril:** FTD
**Historia:** no. El solicitante autorizó en el chat el selector de dos organizaciones y el arranque del plan de enrich (PERT, ruta crítica, botón del agente).

## Claridad

**Solicitud:** En «Traer de Azure», el selector no debe listar cada proyecto. Solo las organizaciones `https://dev.azure.com/MobileappsAmerica/` y `https://dev.azure.com/MobilityAppsInc/`. La búsqueda de id o título corre dentro de la organización elegida, sobre los proyectos que esa persona ya puede leer.

**Entendimiento:** El import sigue creando o retomando el expediente. El resultado trae el proyecto del ticket y con eso se importa. «Pasar a Azure» sigue pidiendo proyecto, porque crear un ticket no tiene destino sin proyecto.

**Hecho cuando:**

- El selector de importar muestra como máximo esas dos organizaciones.
- Buscar con solo `connectionId` devuelve tickets de los proyectos autorizados de esa organización.
- Una organización fuera de la lista no se consulta.

## Fuera de este corte

Queda en esta misma rama, sin hacerse en este commit: secciones PERT del reporte, ruta crítica, matriz por criticidad y el botón flotante de enrichagent. No se publica a producción.

## Evidencia

| Tarea | Estado | Comando | Salida |
|---|---|---|---|
| T01 | RED | `node --test test/v4-azure-org-picker.test.js` | El módulo no exporta `organizationOptions`. |
| T01 | GREEN | `node --test test/v4-azure-org-picker.test.js test/v4-azure-connections.test.js test/v4-azure-intake.test.js` | 10/10 pass. |
