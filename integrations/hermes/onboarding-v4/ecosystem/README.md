# Metodología verificada de Ecosistema 360

Este paquete conserva recursos genéricos del marco en una revisión exacta. Las historias, fuentes y decisiones del producto no se guardan aquí.

`manifest.json` registra repositorio, commit, tamaño y SHA-256 de cada recurso en `source/`. El pin compilado vive en `src/onboarding-v4/ecosystem-pin.js`, fuera de este directorio. El cargador verifica ambos antes de preparar instrucciones para Hermes.

Reconstrucción reproducible desde un repositorio que tenga el commit fijado:

```sh
node scripts/build-v4-ecosystem-bundle.mjs --source /ruta/px-onboarding-mob-gen
node scripts/build-v4-ecosystem-bundle.mjs --source /ruta/px-onboarding-mob-gen --check
```

No se consulta la red, no se modifica el checkout del marco y no se usa su estado sin commit. Los archivos de `source/`, el manifiesto y el pin son generados; no deben editarse a mano.

V4 suministra al perfil nativo instrucciones acotadas a cada etapa y registra la metodología de la ejecución. No envía el paquete entero en cada inferencia. Los recursos metodológicos definen cómo trabajar; no son fuentes de hechos sobre un requerimiento. Los apartados de aprobación y revisiones provienen del servidor y sus acciones humanas.
