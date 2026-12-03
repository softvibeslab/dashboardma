# ADR-009 — Runtime concreto del extractor

**Estado:** concreción técnica CP3 dentro de ADR-008 aprobado por «hazlo»; la selección de versiones es decisión de implementación, no una validación del PO de cada paquete.
**Fecha:** 2026-11-27.

## Elección

Sidecar Alpine3.22 fijado al digest `sha256:49340b346798875b5592e5d420241f2f9cfba5f47e62ebb1446a1b34734e898f`, sin red y sin credenciales. Python3.12.16-r0, Poppler25.04.0-r0, Tesseract5.5.0-r2 con español/inglés, Pillow11.2.1-r0 y DejaVu2.37-r6. Versiones comprobadas mediante `apk policy` sobre esa imagen. PDF: texto/páginas con Poppler; OCR rasterizado acotado con Tesseract; DOCX/XLSX mediante ZIP/XML acotados, sin ejecutar documentos ni consultar vínculos. Imagen/manifesto de build final registran las dependencias instaladas.

Poppler y su utilidad pdftotext figuran en el [paquete oficial Alpine](https://pkgs.alpinelinux.org/package/v3.22/main/x86_64/poppler-utils). Tesseract soporta idiomas combinados y salida TSV con localizadores/confianza cuando existen: [documentación oficial](https://tesseract-ocr.github.io/tessdoc/Command-Line-Usage.html). Estas herramientas extraen datos; no convierten texto OCR en evidencia confirmada.

## Aislamiento y operación

Socket HTTP Unix privado entre web/worker; volumen del caso montado solo lectura al worker, raíz solo lectura, `/tmp`256MiB, memoria512MiB, CPU1,64 procesos, usuario1000 sin capabilities y no-new-privileges. Una extracción a la vez con health independiente. El worker no recibe credenciales ni permite rutas arbitrarias. Límites de archivo/descompresión/páginas/píxeles y plazo del contrato se aplican dentro del worker además del servicio web.

Docker Compose agrega solo el worker V4; no cambia Hermes, People, V2 o V3. La configuración productiva actual de lectura Azure/directorio se conserva. El fallo del extractor mantiene original y estado reintentable; no se marca listo un archivo no leído.

## Alternativas

Procesar dentro del HTTP expone disponibilidad y credenciales del proceso web. Un proveedor remoto exige transmisión e integración nuevas. LibreOffice completo agrega un runtime innecesario para lectura de cuerpo/tablas/celdas. El sidecar cumple la arquitectura aprobada sin esos cambios.

Excepcion TDD: Docker/Compose es configuración; se comprobará construyendo la imagen, ejecutando extracción/OCR real sintética y verificando aislamiento efectivo. Las rutas y el dominio sí siguen RED→GREEN. Para pruebas locales se instaló Tesseract mediante Homebrew; el runtime publicado usa exclusivamente la imagen fijada.
