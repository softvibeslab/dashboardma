# Publicación: presupuesto completo del contexto

Publicado **2026-12-02 06:37:23 (America/Cancun)** en https://iamobilityappsinc.com/dashboard/onboarding-v4/.

Código desplegado: `804309cace21dcef36f64c7cf1dfde45c48271af`. Base preservada: `5e6deb6ccc287e18e260f7f89bf90a6af32dab11`; incluye la corrección concurrente del botón Ir de la guía.

## Resultado

El chat usa una ventana reciente de turnos completos (hasta 12 mensajes y 16.000 bytes) y conserva todo el historial original. Si la ventana se reduce, la copia de contexto declara esa limitación. En cada solicitud nativa se mide el cuerpo completo y la conversión al proveedor, incluyendo instrucciones, esquemas, historial, llamadas y JSON anidado. Los extractos se ajustan con cobertura parcial; las citas solo pueden corresponder a fuentes enviadas efectivamente. No se recortan la petición actual ni las instrucciones del sistema.

El límite existente sigue siendo 40.000 bytes, cuatro herramientas y tres solicitudes por tarea. Una instrucción que por sí sola no quepa conserva el error explícito; nunca se envía una solicitud por encima del límite.

## Evidencia ejecutada

- **381/381 pruebas V4** y sintaxis aprobadas, también tras integrar la base vigente. [Suite final](evidence/suite-current-base.txt).
- Seis escenarios Python cubren historial largo, cuatro lecturas, dos rondas, Unicode/escapes, protocolo, omisiones y rechazo de citas no leídas.
- Runtime fijado: cuatro lecturas en una o dos rondas dentro de 40.000 bytes. También ask/propose/documentary/diagnose aprobados. [Nativo](evidence/native-budget.json), [regresión](evidence/native-regression.json).
- Proveedor real antes de publicar: respuesta y citas verificadas; máximo 37.695 bytes. [Resultado](evidence/real-provider.json).
- **Después de publicar:** HTTP local de la imagen publicada → Hermes real. Una respuesta sintética previa de **32.000 bytes** quedó íntegra en la conversación; el siguiente turno completó con el modelo real y declaró la ventana reducida. Almacén temporal eliminado; cero escrituras en expedientes productivos. [Prueba integrada](evidence/postpublish-real-http.json).
- Seis comprobaciones públicas; assets coinciden con el commit. [HTTP público](evidence/public-smoke.json).
- Nueve pruebas offline del despliegue, incluido rollback y marcadores de actividad periódica. [Operación](deploy/offline-tests.txt).

## Despliegue

Se actualizaron la web V4 y los dos scripts privados de Hermes. Respaldo verificado y 17 archivos de datos preservados; People, extractor, V2 y V3 conservaron contenedor e imagen. Perfil Hermes, configuración privada y política de red conservados. Salud posterior confirmada. [Registro](evidence/deployment.json).

Dos intentos previos se detuvieron antes de cambios productivos: el primero detectó la publicación concurrente de la guía; el segundo identificó únicamente los dos marcadores periódicos del runtime. Se integró la nueva base y se ajustó la comprobación de esos marcadores con RED→GREEN, manteniendo las comprobaciones de configuración y revisión efectiva del perfil.

Recargar la página y enviar de nuevo la pregunta en la misma conversación utiliza el arreglo. El intento fallido anterior permanece como historial; no se repite automáticamente.

[Flujo interno](design/flow.md) · [Revisión independiente](evidence/review.md) · [FTD](ftd.md).
