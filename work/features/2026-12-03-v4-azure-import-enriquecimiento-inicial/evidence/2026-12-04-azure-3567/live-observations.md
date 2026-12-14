# Evidencia QA en vivo — Azure 3567

Fecha: 2026-12-04. Zona: America/Cancun. Ejecutor: Codex mediante Google Chrome y accesibilidad nativa.
Modo: live-run, validación adicional CP4 de una funcionalidad existente. Sin cambios de código ni aceptación funcional.
Entorno: https://iamobilityappsinc.com/dashboard/onboarding-v4/
Caso creado: 8b45be19-9fe9-432b-8924-fd40d5a92121.

Se registran observaciones resumidas de las herramientas; no se copian datos personales, contenido privado del PDF, cookies ni credenciales. El identificador 3567 es el solicitado para la prueba. Capturas visuales consultadas en la sesión, no incluidas en este expediente.

## Secuencia observada

1. Sesión interna existente disponible. Pantalla Equipo carga con botones de importación y búsqueda.
2. «Importar de Azure» abre selector de organización/proyecto y campo ID o título. Buscar `3567` devuelve un resultado coincidente con el ticket solicitado.
3. «Importar este requerimiento» crea el caso indicado y muestra «Fuente importada. Hermes analiza el requerimiento».
4. Modal de progreso: requerimiento importado #3567; adjuntos en bóveda 1/1; PDF listo; 8 etapas Hermes planificadas; reporte de descubrimiento se publica al terminar el análisis.
5. Fuente conservada: User Story, Active, revisión 13; 0/0 hijos; 5 comentarios; 1 adjunto; lectura 4 dic 2026, 3:34 p.m. La ficha inicial conserva descripción de origen sin inventar criterios.
6. PDF en bóveda: «Listo para contexto · En contexto». «Abrir» carga visor PDF con 5 páginas y contenido del requerimiento. Existe advertencia de accesibilidad propia del visor de Chrome, aunque el texto y las páginas se observan. No se atribuye al producto.
7. Observaciones por verificar: enlace humano de Azure no disponible; botón del adjunto en sección Azure deshabilitado, aunque el original de bóveda abre; 9 fuentes seleccionadas/8 extraídas completas/1 con límite. El PDF aparece como referencia snapshot v13 y archivo bóveda v1.
8. Recarga del navegador conserva el mismo caso y el análisis continúa: 2/8 etapas terminadas, «Reglas y referencias» en curso.
9. Navegación Contexto → Funcional → Preguntas → Revisión → Entrega disponible. Ficha v1 sin aceptación, criterios aún vacíos durante análisis. Preguntas pendiente de evaluar. Revisión bloqueada por responsable independiente y contenido incompleto. Entrega bloqueada y documento marcado «BORRADOR — PENDIENTE DE ACEPTACIÓN»; controles de aceptación de WBS, horas y fechas deshabilitados.

## Alcance de la evidencia

La observación de controles bloqueados valida el estado visible; no implica ejecución de intentos de evadir permisos. La navegación no constituye aceptación ni ejecución de pruebas del requerimiento Android. Se valida la aplicación de onboarding y su generación de análisis/reporte.

10. Búsqueda vacía: el navegador muestra «Completa este campo» y mantiene el modal, sin importar.
11. Búsqueda sintética `QA-NO-EXISTE-3567-20261204`: «No hay resultados para esta búsqueda». A continuación se vuelve a buscar 3567 para comprobar reimportación sin duplicar.
12. Reimportación devuelve exactamente el mismo ID de caso. El historial registra `source.link-existing` a las 15:36; se observa un solo evento `ecosystem.enrichment.started`, avance conservado 4/8 y luego 7/8. La ficha mantiene versión funcional 1.
13. Se contrasta el ticket abierto en Azure en modo lectura: ID, tipo, estado y descripción coinciden con el snapshot importado; Guardar está deshabilitado. Los comentarios incluyen correcciones posteriores al PDF y una decisión de negocio pendiente sobre el comportamiento cuando no hay respuesta ni historial. Esto se usará como control cualitativo del reporte, sin copiar contenido privado.
14. La pantalla Reporte abre durante el análisis y muestra «Aún no hay versiones publicadas» y estado funcional pendiente de aprobación. No se dispara generación manual mientras continúa la generación automática prevista.
15. A las 15:38 el análisis completa 8/8 etapas. Modal: «Propuesta disponible». Se comprueba contenido con referencias a dos fragmentos del PDF de bóveda, título/descripción de Azure y tres comentarios marcados `partial`; conserva incertidumbre sobre contingencias y propuestas de pruebas como planificadas, no ejecutadas. Ocho etapas terminadas NO implica lectura exhaustiva del documento.
16. Se descarga la propuesta: `ecosystem-8b45be19-9fe9-432b-8924-fd40d5a92121-532d21b4-aea7-4f6d-8fd8-a0e4021a78dd.md`, 16 487 bytes, SHA-256 `f96210f0c426310d1bf429890ed67fe2a13e9c10c1d2510a43931c029dff693e`. Archivo privado conservado en Downloads, fuera del expediente QA anonimizado.
17. Hallazgo F03: propuesta recién finalizada muestra «Esta propuesta no permite incorporar cambios en su versión actual» y todas las casillas están deshabilitadas. Persiste tras «Consultar estado». No se incorporó ni aprobó ningún cambio. Historial observado: `ecosystem.enrichment.finished` rev18 → `brief.updated` rev19 (system) → `discovery-report.started` rev20. La cobertura de la propuesta cita brief versión 1. Ver reproducción independiente.
18. Reporte automático versión 1 inicia después de terminar el análisis: «Recolectar contexto · Listo», «Reporte: Redactar con Hermes», 9/12 pasos. Historial de reportes muestra versión 1 Generando y deshabilita nueva generación. Se espera su resultado sin reintentos duplicados.
19. Publicación confirmada a las 15:42:26: versión 1 publicada, ID `e4973a5d-05f0-43c4-a4d4-0b220a892c57`. Modal muestra 12/12 y las cuatro etapas «Listo». La duración de 241.551 s corresponde al generador desplegado con ocho inferencias secuenciales; no se registra como fallo de timeout.
20. «Abrir esta versión» abre `/dashboard/enrich/cases/8b45be19-9fe9-432b-8924-fd40d5a92121/versions/e4973a5d-05f0-43c4-a4d4-0b220a892c57/` y muestra `{"error":"Not found"}`; se reproduce tras recarga. El alias del modal `/dashboard/enrich/3567/` sí funciona y corresponde al caso actual. F04.
21. Verificador independiente inspecciona metadata remota en solo lectura: estado published; archivo de versión y alias de 100 813 bytes, mismo SHA-256 `6317c5435695aef57d085c26102243e32239ebcfdf6871c087b530b30dbbc859`. Regla de proxy desplegada admite solo rutas numéricas y excluye `/cases/`. Evidencia: `production-report-metadata.json`. No hubo cambios remotos ni reintentos de generación.
22. La misma metadata informa `redactar.status=completed` y `reason=partial:preguntas,datos`; la UI lo presenta como «Listo». El reporte se generó con resultado parcial, no íntegro. Datos de prueba muestra «Sin registros»; las cuatro preguntas visibles provienen del diagnóstico. F05.
23. Se recorren las siete pestañas del reporte: Resumen; Bloqueantes y preguntas; Tareas propuestas; Criterios y pruebas; Fases; Reglas, roles y riesgos; Documento de requerimientos. Resultado: renderizan con contenido. El resumen identifica 4 preguntas abiertas, 3 criterios y 5 escenarios propuestos, 9 subtareas y 8 horas propuestas; no hay criterios ni escenarios aceptados.
24. Filtro de preguntas: escribir `N/A` muestra «1 de 4 preguntas» y Q-03; «Limpiar filtros» devuelve las cuatro. No se asignan personas ni se responden preguntas.
25. Contraste cualitativo: el reporte conserva el conflicto de pertenencia y contingencia como pendiente, distingue propuestas de aprobación y declara fragmentos omitidos/comentarios parciales. No se valida como cobertura exhaustiva del PDF ni como historia lista.
26. F06: AC-01 indica falta de escenarios y aparece como hueco declarado, mientras ESC-01 referencia AC-01 con resultado coincidente. Se verifica la inconsistencia de trazabilidad, no una falta de ejecución de QA del requerimiento Android.
27. F07: las ocho horas provienen de la propuesta IA, pero los indicadores dicen «manual»/«Horas manuales». No se capturaron horas humanas durante la prueba. La suma no se reporta como incorrecta.
28. Exportación «Documento de requerimientos → Imprimir / Guardar como PDF»: se guarda y abre `onboarding-v4-3567-reporte-2026-12-04.pdf` en Downloads. 216 137 bytes, 5 páginas, SHA-256 `8a8d738a1397c086e8b48513cb56c48929a17ee96f08b17986b42c9c545e38ce`. F08 bajo: páginas 1 y 5 contienen solo encabezado/pie; página 1 confirmada visualmente en el visor; extracción de texto por página: 142, 2104, 2753, 1116, 142 caracteres. Se conserva el PDF sin editar como resultado observado.
29. Recarga completa del reporte por alias conserva el documento, el ID, la fecha y el estado «PROPUESTA SIN APROBAR / EN REVISION». No se publica un enlace externo de cliente ni se registra aceptación funcional.
30. El dashboard QA local abre correctamente y el filtro FAIL muestra únicamente los casos fallidos. Su revisión visual se realizó antes de completar la actualización final de resultados; se verifica después la estructura/datos finales en disco.

## Verificación técnica local

Runtime: `.runtime/v4-meeting-contributions`, HEAD `cd12bdd6c8c492481b49696ba23a3882cb35d6eb`, Node v24.15.0.
`npm run check:v4`: exit 0. `npm run test:v4`: exit 0, 632 PASS / 0 FAIL / 0 SKIP / 0 cancelados, 35.01 s. Logs anexos. Fixtures simulados y servicios locales; esto no acredita igualdad de commit con producción.

La lectura remota confirma que producción ejecuta `bcc3edb4a7bb67f870d6a85c88f3074fffa02308`, distinto del runtime local probado. Los 632 PASS se atribuyen exclusivamente al runtime local. La evidencia viva se atribuye al desplegado.

Gobernanza strict: exit 1, gobierno INCOMPLETO por archivos de marco y layer-packs ausentes en el runtime. No se cambió ni reinstaló el marco. La iniciativa existente contiene CP0–CP5; la verificación emite aviso de su Excepción Ready ya documentada. Ver governance.log.

Estado de la corrida: terminada con defectos. Cierre QA: blocked; no hay waiver aprobado.

No se ejecutaron aceptación de negocio, asignaciones, modificaciones del requerimiento Android, pruebas de la app Android ni cambios de infraestructura. No se presenta esta validación como UAT del PO, auditoría integral de seguridad o prueba móvil del onboarding. La funcionalidad de incorporación no pudo probarse hasta guardar por el bloqueo F03 observado; la generación y consulta sí quedaron ejercitadas.
