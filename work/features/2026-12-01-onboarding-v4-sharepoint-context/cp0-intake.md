# CP0 · Gestión de archivos y enlaces SharePoint

**Status:** proposed
**Lane:** Contrato
**Date:** 2026-12-01
**Historia:** work/stories/2026-12-01-onboarding-v4-sharepoint-context.md

## Solicitud

> «este link necesita sesion y si es de este tipo descarga y agrega al contexto» — usuario, conversación Codex del 2026-12-01.

> «oye agrega en el crud de Archivos del requerimiento la opcion de eliminar o actualizar» — ampliación del usuario en la misma conversación.

> «Solo de V4; conservar el original (recomendado)» — respuesta explícita del usuario sobre el alcance de eliminación, 2026-12-01. Resuelve esa decisión; no representa aprobación general del contrato.

## Problema

El lector público de V4 no puede usar la sesión corporativa para descargar el documento detrás de un enlace SharePoint. La sesión actual guarda identidad, sin un token delegado de lectura utilizable por Graph. Leer el HTML de una pantalla de ingreso no aporta el documento.

## Resultado solicitado

Detectar un enlace SharePoint admitido, solicitar autorización Microsoft si falta, descargar el original en el servidor, extraer su contenido con el pipeline existente y agregarlo al contexto del expediente. Administrar archivos y enlaces mediante un menú compacto por fila con actualización y eliminación local. Mostrar estados reales y mantener la selección vigente y la procedencia.

## Capas y frontera

Backend Node ESM, frontend HTML/CSS/JavaScript, almacenamiento privado de autorización y operaciones de despliegue. Cambia contrato y autenticación de una integración externa: requiere CP2 y ADR antes de código productivo. El diseño y análisis presentes son insumos revisables, no checkpoints aprobados.

## Alcance propuesto

- Enlaces de archivos SharePoint Online del tenant configurado, incluida la forma de enlace compartido Word del ejemplo.
- Cuenta corporativa delegada de la persona que inicia la operación, vinculada a la identidad V4 exacta.
- Copia del archivo con procedencia, fecha, hash y versión; OCR/extracción existentes.
- Incorporación automática solicitada solo para este tipo de enlace; tratamiento explícito de lectura parcial, acceso denegado e interrupciones.
- Guías de usuario y operación actualizadas al implementar.
- Actualizar archivo propio, nombre/enlace público o lectura SharePoint con versiones efectiva y pendiente separadas; fallo conserva la anterior y lectura parcial requiere confirmación.
- Adjuntos Azure: acceso a la actualización existente de la fuente completa, con alcance visible antes de ejecutarla.
- Eliminar localmente de lista, contexto y evidencia activa; conservar registro histórico y originales. Mantener exclusiones durables de Azure sin alterar snapshots históricos.
- Cancelar incorporaciones pendientes e invalidar análisis y decisiones que dependan de fuentes actualizadas/eliminadas.

## Fuera del alcance inicial

Explorar bibliotecas, importar carpetas, sincronizar continuamente, borrar o escribir originales de Azure/SharePoint, cambiar permisos del documento, restaurar fuentes eliminadas o usar una cuenta de servicio compartida. Las URLs públicas y archivos propios conservan selección manual; su administración se amplía expresamente con este cambio.

## Estado y siguiente paso

Revisar historia, wireframe y decisiones propuestas. Aún no existe aprobación del diseño/contrato ni se ha validado la descarga autenticada en el tenant.
