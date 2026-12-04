# ADR-015 · Tokens de Azure cargados por link público de un solo uso, cifrados en el volumen y activados en caliente

**Estado:** Aceptado (PO, 2026-12-04, HU-V4-AZURE-TOKEN-FORM v1)

## Contexto

Activar las organizaciones de Azure requería acceso de consola al servidor (FTD 2026-12-04-v4-azure-multiorg). El PO pidió un formulario público. El contenedor de V4 es de solo lectura salvo su volumen de datos, y el registro multi-organización solo se leía al arrancar.

## Decisión

1. Link público con código aleatorio de 256 bits (solo su hash en disco), de un solo uso, con caducidad (1–168 h), revocable, 5 intentos fallidos y límite por IP. Solo admins de V4 lo crean.
2. Tokens validados contra Azure (proyectos y work items) antes de guardarse; cifrados con AES-256-GCM y llave `V4_SECRETS_KEY` de la configuración privada; nunca se devuelven.
3. El registro se reconstruye desde lo guardado al arrancar (sin red) y tras cada guardado; las piezas que usan Azure lo leen en cada operación. Lectores = todas las identidades V4 vigentes.
4. `MobileappsAmerica/agileNestCorp` sigue como conexión por defecto; sin token nuevo usa el token actual solo para ese proyecto.

## Consecuencias

- Quien tenga un link vigente puede reemplazar el token de esas organizaciones por otro válido: el link es la credencial; por eso es de un solo uso, caduca y lo crean solo admins.
- Perder la llave obliga a volver a cargar los tokens con un link nuevo.
- Prevalece sobre `V4_AZURE_CONNECTIONS_FILE` cuando hay tokens guardados.
