# Verificación de la publicación del diagnóstico

**PASS: 13/13 comprobaciones de lectura a las 16:58:27 UTC del 2026-12-02**, antes de solicitar otro diagnóstico desde la interfaz.

La publicación `c0ad2fe6ef8423747a838a7259f0c14fc8267d1d` a las 16:58:14 UTC cambió únicamente el broker desde la base nativa `8c4de364`. El worker, Web `a7869eb` y su image ID, perfil/SOUL, modelo, runtime, extractor, configuración y servicios ajenos se conservaron.

El caso quedó idéntico byte por byte: 835477 bytes, revisión 47, versión funcional 7, ocho etapas completadas, un recibo de incorporación y dos confirmaciones previas. El diagnóstico fallido anterior seguía registrado; esta auditoría no lo reintentó ni modificó sus resultados.

La receta acreditó 19 archivos del volumen preservados y SQLite con 71 filas, bytes y semántica idénticos. El drenaje duró 109.314 segundos y terminó con dos muestras sin trabajos activos; el gate POST fue verificado públicamente y retirado. La lectura posterior confirmó Web/Hermes/extractor saludables y Hermes sin ejecuciones activas.

Esta evidencia prueba publicación y preservación. No acredita por adelantado el nuevo diagnóstico ni aceptación humana. La incorporación observada fue selectiva; su detalle y los pendientes se documentan en la auditoría final, separada de estos recibos y de las fixtures sintéticas.

Recibos sanitizados: [baseline](diagnosis-publication-readonly-baseline.json), [preflight](diagnosis-publication-preflight.json), [publicación](diagnosis-publication-deployment.json). Sin contenidos fuente, filas de SQLite, personas/casos, configuración ni secretos. Cero inferencias, escrituras de caso/job o reinicios por esta auditoría.
