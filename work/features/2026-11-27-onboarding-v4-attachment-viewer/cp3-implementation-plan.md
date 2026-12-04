# CP3 — Plan por capas
Contrato aprobado y gate de historia PASS antes del código.
## Tareas y pares TDD
- T01-test / T01-impl, backend: resolver vínculo/ACL, transportar bytes, formatos y límites. RED por comportamiento observado, después GREEN. Dueño: agente backend.
- T02-test / T02-impl, frontend: tarjetas, lector, originales/extraído, errores y preservación del borrador. Dueño: agente frontend.
- T03-test / T03-impl, integración: verificar HTTP/browser completo, regresiones y corregir cualquier fallo. Dueño: agente raíz.
- T04, publicación: reconciliar base desplegada, construir release aislado, respaldar configuración/estado sin exponer datos, drenar trabajos y actualizar solo V4; smoke y rollback listo.
## Repo Paths
Historia -> CP2 -> backend `src/onboarding-v4/attachments.js`, `server.js`; frontend `public/onboarding-v4/context.js`, `attachment-viewer.js`, `app.js`, estilos; HTTP/unit/browser en `test/v4-attachment*.test.js`; manual usuario y operación V4.
## Gates
`npm run check:v4`; `npm run test:v4`; suites compartidas afectadas; gobierno estricto sobre esta feature y perfil del producto. Evidencia RED/GREEN y salidas en `evidence/`; TRUST 5 antes de CP5.
